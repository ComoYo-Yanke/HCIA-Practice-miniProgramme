/* 题库系统 — 数据契约与基础判定（纯逻辑，禁止调用任何 wx.* API） */

export type QuestionType = 'single' | 'multiple' | 'judge';
export type SelfTag = 'careless' | 'unknown' | 'guess';
export type Intensity = 'light' | 'normal' | 'strong';
export type OrderMode = 'sequence' | 'shuffle';

export interface QuestionOption {
  key: string;
  text: string;
}

export interface Question {
  id: string;
  no: number;
  type: QuestionType;
  stem: string;
  options: QuestionOption[];
  answer: string[];
  analysis: string;
  tags: string[];
  chapter: string;
  difficulty: number | null;
  source: string;
  reviewNote?: string;
}

export interface BankMeta {
  id: string;
  name: string;
  subject: string;
  version: string;
  description?: string;
  sourceFile?: string;
  questionCount: number;
  convertedAt?: string;
  analysisGeneratedAt?: string;
  analysisCoverage?: string;
}

export interface Bank {
  schemaVersion: string;
  bank: BankMeta;
  questions: Question[];
}

/** 每题一份的掌握度汇总 */
export interface QProgress {
  seen: number;
  right: number;
  wrong: number;
  /** 连续答对次数，达到 MASTER_STREAK 即视为已掌握 */
  streak: number;
  /** 艾宾浩斯记忆阶段 0..MAX_STAGE：越大越牢，下次复习间隔越长 */
  stage: number;
  /** 下次计划复习的时间戳（毫秒）；0 表示立即到期 */
  dueAt: number;
  firstResult: 'correct' | 'wrong' | null;
  lastResult: 'correct' | 'wrong' | null;
  lastSeenAt: number;
  /**
   * 第一次作答的时间戳（毫秒）；0 表示还没做过。
   * 用来统计「今天学了多少道新题」，从而决定要不要放出已掌握的题。
   */
  firstSeenAt: number;
  /**
   * 熟知：用户手动标记「这题我记住了，别再出」。
   * 与「已掌握」不是一回事——已掌握是系统按连续答对次数自动判定的，仍会按记忆曲线回来复习；
   * 熟知是人为兜底的开关，一旦打开，练题队列就彻底不再出这道题，只能在「熟知列表」里移出。
   */
  known: boolean;
}

export type ProgressMap = Record<string, QProgress>;

/** 每次作答的明细，用于趋势与"易混选项"分析 */
export interface Attempt {
  qid: string;
  chosen: string[];
  correct: boolean;
  at: number;
  durationMs: number;
  selfTag?: SelfTag;
}

/** AI 辅助配置：指向局域网里自建的 Ollama 服务，不经过任何第三方 */
export interface AiSettings {
  enabled: boolean;
  /** 例：http://172.20.10.2:11434 */
  baseUrl: string;
  /** 例：qwen3:8b */
  model: string;
  timeoutMs: number;
  /** 单次回答的最大 token 数，用来压制啰嗦输出 */
  maxTokens: number;
  temperature: number;
}

export interface Settings {
  /** 启用中的题库 id 列表；为空表示「全部启用」 */
  activeBankIds: string[];
  intensity: Intensity;
  order: OrderMode;
  /** 同一题最短重复间隔（题数） */
  repeatInterval: number;
  /** 答对后自动跳下一题 */
  autoNext: boolean;
  /** 每次出题打乱选项顺序并重新编号（判断题不受影响） */
  shuffleOptions: boolean;
  /**
   * 今天最少学多少道新题。
   * 没达到这个数之前，已经掌握的题一律不出，优先出新题和错题；
   * 达到了才把已掌握的题放回来（排在最后，出得少），避免反复刷旧题把新题永远拖在后面。
   * 设为 0 表示不限制（不额外屏蔽已掌握的题）。
   */
  dailyNewTarget: number;
  /** AI 辅助设置（局域网自建 Ollama） */
  ai: AiSettings;
}

