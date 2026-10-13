/* 练题队列：艾宾浩斯到期复习 + 本场展开式间隔再现 + 主干新题（纯逻辑） */
import { Intensity, OrderMode, QProgress, Question } from './schema';
import { DUE_SHARE, isDue, overdueMs, sessionGap, stageOf } from './srs';

export interface QueueConfig {
  intensity: Intensity;
  order: OrderMode;
  /** 同一题最短重复间隔（题数），防止连续撞题 */
  repeatInterval: number;
}

export interface QueueOptions {
  /** 只练错题（错题强化模式） */
  onlyWrong?: boolean;
  rng?: () => number;
  now?: () => number;
}

/** 本场内的一次再现预约：第 at 题之后，这题要再出现一次 */
interface Slot {
  id: string;
  at: number;
}

function shuffle<T>(arr: T[], rng: () => number): T[] {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const t = a[i];
    a[i] = a[j];
    a[j] = t;
  }
  return a;
}

/**
 * 出题顺序不再靠随机掷骰子，而是三条确定性的队列竞争：
 *
 * 1. 本场再现（slots）：答完的题按当前记忆阶段的间隔，排定在第 N 题之后再出现，
 *    间隔随阶段拉长（2 → 5 → 10 → 18 → 30 …题），这就是展开式复习。
 * 2. 跨会话到期（due）：上次作答时按艾宾浩斯表算好的下次复习时间已经到点的题，
 *    逾期越久越靠前；但受比例上限约束，不会把新题全挤掉。
 * 3. 主干（mainline）：没练过的新题优先，然后是尚未到期的旧题。
 *
 * 主干走完后会自动循环回填，所以「刷完一轮」之后相当于无限循环刷题库。
 */
export class PracticeQueue {
  private byId: Map<string, Question> = new Map();
  private allIds: string[] = [];
  private mainline: string[] = [];
  /** 跨会话到期复习池 */
  private due: string[] = [];
  /** 本场再现预约 */
  private slots: Slot[] = [];
  /** 最近出过的题，用于防抖 */
  private recent: string[] = [];
  private tick = 0;
  private served = 0;
  private dueServed = 0;
  private rng: () => number;
  private now: () => number;
  private onlyWrong: boolean;

  constructor(
    questions: Question[],
    /** 取某题的掌握进度。传函数而不是快照，保证作答后队列读到的是最新值（多题库合并时尤其重要） */
    private progressOf: (id: string) => QProgress | undefined,
    private cfg: QueueConfig,
    opts?: QueueOptions,
  ) {
    this.rng = (opts && opts.rng) || Math.random;
    this.now = (opts && opts.now) || Date.now;
    this.onlyWrong = !!(opts && opts.onlyWrong);
    this.allIds = questions.map((q) => q.id);
    for (const q of questions) this.byId.set(q.id, q);

    const now = this.now();
    this.due = this.buildDue(now);
    this.mainline = this.buildMainline();
  }

  /* ---------------------------------------------------------- 队列构建 */

  /** 已经到复习时间的题，逾期越久越靠前 */
  private buildDue(now: number): string[] {
    const list = this.allIds.filter((id) => isDue(this.progressOf(id), now));
    list.sort((a, b) => {
      const pa = this.progressOf(a);
      const pb = this.progressOf(b);
      if (!pa || !pb) return 0;
      return overdueMs(pb, now) - overdueMs(pa, now);
    });
    return list;
  }

  /** 主干：新题优先，其余旧题随后；随机模式下两段各自打乱 */
  private buildMainline(): string[] {
    const source = this.onlyWrong
      ? this.allIds.filter((id) => {
          const p = this.progressOf(id);
          return !!p && p.wrong > 0;
        })
      : this.allIds;
    const dueSet: Record<string, boolean> = {};
    for (const id of this.due) dueSet[id] = true;

    const fresh: string[] = [];
    const rest: string[] = [];
    for (const id of source) {
      if (dueSet[id]) continue;
      const p = this.progressOf(id);
      if (!p || !p.seen) fresh.push(id);
      else rest.push(id);
    }
    if (this.cfg.order === 'shuffle') return shuffle(fresh, this.rng).concat(shuffle(rest, this.rng));
    return fresh.concat(rest);
  }

  /** 主干走完后重新盘点到期题，让「循环刷」也能带出该复习的题 */
  private refreshDue(now: number) {
    const merged: string[] = [];
    for (const id of this.due) {
      if (!this.byId.has(id)) continue;
      // 顺手丢掉「已经复习过、还没到下次时间」的条目，别让到期池越滚越虚
      if (!isDue(this.progressOf(id), now)) continue;
      merged.push(id);
    }
    for (const id of this.buildDue(now)) {
      if (merged.indexOf(id) < 0) merged.push(id);
    }
    this.due = merged;
  }

  /* ------------------------------------------------------------ 防抖 */

  private markRecent(id: string) {
    this.recent.push(id);
    const keep = Math.max(1, this.cfg.repeatInterval);
    while (this.recent.length > keep) this.recent.shift();
  }

  private blocked(id: string): boolean {
    return this.recent.indexOf(id) >= 0;
  }

  /* ------------------------------------------------------------ 取题 */

