/* 练题队列：艾宾浩斯到期复习 + 计划式本场回炉 + 主干新题（纯逻辑） */
import { Intensity, OrderMode, QProgress, Question, isKnown, isMastered } from './schema';
import { DUE_SHARE, RETRY_CAP, isDue, overdueMs, retryGap } from './srs';

export interface QueueConfig {
  intensity: Intensity;
  order: OrderMode;
  /** 同一题最短重复间隔（题数），防止连续撞题 */
  repeatInterval: number;
  /**
   * 今天的目标新题数。> 0 且今天还没学够时，已经掌握的题一律不出，
   * 优先把新题和错题刷完；学够了才把已掌握的题放回来（排在最后）。
   */
  dailyNewTarget: number;
  /** 今天已经学了的新题数（进入本场之前就已经学掉的） */
  newToday: number;
}

export interface QueueOptions {
  /** 只练错题（错题强化模式） */
  onlyWrong?: boolean;
  /** 只练「已掌握」的题（回头巩固通道） */
  onlyMastered?: boolean;
  rng?: () => number;
  now?: () => number;
}

/** 本场内的一次回炉预约：第 at 题之后，这题要再出现一次 */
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
 * 出题顺序由三条确定性队列竞争，不再靠随机掷骰子：
 *
 * 1. 本场回炉（slots）：按下面的「回炉计划」排定这题在第 N 题之后再出现一次。
 * 2. 跨会话到期（due）：上次作答时按遗忘曲线算好的下次复习时间已经到点的题，
 *    逾期越久越靠前；受比例上限约束，不会把新题全挤掉。
 * 3. 主干（mainline）：新题 → 见过的未掌握题（含错题）→ 已掌握题。
 *    最后一档只有在「今天的新题目标已达成」时才会出现，而且永远排在最后。
 *
 * ## 回炉计划（用户定的规则，优先保证刷得完）
 *
 * 每题在本场记一个 retryLeft = 还需要再答对几次才算今天过关：
 *
 * | 情况 | 排定的 retryLeft |
 * |---|---|
 * | 新题（本场开始前没做过）首次就答对 | 再来 1 次，再答对 → 今天不再出 |
 * | 新题首次答错 | 追 2 次，都答对才过；中途再答错 → 重置回 2 次 |
 * | 旧题这次答错 | 只追 1 次，答对就过；还没对 → 继续追 1 次 |
 * | 旧题这次答对 | 今天不再出 |
 *
 * 这样做的目的是：错题一定会被追到做对，但不会一整天无限回炉；
 * 当天之内最多回炉两次，之后交给「至少隔一天」的跨会话复习。
 */
export class PracticeQueue {
  private byId: Map<string, Question> = new Map();
  private allIds: string[] = [];
  private mainline: string[] = [];
  /** 跨会话到期复习池 */
  private due: string[] = [];
  /** 本场回炉预约 */
  private slots: Slot[] = [];
  /** 最近出过的题，用于防抖 */
  private recent: string[] = [];

  /** 本场开始时这题是不是「没见过的新题」——整场不变，用来决定回炉次数 */
  private newAtStart: Record<string, boolean> = {};
  /** 每题还需要再答对几次才算今天过关 */
  private retryLeft: Record<string, number> = {};
  /** 每题本场已经被追了几次，用来把回炉间隔越拉越远 */
  private retryUsed: Record<string, number> = {};
  /** 今天已经过关、不该再出的题 */
  private doneToday: Record<string, boolean> = {};
  /** 已经计入「今天学了新题」的题，保证一题只算一次 */
  private counted: Record<string, boolean> = {};

  private tick = 0;
  private served = 0;
  private dueServed = 0;
  /** 本场新学掉的新题数 */
  private learnedInSession = 0;
  /** 上一次「已掌握题是否放行」的判断结果，翻转时要重建主干 */
  private allowCache = false;
  private rng: () => number;
  private now: () => number;
  private onlyWrong: boolean;
  private onlyMastered: boolean;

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
    this.onlyMastered = !!(opts && opts.onlyMastered);
    this.allIds = questions.map((q) => q.id);
    for (const q of questions) this.byId.set(q.id, q);

    for (const id of this.allIds) {
      const p = this.progressOf(id);
      this.newAtStart[id] = !p || !p.seen;
      this.retryLeft[id] = 0;
      this.retryUsed[id] = 0;
      this.doneToday[id] = false;
    }