export const DEFAULT_AI: AiSettings = {
  enabled: true,
  baseUrl: 'http://172.20.10.2:11434',
  model: 'qwen3:8b',
  timeoutMs: 45000,
  maxTokens: 160,
  temperature: 0.2,
};

export const DEFAULT_SETTINGS: Settings = {
  activeBankIds: [],
  intensity: 'normal',
  order: 'sequence',
  repeatInterval: 8,
  autoNext: false,
  shuffleOptions: true,
  dailyNewTarget: 20,
  ai: DEFAULT_AI,
};

/** 连续答对多少次算掌握 */
export const MASTER_STREAK = 3;

/** 章节词表：统计页分组稳定性的前提，增删需同步更新题库生成脚本 */
export const CHAPTERS: string[] = [
  'AI 概览与发展',
  '机器学习基础',
  '深度学习与神经网络',
  '计算机视觉',
  '自然语言处理与大模型',
  'AI 开发框架',
  'AI 芯片与算力',
  '昇腾 AI 软硬件栈',
  '数据工程与数据处理',
  '算法与数据结构',
  'AI 应用与行业场景',
];

export function emptyProgress(): QProgress {
  return {
    seen: 0,
    right: 0,
    wrong: 0,
    streak: 0,
    stage: 0,
    dueAt: 0,
    firstResult: null,
    lastResult: null,
    lastSeenAt: 0,
    firstSeenAt: 0,
    known: false,
  };
}

/**
 * 是否算「已掌握」。
 *
 * 两个来源：
 * 1. 系统按连续答对自动判定（streak >= MASTER_STREAK）；
 * 2. 用户主动标了「熟知」—— 用户都明确说记住了，不该再统计成没掌握。
 *    这里一并认掉，老数据里「只标了熟知、streak 还没攒够」的题也能正确计数。
 */
export function isMastered(p?: QProgress): boolean {
  return !!p && (p.streak >= MASTER_STREAK || p.known === true);
}

/** 是否已被用户标记为熟知（标记后练题队列不再出这道题） */
export function isKnown(p?: QProgress): boolean {
  return !!p && p.known === true;
}

/**
 * 由用户「手动认定已掌握」（比如标熟知时）。
 * 只是把连对次数顶到门槛，历史对错次数不动 —— 这些是真实作答记录。
 */
export function markMastered(p: QProgress): void {
  if (p.streak < MASTER_STREAK) p.streak = MASTER_STREAK;
}

/**
 * 撤销「已掌握」：连对清零并让它立刻到期，题目马上回到规划里重新排队。
 * 用于用户答错时主动「移出已掌握」。
 */
export function unmarkMastered(p: QProgress, now: number): void {
  p.streak = 0;
  p.stage = 0;
  p.dueAt = now;
}

export function typeLabel(t: QuestionType): string {
  if (t === 'single') return '单选';
  if (t === 'multiple') return '多选';
  return '判断';
}

export function selfTagLabel(t: SelfTag): string {
  if (t === 'careless') return '粗心';
  if (t === 'unknown') return '不会';
  return '蒙的';
}

/** 判分：完全一致才算对（多选题部分选对不给分，与考试一致） */
export function isCorrect(q: Question, chosen: string[]): boolean {
  if (!chosen || chosen.length === 0) return false;
  const a = q.answer.slice().sort();
  const c = chosen.slice().sort();
  if (a.length !== c.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== c[i]) return false;
  }
  return true;
}

export function percent(right: number, total: number): number {
  if (!total) return 0;
  return Math.round((right / total) * 1000) / 10;
}

/** 把选项数组转成 "A、C" 这样的展示文本 */
export function keysToText(q: Question, keys: string[]): string {
  return keys
    .map((k) => {
      const o = q.options.find((x) => x.key === k);
      return o ? `${k}. ${o.text}` : k;
    })
    .join('  ');
}
