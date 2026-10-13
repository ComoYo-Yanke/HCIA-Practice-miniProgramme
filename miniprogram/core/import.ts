/* 导入器：宽松读入 + 严格校验（纯逻辑） */
import { Bank, BankMeta, Question, QuestionOption, QuestionType } from './schema';

export interface ImportIssue {
  index: number;
  field: string;
  rawValue: string;
  message: string;
  suggestion: string;
}

export interface ImportResult {
  ok: boolean;
  bank: Bank | null;
  issues: ImportIssue[];
  validCount: number;
  skippedCount: number;
}

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
const TRUE_WORDS = ['对', '正确', '是', 'T', '√', 'TRUE', 'Y', 'YES'];
const FALSE_WORDS = ['错', '错误', '否', 'F', '×', 'X', 'FALSE', 'N', 'NO'];

function str(v: unknown): string {
  return typeof v === 'string' ? v : v === undefined || v === null ? '' : String(v);
}

/** 题型归一化：接受中英文各种写法 */
export function normalizeType(raw: unknown): QuestionType | null {
  const s = str(raw).trim().toLowerCase();
  if (!s) return null;
  if (s === 'single' || s === '单选' || s === '单选题' || s === '1' || s === 'single_choice') return 'single';
  if (s === 'multiple' || s === '多选' || s === '多选题' || s === '2' || s === 'multi') return 'multiple';
  if (s === 'judge' || s === '判断' || s === '判断题' || s === '3' || s === 'boolean' || s === 'tf') return 'judge';
  return null;
}

/** 答案归一化：接受 "A,C" / ["A","C"] / "AC" / "A、C" / "对" / "T" 等 */
export function normalizeAnswer(raw: unknown, type: QuestionType): string[] {
  if (Array.isArray(raw)) {
    const out: string[] = [];
    for (const item of raw) {
      const s = str(item).trim().toUpperCase();
      if (TRUE_WORDS.indexOf(s) >= 0) out.push('T');
      else if (FALSE_WORDS.indexOf(s) >= 0) out.push('F');
      else if (s.length === 1 && LETTERS.indexOf(s) >= 0) out.push(s);
    }
    return uniq(out);
  }
  const cleaned = str(raw).replace(/[。．.]\s*$/, '').trim();
  if (!cleaned) return [];
  const up = cleaned.toUpperCase();
  if (type === 'judge') {
    if (TRUE_WORDS.indexOf(up) >= 0 || TRUE_WORDS.indexOf(cleaned) >= 0) return ['T'];
    if (FALSE_WORDS.indexOf(up) >= 0 || FALSE_WORDS.indexOf(cleaned) >= 0) return ['F'];
    return [];
  }
  const parts = up.split(/[,，、;；\s/|]+/).map((x) => x.replace(/[^A-H]/g, '')).filter((x) => x.length === 1);
  if (parts.length === 0 && /^[A-H]{2,}$/.test(up)) return uniq(up.split(''));
  return uniq(parts);
}

function uniq(arr: string[]): string[] {
  const out: string[] = [];
  for (const a of arr) if (out.indexOf(a) < 0) out.push(a);
  return out.sort();
}

const JUDGE_OPTIONS: QuestionOption[] = [
  { key: 'T', text: '正确' },
  { key: 'F', text: '错误' },
];

/** 选项归一化：接受 [{key,text}] / ["文本", ...] / {A:"文本"} */
function normalizeOptions(raw: unknown, type: QuestionType): QuestionOption[] {
  if (type === 'judge') {
    if (Array.isArray(raw) && raw.length >= 2) {
      const opts = raw
        .map((o) => (o && typeof o === 'object' ? ({ key: str((o as QuestionOption).key).toUpperCase(), text: str((o as QuestionOption).text) } as QuestionOption) : null))
        .filter((o): o is QuestionOption => !!o && !!o.key);
      if (opts.length >= 2) {
        return opts.map((o) => (o.key === 'T' || o.key === '对' ? { key: 'T', text: o.text || '正确' } : { key: 'F', text: o.text || '错误' }));
      }
    }
    return JUDGE_OPTIONS.map((o) => ({ key: o.key, text: o.text }));
  }
  const out: QuestionOption[] = [];
  if (Array.isArray(raw)) {
    raw.forEach((o, i) => {
      if (o && typeof o === 'object') {
        const key = str((o as QuestionOption).key).toUpperCase();
        const text = str((o as QuestionOption).text);
        if (key && text) out.push({ key, text });
      } else {
        const text = str(o);
        if (text) out.push({ key: LETTERS[out.length] || String(i), text });
      }
    });
  } else if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    Object.keys(obj)
      .sort()
      .forEach((k) => {
        const text = str(obj[k]);
        if (text) out.push({ key: k.toUpperCase(), text });
      });
  }
  return out;
}

function guessName(filename: string): string {
  const base = filename.replace(/\.json$/i, '');
  return base || '导入题库';
}

/**
 * 解析外部题库 JSON。
 * 结构宽松：顶层可以是 {bank,questions}，也可以是纯数组，或 {questions:[...]}。
 */
