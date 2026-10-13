/* 选项乱序显示：避免靠背「答案选 B」，同时保证解析里的字母指代依然对得上 */
import { Question, QuestionOption } from './schema';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];

export interface DisplayOption {
  /** 本次显示使用的字母 A/B/C/D… */
  key: string;
  text: string;
  /** 题库中的原始字母，作为跨乱序的稳定标识 */
  origin: string;
}

export interface DisplayQuestion {
  options: DisplayOption[];
  /** 正确答案在「本次显示字母」下的集合 */
  answerKeys: string[];
  /** 显示字母 -> 原始字母（作答记录要换算回原始字母） */
  originOf: Record<string, string>;
  /** 原始字母 -> 显示字母（用于改写解析正文里的字母指代） */
  letterMap: Record<string, string>;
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
 * 生成一道题的显示形态。
 * - 判断题固定「正确/错误」，不打乱；
 * - 单选/多选在开启乱序时打乱选项内容并重新编号 A/B/C/D。
 */
export function buildDisplay(q: Question, doShuffle: boolean, rng?: () => number): DisplayQuestion {
  const rand = rng || Math.random;

  if (q.type === 'judge' || !doShuffle) {
    const options: DisplayOption[] = q.options.map((o) => ({ key: o.key, text: o.text, origin: o.key }));
    const originOf: Record<string, string> = {};
    const letterMap: Record<string, string> = {};
    for (const o of options) {
      originOf[o.key] = o.origin;
      letterMap[o.origin] = o.key;
    }
    return { options, answerKeys: q.answer.slice().sort(), originOf, letterMap };
  }

  const shuffled = shuffle(q.options as QuestionOption[], rand);
  const options: DisplayOption[] = shuffled.map((o, i) => ({
    key: LETTERS[i] || String(i + 1),
    text: o.text,
    origin: o.key,
  }));

  const originOf: Record<string, string> = {};
  const letterMap: Record<string, string> = {};
  for (const o of options) {
    originOf[o.key] = o.origin;
    letterMap[o.origin] = o.key;
  }

  const answerKeys = options
    .filter((o) => q.answer.indexOf(o.origin) >= 0)
    .map((o) => o.key)
    .sort();

  return { options, answerKeys, originOf, letterMap };
}

/**
 * 把解析正文里的选项字母指代改写成本次显示的字母。
 *
 * 只替换「独立字母」（前后都不是英文字母/数字/下划线），因此
 * MindSpore、CANN、ReLU、DBSCAN、F1、C4.5、ID3 这类都不会被误伤。
 * 刻意不使用后行断言（lookbehind），以免旧版 iOS JavaScriptCore 直接解析失败。
 */
export function remapLetters(text: string, letterMap: Record<string, string>): string {
  if (!text) return text;
  return text.replace(/(^|[^A-Za-z0-9_])([A-F])(?![A-Za-z0-9_])/g, (_m: string, pre: string, ch: string) => {
    const mapped = letterMap[ch];
    return pre + (mapped || ch);
  });
}

/** 本次显示下正确答案的文案，例如 "B. 链式法则" */
export function displayAnswerText(d: DisplayQuestion): string {
  return d.options
    .filter((o) => d.answerKeys.indexOf(o.key) >= 0)
    .map((o) => `${o.key}. ${o.text}`)
    .join('  ');
}

/** 本次显示下用户所选选项的文案 */
export function displayChosenText(d: DisplayQuestion, chosen: string[]): string {
  return d.options
    .filter((o) => chosen.indexOf(o.key) >= 0)
    .map((o) => `${o.key}. ${o.text}`)
    .join('  ');
}

/** 判分：本次显示的答案集合与作答集合完全一致 */
export function isDisplayCorrect(d: DisplayQuestion, chosen: string[]): boolean {
  if (!chosen.length) return false;
  return d.answerKeys.length === chosen.length && d.answerKeys.every((k) => chosen.indexOf(k) >= 0);
}
