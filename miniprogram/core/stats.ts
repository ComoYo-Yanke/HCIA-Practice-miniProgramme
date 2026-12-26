/* 统计聚合与提升方向建议（纯逻辑） */
import { StrategyInput } from './ai-prompts';
import {
  Attempt,
  ProgressMap,
  QProgress,
  Question,
  QuestionType,
  SelfTag,
  isKnown,
  isMastered,
  percent,
  selfTagLabel,
  typeLabel,
} from './schema';
import { dayStart, isDue } from './srs';

export interface TypeStat {
  type: QuestionType;
  label: string;
  total: number;
  answered: number;
  right: number;
  wrong: number;
  accuracy: number;
}

export interface DimStat {
  key: string;
  total: number;
  answered: number;
  right: number;
  wrong: number;
  accuracy: number;
}

export interface TrendPoint {
  date: string;
  label: string;
  right: number;
  wrong: number;
  accuracy: number;
}

export interface WrongTopItem {
  q: Question;
  wrong: number;
  right: number;
}

export interface ConfusionItem {
  qid: string;
  no: number;
  stem: string;
  answerKeys: string;
  /** 正确答案的选项内容（选项乱序后字母不再有可比性，按内容展示） */
  answerText: string;
  chosenKey: string;
  chosenText: string;
  count: number;
}

export interface StatsSummary {
  total: number;
  answered: number;
  mastered: number;
  right: number;
  wrong: number;
  accuracy: number;
  masteryRate: number;
  avgDurationSec: number;
  firstTryAccuracy: number;
  firstTryTotal: number;
  byType: TypeStat[];
  byChapter: DimStat[];
  byTag: DimStat[];
  trend: TrendPoint[];
  topWrong: WrongTopItem[];
  confusion: ConfusionItem[];
}

export interface Advice {
  kind: 'volume' | 'chapter' | 'tag' | 'type' | 'confusion' | 'good';
  tone: 'warn' | 'info' | 'good';
  title: string;
  detail: string;
}