export function parseBank(text: string, filename: string): ImportResult {
  const issues: ImportIssue[] = [];
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch (e) {
    return {
      ok: false,
      bank: null,
      issues: [{ index: -1, field: '$', rawValue: '', message: 'JSON 语法错误，文件无法解析', suggestion: `请检查逗号、引号是否合法：${(e as Error).message}` }],
      validCount: 0,
      skippedCount: 0,
    };
  }

  let rawQuestions: unknown[] = [];
  let metaRaw: Record<string, unknown> = {};

  if (Array.isArray(data)) {
    rawQuestions = data;
  } else if (data && typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    const qs = obj.questions ?? obj.data ?? obj.list ?? obj.items;
    if (Array.isArray(qs)) rawQuestions = qs;
    if (obj.bank && typeof obj.bank === 'object') metaRaw = obj.bank as Record<string, unknown>;
    else metaRaw = obj;
  }

  if (!rawQuestions.length) {
    return {
      ok: false,
      bank: null,
      issues: [{ index: -1, field: 'questions', rawValue: '', message: '未找到题目数组', suggestion: '顶层请使用 { "questions": [ ... ] } 结构，或直接提供一个题目数组' }],
      validCount: 0,
      skippedCount: 0,
    };
  }

  const questions: Question[] = [];
  const seenIds: Record<string, number> = {};

  rawQuestions.forEach((rq, i) => {
    const o = (rq && typeof rq === 'object' ? rq : {}) as Record<string, unknown>;
    const stem = str(o.stem ?? o.question ?? o.title ?? o.content).trim();
    if (!stem) {
      issues.push({ index: i, field: 'stem', rawValue: '', message: '题干为空', suggestion: '跳过该题' });
      return;
    }
    const rawAnswer = o.answer ?? o.correctAnswer ?? o.correct ?? o.key;
    let type = normalizeType(o.type ?? o.questionType);
    if (!type) {
      const len = normalizeAnswer(rawAnswer, 'single').length;
      type = len > 1 ? 'multiple' : 'single';
      issues.push({ index: i, field: 'type', rawValue: str(o.type), message: `无法识别题型，已按答案数量推断为${type === 'multiple' ? '多选' : '单选'}`, suggestion: '建议显式提供 "type": "single" | "multiple" | "judge"' });
    }
    const options = normalizeOptions(o.options ?? o.choices, type);
    const answer = normalizeAnswer(rawAnswer, type);

    if (!answer.length) {
      issues.push({ index: i, field: 'answer', rawValue: str(rawAnswer), message: '答案无法识别', suggestion: '答案请用 "A,C" 或 ["A","C"]；判断题用 "对"/"错" 或 "T"/"F"' });
      return;
    }
    if (type !== 'judge' && options.length < 2) {
      issues.push({ index: i, field: 'options', rawValue: '', message: `选项不足（${options.length} 个）`, suggestion: '选择题至少需要 2 个选项' });
      return;
    }
    for (const a of answer) {
      if (!options.some((x) => x.key === a)) {
        issues.push({ index: i, field: 'answer', rawValue: a, message: `答案 "${a}" 不在选项中`, suggestion: '检查答案键是否与选项 key 对应' });
        return;
      }
    }
    if (type === 'single' && answer.length !== 1) {
      issues.push({ index: i, field: 'answer', rawValue: answer.join(','), message: '单选题给出了多个答案', suggestion: '已按多选处理或请修正答案' });
    }

    let id = str(o.id).trim();
    if (!id) id = `imp-${i}-${hash(stem)}`;
    if (seenIds[id] !== undefined) {
      issues.push({ index: i, field: 'id', rawValue: id, message: `id 与第 ${seenIds[id] + 1} 条重复`, suggestion: '已自动追加后缀，建议源文件保证 id 唯一' });
      id = `${id}-${i}`;
    }
    seenIds[id] = i;

    questions.push({
      id,
      no: typeof o.no === 'number' ? o.no : i + 1,
      type,
      stem,
      options,
      answer,
      analysis: str(o.analysis ?? o.explain ?? o.explanation).trim(),
      tags: Array.isArray(o.tags) ? o.tags.map(str).filter((t) => !!t) : [],
      chapter: str(o.chapter).trim(),
      difficulty: typeof o.difficulty === 'number' ? o.difficulty : null,
      source: str(o.source) || filename,
      reviewNote: str(o.reviewNote).trim() || undefined,
    });
  });

  const skipped = rawQuestions.length - questions.length;
  const meta: BankMeta = {
    id: str(metaRaw.id).trim() || `imported-${Date.now()}`,
    name: str(metaRaw.name).trim() || guessName(filename),
    subject: str(metaRaw.subject).trim() || '未分类',
    version: str(metaRaw.version).trim() || '1.0.0',
    description: str(metaRaw.description).trim(),
    sourceFile: filename,
    questionCount: questions.length,
  };

  return {
    ok: questions.length > 0,
    bank: { schemaVersion: '1.0', bank: meta, questions },
    issues,
    validCount: questions.length,
    skippedCount: skipped,
  };
}

/** 简易稳定哈希（与生成脚本的 sha1 无关，仅用于兜底 id） */
function hash(s: string): string {
  let h = 5381;
  for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0;
  return h.toString(16).slice(0, 8);
}
