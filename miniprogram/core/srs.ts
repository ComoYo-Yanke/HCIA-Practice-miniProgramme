/* 艾宾浩斯遗忘曲线调度（纯逻辑，禁止调用任何 wx.* API） */
import { Intensity, MASTER_STREAK, QProgress } from './schema';

/**
 * 各记忆阶段对应的下次复习间隔（分钟）：
 * 5分钟 → 30分钟 → 12小时 → 1天 → 2天 → 4天 → 7天 → 15天 → 30天
 * 间隔随阶段成倍拉长，正是遗忘曲线的核心：越熟越久才复习。
 */
export const STAGE_MINUTES = [5, 30, 720, 1440, 2880, 5760, 10080, 21600, 43200];
export const MAX_STAGE = STAGE_MINUTES.length - 1;

/** 答错后的跨会话复习间隔（分钟）：几乎是马上重来 */
export const WRONG_MINUTES = 1;

/** 本场内的再现间隔（题数），随阶段一起拉长 */
export const SESSION_GAP = [2, 5, 10, 18, 30, 45, 60, 80, 100];

/** 答错后本场快速回炉的间隔（题数） */
export const HOT_GAP = 2;

/** 强度对本场再现间隔的缩放：强化档来得更密 */
const GAP_SCALE: Record<Intensity, number> = { light: 1.8, normal: 1, strong: 0.65 };

/** 每轮中「到期复习题」最多占的比例，防止复习洪峰把新题全挤掉 */
export const DUE_SHARE: Record<Intensity, number> = { light: 0.3, normal: 0.5, strong: 0.7 };

export function clampStage(stage: number): number {
  if (!(stage >= 0)) return 0;
  return Math.min(MAX_STAGE, Math.floor(stage));
}

export function stageOf(p?: QProgress): number {
  if (!p) return 0;
  return clampStage(typeof p.stage === 'number' ? p.stage : 0);
}

export function intervalMinutes(stage: number): number {
  return STAGE_MINUTES[clampStage(stage)];
}

export function nextStage(stage: number, correct: boolean): number {
  if (!correct) return 0;
  return Math.min(MAX_STAGE, clampStage(stage) + 1);
}

/**
 * 记忆保持率估算 R = e^(-t/S)，S 取该阶段的下次复习间隔。
 * 恰好落在计划复习时刻时 R = e⁻¹ ≈ 37%，可当作「该复习了」的直观阈值。
 */
export function retention(p: QProgress | undefined, now: number): number {
  if (!p || !p.lastSeenAt) return 0;
  const s = intervalMinutes(stageOf(p));
  const elapsedMin = Math.max(0, (now - p.lastSeenAt) / 60000);
  return Math.exp(-elapsedMin / s);
}

export function isDue(p: QProgress | undefined, now: number): boolean {
  if (!p || !p.seen) return false;
  const due = typeof p.dueAt === 'number' ? p.dueAt : 0;
  return due <= now;
}

/** 到期越久越该先复习 */
export function overdueMs(p: QProgress, now: number): number {
  const due = typeof p.dueAt === 'number' ? p.dueAt : 0;
  return now - due;
}

/** 把一次作答结果写进进度：推进阶段、安排下次复习 */
export function applySchedule(p: QProgress, correct: boolean, now: number): void {
  p.stage = nextStage(stageOf(p), correct);
  const minutes = correct ? intervalMinutes(p.stage) : WRONG_MINUTES;
  p.dueAt = now + Math.round(minutes * 60000);
}

/** 本场内在多少题之后再现这一题 */
export function sessionGap(stage: number, intensity: Intensity, wrong: boolean): number {
  if (wrong) return HOT_GAP;
  const base = SESSION_GAP[Math.min(SESSION_GAP.length - 1, clampStage(stage))];
  const scale = GAP_SCALE[intensity] || 1;
  return Math.max(1, Math.round(base * scale));
}

/**
 * 兼容旧数据：早期版本没有 stage / dueAt。
 * 按连续答对数反推一个阶段，并据此补出到期时间，
 * 避免升级后所有历史题同一时刻全部「到期」把队列冲垮。
 */
export function normalizeProgress(p: QProgress, now: number): QProgress {
  if (typeof p.stage !== 'number') {
    if (p.streak >= MASTER_STREAK) p.stage = 4;
    else if (p.lastResult === 'correct') p.stage = 2;
    else if (p.wrong > 0) p.stage = 0;
    else p.stage = 1;
  }
  p.stage = clampStage(p.stage);
  if (typeof p.dueAt !== 'number' || !p.dueAt) {
    p.dueAt = (p.lastSeenAt || now) + Math.round(intervalMinutes(p.stage) * 60000);
  }
  if (typeof p.fav !== 'boolean') p.fav = false;
  if (typeof p.seen !== 'number') p.seen = 0;
  if (typeof p.right !== 'number') p.right = 0;
  if (typeof p.wrong !== 'number') p.wrong = 0;
  if (typeof p.streak !== 'number') p.streak = 0;
  if (typeof p.lastSeenAt !== 'number') p.lastSeenAt = 0;
  if (typeof p.firstResult === 'undefined') p.firstResult = null;
  if (typeof p.lastResult === 'undefined') p.lastResult = null;
  return p;
}

/** 记忆阶段的人话描述，用于列表与详情展示 */
export function stageText(p?: QProgress): string {
  if (!p || !p.seen) return '未练';
  const stage = stageOf(p);
  if (p.wrong > 0 && stage === 0) return '待重学';
  const m = intervalMinutes(stage);
  if (m < 60) return `间隔 ${m} 分钟`;
  if (m < 1440) return `间隔 ${Math.round(m / 60)} 小时`;
  return `间隔 ${Math.round(m / 1440)} 天`;
}

/** 距离下次复习还有多久的人话描述 */
export function dueText(p: QProgress | undefined, now: number): string {
  if (!p || !p.seen) return '新题';
  const due = typeof p.dueAt === 'number' ? p.dueAt : 0;
  const diff = due - now;
  if (diff <= 0) {
    const late = -diff;
    if (late < 60 * 60000) return '待复习';
    if (late < 24 * 3600000) return `已逾期 ${Math.round(late / 3600000)} 小时`;
    return `已逾期 ${Math.round(late / 86400000)} 天`;
  }
  if (diff < 3600000) return `${Math.max(1, Math.round(diff / 60000))} 分钟后复习`;
  if (diff < 86400000) return `${Math.round(diff / 3600000)} 小时后复习`;
  return `${Math.round(diff / 86400000)} 天后复习`;
}

export interface RetentionBucket {
  label: string;
  count: number;
  tone: string;
}

/** 按记忆保持率给题目分档，用于统计页展示「哪些快忘了」 */
export function retentionBuckets(progress: QProgress[], now: number): RetentionBucket[] {
  let fading = 0;
  let shaky = 0;
  let solid = 0;
  for (const p of progress) {
    if (!p.seen) continue;
    const r = retention(p, now);
    if (r < 0.4) fading += 1;
    else if (r < 0.75) shaky += 1;
    else solid += 1;
  }
  return [
    { label: '即将遗忘', count: fading, tone: 'bad' },
    { label: '巩固中', count: shaky, tone: 'warn' },
    { label: '已稳固', count: solid, tone: 'ok' },
  ];
}