    const now = this.now();
    this.allowCache = this.masteredAllowed();
    this.due = this.buildDue(now);
    this.mainline = this.buildMainline();
  }

  /* ------------------------------------------------------------ 分档 */

  /**
   * 这题是不是已被用户标成熟知。
   * 熟知的题不进任何队列（到期复习、本场回炉、主干都不排），
   * 相当于从练题库里摘出去，只能到「熟知列表」里移出。
   */
  private knownId(id: string): boolean {
    return isKnown(this.progressOf(id));
  }

  /**
   * 本场是否「不理会熟知标记」。
   *
   * 熟知 = 正常练题里再也不出；但用户在巩固通道里是**主动回头复习**，
   * 熟知题（它们同时算已掌握）必须在场，否则巩固通道里根本看不到它们。
   */
  private get ignoreKnown(): boolean {
    return this.onlyMastered;
  }

  /**
   * 有限场次：错题强化 / 已掌握巩固。
   * 这一批题练完就结束，不进兜底循环 —— 否则「错题已清空」永远等不到。
   */
  private get finiteSession(): boolean {
    return this.onlyWrong || this.onlyMastered;
  }

  /** 本场只从哪一批题里出；正常模式是全部 */
  private scopeSource(): string[] {
    if (this.onlyWrong) {
      return this.allIds.filter((id) => {
        const p = this.progressOf(id);
        return !!p && p.wrong > 0;
      });
    }
    if (this.onlyMastered) {
      return this.allIds.filter((id) => isMastered(this.progressOf(id)));
    }
    return this.allIds;
  }

  /** 今天累计学过的新题数 = 进场前学掉的 + 本场学掉的 */
  private computedNewToday(): number {
    return this.cfg.newToday + this.learnedInSession;
  }

  /**
   * 已掌握的题现在能不能出。
   * 今天的新题目标没达成时一律不放 —— 否则熟悉的题会一直插进来，
   * 新题永远排在后面刷不完。
   * 例外：题库里已经没有没做过的新题了，目标根本不可能达成，
   * 这时再锁着已掌握的题就只剩空场了，直接放行。
   */
  private masteredAllowed(): boolean {
    // 巩固通道本来就是专门练已掌握的题，不再受新题目标约束
    if (this.onlyMastered) return true;
    const target = this.cfg.dailyNewTarget;
    if (!(target > 0)) return true;
    if (this.computedNewToday() >= target) return true;
    return !this.hasFreshLeft();
  }

  /** 练题池里还有没有一次都没做过的新题 */
  private hasFreshLeft(): boolean {
    for (const id of this.allIds) {
      if (this.knownId(id)) continue;
      const p = this.progressOf(id);
      if (!p || !p.seen) return true;
    }
    return false;
  }

  /* ---------------------------------------------------------- 队列构建 */

  /** 已经到复习时间的题，逾期越久越靠前 */
  private buildDue(now: number): string[] {
    const allowMastered = this.masteredAllowed();
    const list = this.allIds.filter((id) => {
      if ((!this.ignoreKnown && this.knownId(id)) || this.doneToday[id]) return false;
      const p = this.progressOf(id);
      if (!allowMastered && isMastered(p)) return false;
      return isDue(p, now);
    });
    list.sort((a, b) => {
      const pa = this.progressOf(a);
      const pb = this.progressOf(b);
      if (!pa || !pb) return 0;
      return overdueMs(pb, now) - overdueMs(pa, now);
    });
    return list;
  }

  /**
   * 主干：新题 → 见过的未掌握题 → 已掌握题。
   * 最后一档在「今天新题没学够」时直接被排除（见 masteredAllowed），
   * 学够了也只是排在最后，所以永远是「多出没掌握的，少出已掌握的」。
   */
  private buildMainline(): string[] {
    const dueSet: Record<string, boolean> = {};
    for (const id of this.due) dueSet[id] = true;

    const source = this.scopeSource();

    const allowMastered = this.masteredAllowed();
    const fresh: string[] = [];
    const weak: string[] = [];
    const solid: string[] = [];

    for (const id of source) {
      if (dueSet[id] || this.doneToday[id]) continue;
      if (!this.ignoreKnown && this.knownId(id)) continue;
      const p = this.progressOf(id);
      if (!p || !p.seen) fresh.push(id);
      else if (isMastered(p)) {
        if (allowMastered) solid.push(id);
      } else weak.push(id);
    }

    if (this.cfg.order === 'shuffle') {
      return shuffle(fresh, this.rng).concat(shuffle(weak, this.rng)).concat(shuffle(solid, this.rng));
    }
    return fresh.concat(weak).concat(solid);
  }

  /** 主干走完后重新盘点到期题，让「循环刷」也能带出该复习的题 */
  private refreshDue(now: number) {
    const allowMastered = this.masteredAllowed();
    const merged: string[] = [];
    for (const id of this.due) {
      if (!this.byId.has(id)) continue;
      if (this.doneToday[id]) continue;
      if (!allowMastered && isMastered(this.progressOf(id))) continue;
      // 顺手丢掉「已经复习过、还没到下次时间」的条目，别让到期池越滚越虚
      if (!isDue(this.progressOf(id), now)) continue;
      merged.push(id);
    }
    for (const id of this.buildDue(now)) {
      if (merged.indexOf(id) < 0) merged.push(id);
    }
    this.due = merged;
  }

  /**
   * 兜底循环池：今天该过的题都过了（doneToday 全满）之后才用。
   *
   * 「今天不再出」是为了让用户能一直往前刷，而不是永远卡在同一批题上；
   * 但也不能因此把场次直接掐死。所以题库真的被刷空时，从最该练的题
   * （错题 → 未掌握 → 已掌握）重新开一轮，保证能一直练下去。
   *
   * 这里刻意不受 doneToday 约束，并且不排熟知的题。
   */
  private buildLoopPool(): string[] {
    const dueSet: Record<string, boolean> = {};
    for (const id of this.due) dueSet[id] = true;

    const source = this.scopeSource();

    const weak: string[] = [];
    const solid: string[] = [];
    for (const id of source) {
      if (dueSet[id]) continue;
      if (!this.ignoreKnown && this.knownId(id)) continue;
      const p = this.progressOf(id);
      if (!p || !p.seen) {
        // 新题理论上早该轮到了；万一漏在池外，放到最前面
        weak.unshift(id);
        continue;
      }
      if (isMastered(p)) solid.push(id);
      else weak.push(id);
    }

    if (this.cfg.order === 'shuffle') {
      return shuffle(weak, this.rng).concat(shuffle(solid, this.rng));
    }
    return weak.concat(solid);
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

  /** 取一条已经到点的本场回炉预约 */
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

  /**
   * 到期复习的配额：既不让复习洪峰压掉新题，也不让它一直不出现。
   * draining=true 表示主干已经没题可出了，这时配额必须让路 ——
   * 否则「新题刷完、只剩到期复习题」的场次会开三题就结束。
   */
  private dueBudget(draining = false): boolean {
    if (this.served < 3) return true;
    if (draining) return true;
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
      if (this.doneToday[id]) continue;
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

  /** 取下一题；返回 null 表示无题可出（今天该练的都练完，或仅错题模式下错题已清空） */
  next(): Question | null {
    if (!this.allIds.length) return null;

    // 出题前复查一次：用户可能刚点了「加入熟知」，或者这题刚刚过关、
    // 而它已经排进 slots / mainline 里了，得就地摘掉重新取。
    // 上限只用于兜底，正常情况下第一次就能取到。
    const guardMax = this.allIds.length + this.slots.length + 4;
    for (let guard = 0; guard < guardMax; guard++) {
      const id = this.pick();
      if (!id) return null;
      // 巩固通道里熟知题是合法内容，不能按「已熟知就摘掉」处理
      if ((!this.ignoreKnown && this.knownId(id)) || this.doneToday[id]) {
        this.forget(id);
        continue;
      }
      return this.serve(id);
    }
    return null;
  }

  /** 从各级队列里挑一个候选 id（不含 serve 的副作用） */
  private pick(): string | null {
    this.tick += 1;
    const now = this.now();

    // 1) 本场回炉到点
    const slot = this.takeSlot();
    if (slot) return slot;

    // 2) 跨会话到期复习（主干已空时不受配额限制）
    if (this.due.length && this.dueBudget(!this.mainline.length)) {
      const id = this.takeDue(now);
      if (id) return id;
    }

    // 3) 主干
    let id = this.takeMainline();
    if (!id) {
      if (this.finiteSession) return null;
      // 主干走空：先看还有没有新到期的，再重新盘点循环
      this.refreshDue(now);
      if (this.due.length && this.dueBudget(true)) {
        const d = this.takeDue(now);
        if (d) return d;
      }
      this.mainline = this.buildMainline();
      id = this.takeMainline();
      if (!id) {
        // 4) 今天该过的题都过了：从最该练的题重开一轮，保证能一直刷下去
        //    （错题强化是有限场次，刷完就结束，不循环）
        if (this.finiteSession) return null;
        const loop = this.buildLoopPool();
        if (!loop.length) return null;
        for (const x of loop) this.doneToday[x] = false;
        this.mainline = loop;
        id = this.takeMainline();
        if (!id) return null;
      }
    }
    return id;
  }

  /**
   * 把某题从所有待出队列里摘掉。
   * 页面在「加入熟知」成功之后调用；题目今天过关时也会用。
   * 之后本题不会再出现在这一场里。
   */
  forget(qid: string) {
    this.slots = this.slots.filter((s) => s.id !== qid);
    const i = this.mainline.indexOf(qid);
    if (i >= 0) this.mainline.splice(i, 1);
    const j = this.due.indexOf(qid);
    if (j >= 0) this.due.splice(j, 1);
  }

  /** 练题库里还剩多少道没被标成熟知的题 */
  get knownFreeTotal(): number {
    return this.allIds.filter((id) => !this.knownId(id)).length;
  }

  /**
   * 同步一次作答结果。
   * 必须在本题的 progress 已经更新之后调用（本队列读的是同一个对象引用）。
   *
   * 回炉规则见类注释；一句话：错题一定追到做对，但当天最多再追两次，
   * 过关之后今天不再出，剩下的交给「至少隔一天」的跨会话复习。
   */
  recordAnswer(qid: string, correct: boolean) {
    const wasNew = !!this.newAtStart[qid];
    if (wasNew && !this.counted[qid]) {
      this.counted[qid] = true;
      this.learnedInSession += 1;
    }

    const left = this.retryLeft[qid] || 0;
    let next: number;
    if (correct) {
      if (left > 0) next = left - 1;
      else if (wasNew) next = 1;
      else next = 0;
    } else {
      next = wasNew ? 2 : 1;
    }
    this.retryLeft[qid] = next;
    this.retryUsed[qid] = (this.retryUsed[qid] || 0) + 1;

    if (correct) {
      const i = this.due.indexOf(qid);
      if (i >= 0) this.due.splice(i, 1);
    }

    if (next > 0) {
      // 还要追：排进本场回炉预约；预约池满了就退回主干尾部
      this.doneToday[qid] = false;
      if (this.slots.length < RETRY_CAP) {
        this.schedule(qid, this.tick + retryGap(this.retryUsed[qid], this.cfg.intensity, this.rng));
      } else if (this.mainline.indexOf(qid) < 0) {
        this.mainline.push(qid);
      }
    } else {
      // 今天过关：从所有待出队列里摘掉，本场与今天都不再出
      this.doneToday[qid] = true;
      this.forget(qid);
    }

    // 「已掌握的题是否放行」可能因为本场学够新题而翻转，翻转时重建主干
    const allow = this.masteredAllowed();
    if (allow !== this.allowCache) {
      this.allowCache = allow;
      this.refreshDue(this.now());
      this.mainline = this.buildMainline();
    }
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

  /** 待复习总量：真正到期的 + 本场已排定的回炉 */
  get reviewPoolSize(): number {
    return this.dueCount + this.slots.length;
  }

  get sessionPlanned(): number {
    return this.slots.length;
  }

  /** 本场还欠着回炉的题数（每道题只算一次） */
  get retryPending(): number {
    let n = 0;
    for (const id of this.allIds) {
      if ((this.retryLeft[id] || 0) > 0) n += 1;
    }
    return n;
  }

  /** 某题还欠几次回炉（0 = 今天不再出） */
  retryLeftOf(qid: string): number {
    return this.retryLeft[qid] || 0;
  }

  /** 某题今天是否已经过关（过关后今天不再出） */
  isClearedToday(qid: string): boolean {
    return !!this.doneToday[qid];
  }

  /** 今天累计学过的新题数 */
  get newTodayCount(): number {
    return this.computedNewToday();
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