function dayKey(ts: number): string {
  const d = new Date(ts);
  const m = `${d.getMonth() + 1}`.padStart(2, '0');
  const day = `${d.getDate()}`.padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/* ------------------------------------------------------- 概览数字（唯一口径） */

/**
 * 首页 / 刷题页 / 统计页共用的「概览数字」。
 *
 * 这三个页面显示的「已掌握」「待复习」必须是同一时刻的同一个值，所以统一从这里取，
 * 不允许各页面自己再算一遍——曾经就因为刷题页用整数四舍五入、首页保留一位小数，
 * 同一个 36.1% 在一处显示 36%、另一处显示 36.1%，看起来像是两套数据。
 */
export interface OverviewCounts {
  total: number;
  /** 至少做过一次的题数 */
  answered: number;
  /** 连续答对 MASTER_STREAK 次的题数 */
  mastered: number;
  /** 掌握率，保留一位小数（与首页显示口径一致） */
  masteryRate: number;
  /** 一次都没做过的题数 */
  fresh: number;
  /** 此刻就到复习时间的题数；没做过的新题不算在内 */
  dueCount: number;
  /** 错过的、且还没掌握的题数 */
  wrongCount: number;
  /** 被用户标成熟知、不会再出的题数 */
  knownCount: number;
  /** 还会出现在练题里的题数（总数 - 熟知） */
  practiceTotal: number;
  /** 今天第一次作答的题数（用来对比「今天最少学几个新题」的目标） */
  newToday: number;
}

export function overviewCounts(
  questions: Question[],
  progressOf: (id: string) => QProgress | undefined,
  now: number,
): OverviewCounts {
  let answered = 0;
  let mastered = 0;
  let fresh = 0;
  let dueCount = 0;
  let wrongCount = 0;
  let knownCount = 0;
  let newToday = 0;
  const t0 = dayStart(now);

  for (const q of questions) {
    const p = progressOf(q.id);
    if (isKnown(p)) knownCount += 1;
    if (p && p.firstSeenAt >= t0) newToday += 1;
    if (!p || !p.seen) {
      fresh += 1;
      continue;
    }
    answered += 1;
    if (isMastered(p)) mastered += 1;
    else if (p.wrong > 0) wrongCount += 1;
    // 熟知的题不再进练题队列，自然也不算「到期待复习」
    if (!isKnown(p) && isDue(p, now)) dueCount += 1;
  }

  return {
    total: questions.length,
    answered,
    mastered,
    masteryRate: percent(mastered, questions.length),
    fresh,
    dueCount,
    wrongCount,
    knownCount,
    practiceTotal: questions.length - knownCount,
    newToday,
  };
}

export function computeStats(
  questions: Question[],
  progress: ProgressMap,
  attempts: Attempt[],
  trendDays = 7,
): StatsSummary {
  const byId: Record<string, Question> = {};
  for (const q of questions) byId[q.id] = q;

  let answered = 0;
  let mastered = 0;
  let right = 0;
  let wrong = 0;
  let firstRight = 0;
  let firstTotal = 0;

  const typeMap: Record<string, TypeStat> = {};
  const chapterMap: Record<string, DimStat> = {};
  const tagMap: Record<string, DimStat> = {};

  const typeKeys: QuestionType[] = ['single', 'multiple', 'judge'];
  for (const t of typeKeys) {
    typeMap[t] = { type: t, label: typeLabel(t), total: 0, answered: 0, right: 0, wrong: 0, accuracy: 0 };
  }

  for (const q of questions) {
    const p = progress[q.id];
    const seen = p ? p.seen : 0;
    const qr = p ? p.right : 0;
    const qw = p ? p.wrong : 0;

    const ts = typeMap[q.type];
    if (ts) ts.total += 1;

    const chapter = q.chapter || '未分类';
    if (!chapterMap[chapter]) chapterMap[chapter] = { key: chapter, total: 0, answered: 0, right: 0, wrong: 0, accuracy: 0 };
    chapterMap[chapter].total += 1;

    const tags = q.tags && q.tags.length ? q.tags : ['未标注'];
    for (const tag of tags) {
      if (!tagMap[tag]) tagMap[tag] = { key: tag, total: 0, answered: 0, right: 0, wrong: 0, accuracy: 0 };
      tagMap[tag].total += 1;
    }

    if (seen > 0) {
      answered += 1;
      right += qr;
      wrong += qw;
      if (ts) {
        ts.answered += 1;
        ts.right += qr;
        ts.wrong += qw;
      }
      chapterMap[chapter].answered += 1;
      chapterMap[chapter].right += qr;
      chapterMap[chapter].wrong += qw;
      for (const tag of tags) {
        tagMap[tag].answered += 1;
        tagMap[tag].right += qr;
        tagMap[tag].wrong += qw;
      }
      if (p && p.firstResult) {
        firstTotal += 1;
        if (p.firstResult === 'correct') firstRight += 1;
      }
    }

    if (isMastered(p)) mastered += 1;
  }

  for (const t of typeKeys) {
    const s = typeMap[t];
    s.accuracy = percent(s.right, s.right + s.wrong);
  }
  const chapterStats = Object.keys(chapterMap)
    .map((k) => chapterMap[k])
    .filter((s) => s.answered > 0)
    .map((s) => {
      s.accuracy = percent(s.right, s.right + s.wrong);
      return s;
    })
    .sort((a, b) => a.accuracy - b.accuracy);

  const tagStats = Object.keys(tagMap)
    .map((k) => tagMap[k])
    .filter((s) => s.answered >= 3)
    .map((s) => {
      s.accuracy = percent(s.right, s.right + s.wrong);
      return s;
    })
    .sort((a, b) => a.accuracy - b.accuracy);

  // 趋势
  const now = new Date();
  const buckets: Record<string, TrendPoint> = {};
  for (let i = trendDays - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    const key = dayKey(d.getTime());
    buckets[key] = { date: key, label: `${d.getMonth() + 1}/${d.getDate()}`, right: 0, wrong: 0, accuracy: 0 };
  }
  let durationSum = 0;
  let durationCount = 0;
  for (const a of attempts) {
    const key = dayKey(a.at);
    if (buckets[key]) {
      if (a.correct) buckets[key].right += 1;
      else buckets[key].wrong += 1;
    }
    if (a.durationMs > 0 && a.durationMs < 10 * 60 * 1000) {
      durationSum += a.durationMs;
      durationCount += 1;
    }
  }
  const trend = Object.keys(buckets)
    .sort()
    .map((k) => {
      const b = buckets[k];
      b.accuracy = percent(b.right, b.right + b.wrong);
      return b;
    });

  // 错题榜
  const topWrong: WrongTopItem[] = questions
    .map((q) => {
      const p = progress[q.id];
      return { q, wrong: p ? p.wrong : 0, right: p ? p.right : 0 };
    })
    .filter((x) => x.wrong > 0)
    .sort((a, b) => b.wrong - a.wrong || b.q.no - a.q.no)
    .slice(0, 10);

  // 易混选项：统计"答错时选了哪个键"
  const confMap: Record<string, number> = {};
  for (const a of attempts) {
    if (a.correct) continue;
    const q = byId[a.qid];
    if (!q) continue;
    for (const c of a.chosen) {
      if (q.answer.indexOf(c) >= 0) continue;
      const key = `${a.qid}|${c}`;
      confMap[key] = (confMap[key] || 0) + 1;
    }
  }
  const confusion: ConfusionItem[] = Object.keys(confMap)
    .map((key) => {
      const parts = key.split('|');
      const q = byId[parts[0]];
      const chosenKey = parts[1];
      const opt = q ? q.options.find((o) => o.key === chosenKey) : undefined;
      const ansText = q
        ? q.answer
            .map((k) => {
              const o = q.options.find((x) => x.key === k);
              return o ? o.text : k;
            })
            .join('；')
        : '';
      return {
        qid: parts[0],
        no: q ? q.no : 0,
        stem: q ? q.stem : '',
        answerKeys: q ? q.answer.join(',') : '',
        answerText: ansText,
        chosenKey,
        chosenText: opt ? opt.text : '',
        count: confMap[key],
      };
    })
    .filter((c) => !!c.stem)
    .sort((a, b) => b.count - a.count)
    .slice(0, 8);

  return {
    total: questions.length,
    answered,
    mastered,
    right,
    wrong,
    accuracy: percent(right, right + wrong),
    masteryRate: percent(mastered, questions.length),
    avgDurationSec: durationCount ? Math.round(durationSum / durationCount / 100) / 10 : 0,
    firstTryAccuracy: percent(firstRight, firstTotal),
    firstTryTotal: firstTotal,
    byType: typeKeys.map((t) => typeMap[t]),
    byChapter: chapterStats,
    byTag: tagStats,
    trend,
    topWrong,
    confusion,
  };
}

/** 提升方向：规则式、可解释，只说能落地的事 */
export function buildAdvice(s: StatsSummary): Advice[] {
  const out: Advice[] = [];

  if (s.answered < 10) {
    out.push({
      kind: 'volume',
      tone: 'info',
      title: '先把题刷起来',
      detail: `目前只做过 ${s.answered} 道题，样本太少，统计结论还不稳。建议先完成一轮完整练习。`,
    });
    return out;
  }

  const weakChapters = s.byChapter.filter((c) => c.right + c.wrong >= 4 && c.accuracy < 60).slice(0, 3);
  if (weakChapters.length) {
    out.push({
      kind: 'chapter',
      tone: 'warn',
      title: '优先补这三个章节',
      detail: weakChapters.map((c) => `${c.key}（正确率 ${c.accuracy}%，${c.right + c.wrong} 题）`).join('；'),
    });
  }

  const typeMap: Record<string, TypeStat> = {};
  for (const t of s.byType) typeMap[t.type] = t;
  const multi = typeMap['multiple'];
  const single = typeMap['single'];
  if (multi && single && multi.right + multi.wrong >= 5 && single.right + single.wrong >= 5 && single.accuracy - multi.accuracy > 15) {
    out.push({
      kind: 'type',
      tone: 'warn',
      title: '多选题是短板',
      detail: `单选正确率 ${single.accuracy}%，多选只有 ${multi.accuracy}%。多选题要求完全选对才得分，建议在做多选时逐项判断，别靠感觉全选。`,
    });
  }

  const weakTags = s.byTag.filter((t) => t.right + t.wrong >= 4 && t.accuracy < 60).slice(0, 4);
  if (weakTags.length) {
    out.push({
      kind: 'tag',
      tone: 'info',
      title: '这些知识点要回炉',
      detail: weakTags.map((t) => `${t.key}（${t.accuracy}%，${t.right + t.wrong} 题）`).join('；'),
    });
  }

  const conf = s.confusion.filter((c) => c.count >= 2).slice(0, 3);
  if (conf.length) {
    out.push({
      kind: 'confusion',
      tone: 'info',
      title: '反复选错的干扰项',
      detail: conf.map((c) => `第 ${c.no} 题：正确答案是 ${c.answerKeys}，你 ${c.count} 次选了 ${c.chosenKey}「${c.chosenText}」`).join('；'),
    });
  }

  if (s.firstTryTotal >= 10 && s.firstTryAccuracy < 55) {
    out.push({
      kind: 'tag',
      tone: 'warn',
      title: '首次作答正确率偏低',
      detail: `第一次做就对的只有 ${s.firstTryAccuracy}%（${s.firstTryTotal} 题）。说明是知识点没掌握，不是记性问题，建议先看解析再刷，别用刷题代替学习。`,
    });
  }

  if (s.masteryRate >= 80) {
    out.push({
      kind: 'good',
      tone: 'good',
      title: '掌握度不错',
      detail: `已掌握 ${s.masteryRate}% 的题目。可以切到「随机顺序」检验真实水平，避免顺序记忆的假象。`,
    });
  }

  if (!out.length) {
    out.push({
      kind: 'good',
      tone: 'good',
      title: '暂时没有明显短板',
      detail: '各章节正确率都在 60% 以上，保持练习节奏即可。',
    });
  }

  return out;
}

/* ------------------------------------------------------ 给 AI 的事实清单 */

/** 错因自评的次数分布 */
export function selfTagCounts(attempts: Attempt[]): { label: string; count: number }[] {
  const tally: Record<string, number> = {};
  for (const a of attempts) {
    if (!a.selfTag) continue;
    tally[a.selfTag] = (tally[a.selfTag] || 0) + 1;
  }
  return Object.keys(tally).map((k) => ({ label: selfTagLabel(k as SelfTag), count: tally[k] }));
}

/** 需要多少题才纳入「最弱章节」排序，样本太少容易被一两题带偏 */
const WEAK_MIN_SAMPLE = 3;

/**
 * 把统计结果整理成给模型看的事实。
 * 这里只做筛选和排序，**不新增任何数字**，模型被要求只能用这里的值，
 * 从源头上避免它自己编出「48 题正确率 22%」这类不存在的统计。
 */
export function strategyInputOf(s: StatsSummary, bankName: string, dueCount: number, attempts: Attempt[]): StrategyInput {
  const weakChapters = s.byChapter
    .filter((c) => c.right + c.wrong >= WEAK_MIN_SAMPLE)
    .slice()
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, 3)
    .map((c) => ({ key: c.key, accuracy: c.accuracy, sample: c.right + c.wrong }));

  const typeAccuracy = s.byType
    .filter((t) => t.right + t.wrong > 0)
    .map((t) => ({ label: t.label, accuracy: t.accuracy, sample: t.right + t.wrong }));

  const weakStems = s.topWrong.slice(0, 3).map((w) => {
    const stem = w.q.stem.replace(/\s+/g, ' ');
    return stem.length > 34 ? `${stem.slice(0, 34)}…` : stem;
  });

  return {
    bankName,
    total: s.total,
    answered: s.answered,
    accuracy: s.accuracy,
    firstTryAccuracy: s.firstTryAccuracy,
    masteryRate: s.masteryRate,
    avgDurationSec: s.avgDurationSec,
    dueCount,
    typeAccuracy,
    weakChapters,
    selfTags: selfTagCounts(attempts),
    weakStems,
  };
}

/**
 * 事实清单的指纹。
 * 数据没变就不重复请求模型；一旦又练了几题，指纹变化会自然触发重新生成。
 */
export function strategyFingerprint(input: StrategyInput): string {
  const raw = JSON.stringify(input);
  let h = 5381;
  for (let i = 0; i < raw.length; i++) h = ((h << 5) + h + raw.charCodeAt(i)) >>> 0;
  return `s${h.toString(16)}`;
}