  /** 排定某题在本场第 at 题之后再出现；同题只保留最近一次排定 */
  private schedule(id: string, at: number) {
    for (let i = this.slots.length - 1; i >= 0; i--) {
      if (this.slots[i].id === id) this.slots.splice(i, 1);
    }
    this.slots.push({ id, at });
  }

  /** 取一条已经到点的本场再现预约 */
  private takeSlot(): string | null {
    const ready = this.slots.filter((s) => s.at <= this.tick);
    if (!ready.length) return null;
    ready.sort((a, b) => a.at - b.at);
    for (const s of ready) {
      const i = this.slots.indexOf(s);
      if (i >= 0) this.slots.splice(i, 1);
      if (!this.byId.has(s.id)) continue;
      if (this.blocked(s.id)) {
        // 撞上防抖窗口，往后挪两题再来
        this.schedule(s.id, this.tick + 2);
        continue;
      }
      return s.id;
    }
    return null;
  }

  /** 到期复习的配额：既不让复习洪峰压掉新题，也不让它一直不出现 */
  private dueBudget(): boolean {
    if (this.served < 3) return true;
    const share = DUE_SHARE[this.cfg.intensity] || 0.5;
    return this.dueServed < share * this.served;
  }

  private takeDue(now: number): string | null {
    for (let i = 0; i < this.due.length; i++) {
      const id = this.due[i];
      if (!this.byId.has(id) || !isDue(this.progressOf(id), now)) {
        this.due.splice(i, 1);
        i--;
        continue;
      }
      if (this.blocked(id)) continue;
      this.due.splice(i, 1);
      this.dueServed += 1;
      return id;
    }
    return null;
  }

  private takeMainline(): string | null {
    const limit = this.mainline.length;
    for (let k = 0; k < limit; k++) {
      const id = this.mainline.shift() as string;
      if (!this.byId.has(id)) continue;
      if (this.blocked(id)) {
        this.mainline.push(id);
        continue;
      }
      return id;
    }
    return null;
  }

  private serve(id: string): Question | null {
    this.markRecent(id);
    this.served += 1;
    return this.byId.get(id) || null;
  }

  /** 取下一题；返回 null 表示无题可出（仅错题模式下错题已清空） */
  next(): Question | null {
    if (!this.allIds.length) return null;
    this.tick += 1;
    const now = this.now();

    // 1) 本场再现到点
    const slot = this.takeSlot();
    if (slot) return this.serve(slot);

    // 2) 跨会话到期复习
    if (this.due.length && this.dueBudget()) {
      const id = this.takeDue(now);
      if (id) return this.serve(id);
    }

    // 3) 主干
    let id = this.takeMainline();
    if (!id) {
      if (this.onlyWrong) return null;
      // 主干走空：先看还有没有新到期的，再重新盘点循环
      this.refreshDue(now);
      if (this.due.length && this.dueBudget()) {
        const d = this.takeDue(now);
        if (d) return this.serve(d);
      }
      this.mainline = this.buildMainline();
      id = this.takeMainline();
      if (!id) return null;
    }
    return this.serve(id);
  }

  /**
   * 同步一次作答结果。
   * 必须在本题的 progress 已经更新之后调用（本队列读的是同一个对象引用），
   * 这样排出的再现间隔才能反映刚推进过的记忆阶段。
   */
  recordAnswer(qid: string, correct: boolean) {
    const stage = stageOf(this.progressOf(qid));
    this.schedule(qid, this.tick + sessionGap(stage, this.cfg.intensity, !correct));
    if (correct) {
      const i = this.due.indexOf(qid);
      if (i >= 0) this.due.splice(i, 1);
    }
    // 答错的题不往 due 池里塞：它的 dueAt 是「1 分钟后」，塞进去会让
    // 「到期待复习」立刻多出一道其实还没到点的题。本场重练由上面的
    // schedule() 负责；跨场复习由 dueAt 到期后自然进入（主干走空时 refreshDue 会盘点）。
  }

  /* ------------------------------------------------------------ 状态 */

  /** 当前主干剩余题数（用于进度展示） */
  get mainlineRemaining(): number {
    return this.mainline.length;
  }

  /**
   * 当前真正到期的题数。
   * 池子里可能残留「已经复习过、还没到下次时间」的条目（takeDue 会顺手清掉，
   * 但在被扫到之前它们还在数组里），所以这里必须按 isDue 实际过滤，
   * 否则「到期待复习」会比首页多算几道并不在期的题。
   */
  get dueCount(): number {
    const now = this.now();
    let n = 0;
    for (const id of this.due) {
      if (isDue(this.progressOf(id), now)) n += 1;
    }
    return n;
  }

  /** 待复习总量：真正到期的 + 本场已排定的再现 */
  get reviewPoolSize(): number {
    return this.dueCount + this.slots.length;
  }

  get sessionPlanned(): number {
    return this.slots.length;
  }

  get servedCount(): number {
    return this.served;
  }

  /** 最近一条到期题的逾期时长（毫秒）；没有到期题时返回 -1 */
  get oldestOverdueMs(): number {
    const now = this.now();
    let best = -1;
    for (const id of this.due) {
      const p = this.progressOf(id);
      if (!p) continue;
      const late = overdueMs(p, now);
      if (late > 0 && late > best) best = late;
    }
    return best;
  }
}
