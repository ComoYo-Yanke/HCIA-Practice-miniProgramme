/* AI 提示词构造与输出清洗（纯逻辑，禁止调用任何 wx.* API） */
import { Question, typeLabel } from './schema';

/** 解析类回答的目标字数 */
export const ANALYSIS_MAX_CHARS = 180;
/** 策略类回答的目标字数 */
export const STRATEGY_MAX_CHARS = 160;

/**
 * 清洗模型输出。
 * 提示词里已经反复要求「不要 Markdown」，但小模型经常不听，
 * 所以这里在代码层再兜一遍：去标记、去标题、去客套开场，最后按字数截断。
 */
export function cleanAiText(raw: string, maxChars = ANALYSIS_MAX_CHARS): string {
  let t = String(raw || '');
  // 去掉 qwen3 的思考段落
  t = t.replace(/<\/?think>/gi, '');
  // 去掉代码围栏
  t = t.replace(/```[\s\S]*?```/g, '');
  // 去掉 Markdown 标题行
  t = t
    .split('\n')
    .filter((line) => !/^\s*#{1,6}\s/.test(line))
    .join('\n');
  // 去掉行首项目符号与编号
  t = t.replace(/^\s*(?:[-*•·]|\d+[.、)）])\s*/gm, '');
  // 去掉强调与代码符号
  t = t.replace(/[*_`~]/g, '');
  // 去掉分隔线残留
  t = t.replace(/^\s*-{3,}\s*$/gm, '');
  // 压缩空白
  t = t.replace(/[ \t]+/g, ' ').replace(/\n{2,}/g, '\n').trim();
  // 去掉常见客套开场
  t = t.replace(/^(?:好的|当然|没问题|以下是|下面是|根据(?:你|您)(?:提供|给)的)[^\n。：:]{0,24}[。：:，,]?\s*/g, '');
  t = t.trim();
  if (t.length > maxChars) {
    const cut = t.slice(0, maxChars);
    const stop = Math.max(cut.lastIndexOf('。'), cut.lastIndexOf('；'), cut.lastIndexOf('\n'));
    t = `${stop > maxChars * 0.5 ? cut.slice(0, stop + 1) : cut}…`;
  }
  return t;
}

function optionLine(q: Question): string {
  return q.options.map((o) => `${o.key} ${o.text}`).join('  ');
}

/**
 * 生成一道题的解析提示词。
 * 用单段纯文本而不是 chat 的 system/user 分离——本机 qwen3:8b 实测对
 * 单段 prompt 的指令遵守度明显更好，system 消息常被无视。
 */
export function buildAnalysisPrompt(q: Question, chosen?: string[], wrong?: boolean): string {
  const lines: string[] = [
    `下面是一道${typeLabel(q.type)}题，请写解析。`,
    '',
    `题干：${q.stem}`,
    `选项：${optionLine(q)}`,
    `正确答案：${q.answer.join('、')}`,
  ];
  if (chosen && chosen.length) lines.push(`考生选择：${chosen.join('、')}`);
  if (wrong && chosen && chosen.length) {
    lines.push('', `要求：只依据上面这道题，不要改写题干、不要另出题目。只输出解析正文，不要标题、不要复述题干、不要用星号井号。先用一句话说明考生错在哪，再讲正确项为什么对，再说清主要干扰项。${ANALYSIS_MAX_CHARS} 字以内。解析：`);
  } else {
    lines.push('', `要求：只依据上面这道题，不要改写题干、不要另出题目。只输出解析正文，不要标题、不要复述题干、不要用星号井号。先讲正确项为什么对，再讲主要干扰项错在哪。${ANALYSIS_MAX_CHARS} 字以内。解析：`);
  }
  return lines.join('\n');
}

export interface StrategyInput {
  bankName: string;
  total: number;
  answered: number;
  accuracy: number;
  firstTryAccuracy: number;
  masteryRate: number;
  avgDurationSec: number;
  /** 当前按遗忘曲线该复习的题量 */
  dueCount: number;
  typeAccuracy: { label: string; accuracy: number; sample: number }[];
  weakChapters: { key: string; accuracy: number; sample: number }[];
  selfTags: { label: string; count: number }[];
  /** 反复做错的题干预览，帮助模型点出具体知识点 */
  weakStems: string[];
}

/**
 * 生成刷题策略提示词。
 * 明确禁止编造新数字——实测不提这句时，模型会把「掌握度 22%」改写成
 * 「48 题正确率 22%」这类不存在的统计。
 */
export function buildStrategyPrompt(s: StrategyInput): string {
  const lines: string[] = ['以下是某考生备考 HCIA-AI 的刷题数据，请给出接下来的刷题策略。', '', '数据：'];
  lines.push(`题库 ${s.bankName}，共 ${s.total} 题，已练 ${s.answered} 题，总正确率 ${s.accuracy}%，首次作答正确率 ${s.firstTryAccuracy}%，掌握度 ${s.masteryRate}%。`);
  lines.push(`平均每题 ${s.avgDurationSec} 秒，按遗忘曲线当前待复习 ${s.dueCount} 题。`);
  if (s.typeAccuracy.length) {
    lines.push(`分题型正确率：${s.typeAccuracy.map((t) => `${t.label} ${t.accuracy}%（${t.sample} 题）`).join('，')}。`);
  }
  if (s.weakChapters.length) {
    lines.push(`最弱章节：${s.weakChapters.map((c) => `${c.key} ${c.accuracy}%（${c.sample} 题）`).join('，')}。`);
  }
  if (s.selfTags.length) {
    lines.push(`错因自评：${s.selfTags.map((t) => `${t.label} ${t.count} 次`).join('，')}。`);
  }
  if (s.weakStems.length) {
    lines.push(`反复做错的题：${s.weakStems.join(' / ')}`);
  }
  lines.push(
    '',
    `要求：只能用上面出现过的数字，不要编造或推算新数字。给 3 条编号建议，每条不超过 30 字，直接说做法。不要开场白、不要标题、不要用星号井号。总字数 ${STRATEGY_MAX_CHARS} 字以内。建议：`,
  );
  return lines.join('\n');
}

/** 连通性自检用的极短提示词 */
export function buildPingPrompt(): string {
  return '只回复两个字：可用';
}
