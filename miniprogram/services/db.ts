/* 持久化与题库加载：唯一允许调用 wx.* 的数据访问层 */
import {
  Attempt,
  Bank,
  BankMeta,
  DEFAULT_AI,
  DEFAULT_SETTINGS,
  ProgressMap,
  QProgress,
  Question,
  QuestionType,
  SelfTag,
  Settings,
  emptyProgress,
  markMastered,
  typeLabel,
  unmarkMastered,
} from '../core/schema';
import { ImportResult, parseBank } from '../core/import';
import { applySchedule, normalizeProgress } from '../core/srs';

declare const require: (path: string) => any;

const K_SETTINGS = 'hcia:settings:v1';
const K_IMPORTED = 'hcia:imported:v1';
const K_PROGRESS = (bankId: string) => `hcia:progress:${bankId}`;
const K_ATTEMPTS = (bankId: string) => `hcia:attempts:${bankId}`;
/* AI 策略建议的缓存：键是数据快照指纹 */
const K_AI_STRATEGY = 'hcia:ai-strategy:v1';
/* 旧版单题 AI 解析的缓存键。解析现在只在刷题页内存里活着，这个键只用于清理历史遗留数据 */
const K_AI_ANALYSIS_LEGACY = 'hcia:ai-analysis:v1';

const MAX_ATTEMPTS = 2000;

/**
 * 题库目录。
 *
 * 千万不要写成模块顶层的 `const BANK_DIR = `${wx.env.USER_DATA_PATH}/banks``：
 * 那是在模块加载期求值 wx API，一旦此刻 wx 尚未就绪就会抛错，导致引用本模块的
 * **所有页面都注册不上**，现象就是「小程序有外壳、页面内容全空」且难以定位。
 * 所以这里一律延迟到函数内部求值。
 */
function bankDir(): string {
  return `${wx.env.USER_DATA_PATH}/banks`;
}

/**
 * 内置题库延迟加载。
 *
 * 用 require 而不是顶层 import：题库模块（体积较大）如果编译或加载失败，
 * 错误可以被页面捕获并显示出来，而不是直接让整页白屏。
 */
let builtinCache: Bank[] | null = null;
function builtinBanks(): Bank[] {
  if (builtinCache) return builtinCache;
  const mod = require('../data/banks/registry');
  const list: Bank[] = (mod && mod.BUILTIN_BANKS) || [];
  builtinCache = list;
  return list;
}

interface ImportedEntry {
  meta: BankMeta;
  path: string;
  importedAt: number;
}

export interface BankListItem {
  meta: BankMeta;
  builtin: boolean;
  active: boolean;
}

const bankCache: Record<string, Bank> = {};
const progressCache: Record<string, ProgressMap> = {};

/* ------------------------------------------------------------------ 设置 */

export function getSettings(): Settings {
  const raw = wx.getStorageSync(K_SETTINGS);
  const merged =
    raw && typeof raw === 'object'
      ? (Object.assign({}, DEFAULT_SETTINGS, raw as Partial<Settings>) as Settings)
      : (Object.assign({}, DEFAULT_SETTINGS) as Settings);
  // 早期版本用的是单值 activeBankId，这里只纠正形状；空数组表示「全部启用」
  if (!Array.isArray(merged.activeBankIds)) merged.activeBankIds = [];
  // ai 是嵌套对象，浅合并会把缺字段的对象整个顶掉，这里补一层深合并
  merged.ai = Object.assign({}, DEFAULT_AI, merged.ai || {}) as typeof DEFAULT_AI;
  return merged;
}

export function saveSettings(patch: Partial<Settings>): Settings {
  const next = Object.assign(getSettings(), patch);
  wx.setStorageSync(K_SETTINGS, next);
  return next;
}

/* ------------------------------------------------------------------ 题库 */

function readImportedEntries(): ImportedEntry[] {
  const raw = wx.getStorageSync(K_IMPORTED);
  return Array.isArray(raw) ? (raw as ImportedEntry[]) : [];
}

function writeImportedEntries(list: ImportedEntry[]) {
  wx.setStorageSync(K_IMPORTED, list);
}

function readBankFile(filePath: string): Bank | null {
  try {
    const text = wx.getFileSystemManager().readFileSync(filePath, 'utf8') as string;
    return JSON.parse(text) as Bank;
  } catch (e) {
    console.error('读取题库文件失败', filePath, e);
    return null;
  }
}

/** 生效的题库 id：设置里为空、或选中的都失效时，视为全部启用 */
function resolveEnabledIds(settings: Settings, all: BankMeta[]): string[] {
  const chosen = (settings.activeBankIds || []).filter((id) => all.some((m) => m.id === id));
  return chosen.length ? chosen : all.map((m) => m.id);
}

/** 内置题库注册表 + 用户导入题库 */
export function listBanks(): BankListItem[] {
  const settings = getSettings();
  const builtin = builtinBanks();
  const imported = readImportedEntries();
  const all: BankMeta[] = [];
  for (const b of builtin) all.push(b.bank);
  for (const e of imported) all.push(e.meta);
  const enabled = resolveEnabledIds(settings, all);

  const out: BankListItem[] = [];
  for (const b of builtin) {
    out.push({ meta: b.bank, builtin: true, active: enabled.indexOf(b.bank.id) >= 0 });
  }
  for (const e of imported) {
    out.push({ meta: e.meta, builtin: false, active: enabled.indexOf(e.meta.id) >= 0 });
  }
  return out;
}

export function getBank(bankId: string): Bank | null {
  if (bankCache[bankId]) return bankCache[bankId];
  const builtin = builtinBanks().find((b) => b.bank.id === bankId);
  if (builtin) {
    bankCache[bankId] = builtin;
    return builtin;
  }
  const entry = readImportedEntries().find((e) => e.meta.id === bankId);
  if (!entry) return null;
  const bank = readBankFile(entry.path);
  if (bank) bankCache[bankId] = bank;
  return bank;
}

/** 合并视图用的分隔符 */
const KEY_SEP = '#';

/** 把合并 id 拆回 (题库id, 题目id) */
export function splitKey(key: string): { bankId: string; qid: string } {
  const i = key.indexOf(KEY_SEP);
  if (i < 0) return { bankId: '', qid: key };
  return { bankId: key.slice(0, i), qid: key.slice(i + 1) };
}

/** 当前启用的题库，可能是多个；全部失效时回退为全部 */
export function getActiveBanks(): Bank[] {
  const list = listBanks();
  if (!list.length) return [];
  const enabled = list.filter((b) => b.active).map((b) => b.meta.id);
  const ids = enabled.length ? enabled : list.map((b) => b.meta.id);
  const out: Bank[] = [];
  for (const id of ids) {
    const b = getBank(id);
    if (b) out.push(b);
  }
  return out;
}

/** 启用 / 停用某个题库。至少保留一个，否则不做改动 */
export function setBankEnabled(bankId: string, enabled: boolean): Settings {
  const list = listBanks();
  const currently = list.filter((b) => b.active).map((b) => b.meta.id);
  let next = currently.slice();
  if (enabled) {
    if (next.indexOf(bankId) < 0) next.push(bankId);
  } else {
    next = next.filter((id) => id !== bankId);
  }
  if (!next.length) return getSettings();
  return saveSettings({ activeBankIds: next });
}

export interface MergedView {
  banks: Bank[];
  /** 题目 id 已改写为「题库id#题目id」，保证多题库合并后不冲突 */
  questions: Question[];
  progress: ProgressMap;
  attempts: Attempt[];
}

/**
 * 把启用中的题库合并成一份练习视图。
 * 题目 id 加题库前缀，避免不同题库里同 id 的题互相覆盖；进度与作答明细同步改写。
 */
export function getMergedView(): MergedView {
  const banks = getActiveBanks();
  const questions: Question[] = [];
  const progress: ProgressMap = {};
  const attempts: Attempt[] = [];

  for (const b of banks) {
    const bid = b.bank.id;
    for (const q of b.questions) {
      questions.push({
        id: bid + KEY_SEP + q.id,
        no: q.no,
        type: q.type,
        stem: q.stem,
        options: q.options,
        answer: q.answer,
        analysis: q.analysis,
        tags: q.tags,
        chapter: q.chapter,
        difficulty: q.difficulty,
        source: q.source,
        reviewNote: q.reviewNote,
      });
    }
    const p = getProgress(bid);
    for (const k of Object.keys(p)) progress[bid + KEY_SEP + k] = p[k];
    for (const a of getAttempts(bid)) {
      attempts.push({
        qid: bid + KEY_SEP + a.qid,
        chosen: a.chosen,
        correct: a.correct,
        at: a.at,
        durationMs: a.durationMs,
        selfTag: a.selfTag,
      });
    }
  }
  attempts.sort((x, y) => x.at - y.at);
  return { banks, questions, progress, attempts };
}

/** 需要「单个题库」语义的旧调用点：取第一个启用的题库 */
export function getActiveBank(): Bank | null {
  const banks = getActiveBanks();
  return banks.length ? banks[0] : null;
}

export function setActiveBank(bankId: string) {
  setBankEnabled(bankId, true);
}

/** 从聊天文件导入题库（tempFilePath 来自 wx.chooseMessageFile） */
export function importBankFromPath(tempFilePath: string, filename: string): { result: ImportResult; bankId: string } {
  let text = '';
  try {
    text = wx.getFileSystemManager().readFileSync(tempFilePath, 'utf8') as string;
  } catch (e) {
    return {
      result: {
        ok: false,
        bank: null,
        issues: [{ index: -1, field: '$', rawValue: '', message: '文件读取失败', suggestion: String(e) }],
        validCount: 0,
        skippedCount: 0,
      },
      bankId: '',
    };
  }

  const result = parseBank(text, filename);
  if (!result.ok || !result.bank) return { result, bankId: '' };

  const bank = result.bank;
  // 同 id 重复导入：覆盖旧文件
  const list = readImportedEntries().filter((e) => e.meta.id !== bank.bank.id);
  try {
    const fs = wx.getFileSystemManager();
    try {
      fs.mkdirSync(bankDir(), true);
    } catch (e) {
      /* 目录已存在 */
    }
    const filePath = `${bankDir()}/${bank.bank.id}.json`;
    fs.writeFileSync(filePath, JSON.stringify(bank), 'utf8');
    list.push({ meta: bank.bank, path: filePath, importedAt: Date.now() });
    writeImportedEntries(list);
    delete bankCache[bank.bank.id];
    return { result, bankId: bank.bank.id };
  } catch (e) {
    return {
      result: { ok: false, bank: null, issues: [{ index: -1, field: '$', rawValue: '', message: '题库保存失败', suggestion: String(e) }], validCount: 0, skippedCount: 0 },
      bankId: '',
    };
  }
}

export function deleteImportedBank(bankId: string) {
  const entries = readImportedEntries();
  const target = entries.find((e) => e.meta.id === bankId);
  if (target) {
    try {
      wx.getFileSystemManager().unlinkSync(target.path);
    } catch (e) {
      /* 文件可能已不存在 */
    }
  }
  writeImportedEntries(entries.filter((e) => e.meta.id !== bankId));
  delete bankCache[bankId];
  delete progressCache[bankId];
  wx.removeStorageSync(K_PROGRESS(bankId));
  wx.removeStorageSync(K_ATTEMPTS(bankId));
  const s = getSettings();
  saveSettings({ activeBankIds: (s.activeBankIds || []).filter((id) => id !== bankId) });
}

/* ------------------------------------------------------------ 做题进度 */

export function getProgress(bankId: string): ProgressMap {
  if (progressCache[bankId]) return progressCache[bankId];
  const raw = wx.getStorageSync(K_PROGRESS(bankId));
  const stored: ProgressMap = raw && typeof raw === 'object' ? (raw as ProgressMap) : {};
  // 迁移：引入艾宾浩斯调度前存下的记录没有 stage / dueAt，补齐为「立即可复习」。
  // 只做一次（首次加载该题库时），避免每次读取都遍历改写。
  const now = Date.now();
  const map: ProgressMap = {};
  let changed = false;
  for (const qid of Object.keys(stored)) {
    const p = stored[qid];
    // normalizeProgress 是原地改写并返回同一个对象，所以必须在调用前判断是否需要迁移
    const needsMigration = typeof p.stage !== 'number' || typeof p.dueAt !== 'number';
    map[qid] = normalizeProgress(p, now);
    if (needsMigration) changed = true;
  }
  progressCache[bankId] = map;
  if (changed) wx.setStorageSync(K_PROGRESS(bankId), map);
  return map;
}

function saveProgress(bankId: string, map: ProgressMap) {
  progressCache[bankId] = map;
  wx.setStorageSync(K_PROGRESS(bankId), map);
}

export function getAttempts(bankId: string): Attempt[] {
  const raw = wx.getStorageSync(K_ATTEMPTS(bankId));
  return Array.isArray(raw) ? (raw as Attempt[]) : [];
}

/** 记录一次作答；返回更新后的该题进度 */
export function recordAnswer(
  bankId: string,
  qid: string,
  chosen: string[],
  correct: boolean,
  durationMs: number,
  selfTag?: SelfTag,
): QProgress {
  const map = getProgress(bankId);
  const p = map[qid] ? map[qid] : emptyProgress();
  const now = Date.now();
  if (!p.seen) p.firstSeenAt = now; // 第一次作答：记下「今天学了几道新题」的依据
  p.seen += 1;
  if (correct) {
    p.right += 1;
    p.streak += 1;
    p.lastResult = 'correct';
  } else {
    p.wrong += 1;
    p.streak = 0;
    p.lastResult = 'wrong';
  }
  if (!p.firstResult) p.firstResult = correct ? 'correct' : 'wrong';
  p.lastSeenAt = now;
  // 推进艾宾浩斯阶段并算出下次该复习的时间
  applySchedule(p, correct, now);
  map[qid] = p;
  saveProgress(bankId, map);

  const attempts = getAttempts(bankId);
  attempts.push({ qid, chosen: chosen.slice(), correct, at: now, durationMs, selfTag });
  wx.setStorageSync(K_ATTEMPTS(bankId), attempts.length > MAX_ATTEMPTS ? attempts.slice(attempts.length - MAX_ATTEMPTS) : attempts);

  return p;
}

/** 给最近一次答错的题补记错因（答错后由用户一键自评） */
export function tagLastAttempt(bankId: string, selfTag: SelfTag) {
  const attempts = getAttempts(bankId);
  const last = attempts[attempts.length - 1];
  if (!last || last.correct) return;
  last.selfTag = selfTag;
  wx.setStorageSync(K_ATTEMPTS(bankId), attempts);
}

/* ------------------------------------------------------------ 熟知题目 */

/**
 * 标记 / 取消标记「熟知」。
 * 熟知 = 用户确认这题已经记住了，练题队列从此不再出它（只能在熟知列表里移出）。
 * 标熟知的题同时算「已掌握」——用户都明确说记住了，不该再统计成没掌握。
 * 反过来取消熟知不撤销已掌握（那是独立的事实判断）。
 */
export function setKnown(bankId: string, qid: string, known: boolean): boolean {
  const map = getProgress(bankId);
  const p = map[qid] ? map[qid] : emptyProgress();
  p.known = !!known;
  if (p.known) markMastered(p);
  map[qid] = p;
  saveProgress(bankId, map);
  return p.known;
}

export function toggleKnown(bankId: string, qid: string): boolean {
  const map = getProgress(bankId);
  const p = map[qid] ? map[qid] : emptyProgress();
  return setKnown(bankId, qid, !p.known);
}

/**
 * 撤销「已掌握」：连对清零、立刻到期，题目重新回到规划里排队。
 * 用户在巩固通道里答错时用这个把题退回练题库；顺带取消熟知，
 * 否则它还挂在熟知列表里，退回规划也不会再出。
 */
export function demoteMastered(bankId: string, qid: string): boolean {
  const map = getProgress(bankId);
  const p = map[qid];
  if (!p) return false;
  unmarkMastered(p, Date.now());
  p.known = false;
  map[qid] = p;
  saveProgress(bankId, map);
  return true;
}

export interface KnownItem {
  /** 合并 id：bankId#qid */
  key: string;
  bankId: string;
  bankName: string;
  qid: string;
  no: number;
  type: QuestionType;
  typeLabelText: string;
  chapter: string;
  stem: string;
  answerText: string;
  seen: number;
  right: number;
  wrong: number;
  knownAt: number;
}

/**
 * 熟知列表。
 * 默认按「最近标记的排前面」——刚标完的题最需要能立刻看到、确认或撤销。
 */
export function listKnown(): KnownItem[] {
  const out: KnownItem[] = [];
  for (const bank of getActiveBanks()) {
    const bankId = bank.bank.id;
    const bankName = bank.bank.name;
    const prog = getProgress(bankId);
    for (const q of bank.questions) {
      const p = prog[q.id];
      if (!p || !p.known) continue;
      out.push({
        key: `${bankId}${KEY_SEP}${q.id}`,
        bankId,
        bankName,
        qid: q.id,
        no: q.no,
        type: q.type,
        typeLabelText: typeLabel(q.type),
        chapter: q.chapter || '',
        stem: q.stem,
        answerText: q.answer.map((k) => optionsText(q, k)).join(' / '),
        seen: p.seen,
        right: p.right,
        wrong: p.wrong,
        knownAt: p.lastSeenAt,
      });
    }
  }
  out.sort((a, b) => b.knownAt - a.knownAt || a.no - b.no);
  return out;
}

/** 把熟知列表里的题重新放回练题库；不传 qid 表示全部放回。返回放回的数量 */
export function unmarkKnown(items: { bankId: string; qid: string }[]): number {
  let n = 0;
  const byBank: Record<string, { bankId: string; qid: string }[]> = {};
  for (const it of items) {
    if (!byBank[it.bankId]) byBank[it.bankId] = [];
    byBank[it.bankId].push(it);
  }
  for (const bankId of Object.keys(byBank)) {
    const map = getProgress(bankId);
    for (const it of byBank[bankId]) {
      const p = map[it.qid];
      if (!p || !p.known) continue;
      p.known = false;
      map[it.qid] = p;
      n += 1;
    }
    saveProgress(bankId, map);
  }
  return n;
}

/** 取选项文本（用于在列表里显示答案内容而不是字母） */
function optionsText(q: Question, key: string): string {
  for (const o of q.options) {
    if (o.key === key) return o.text;
  }
  return key;
}

/** 从错题本移除（清掉错题计数，保留作答历史） */
export function removeFromWrong(bankId: string, qid: string) {
  const map = getProgress(bankId);
  const p = map[qid];
  if (!p) return;
  p.wrong = 0;
  p.streak = Math.max(p.streak, 1);
  map[qid] = p;
  saveProgress(bankId, map);
}

export function resetProgress(bankId: string) {
  progressCache[bankId] = {};
  wx.setStorageSync(K_PROGRESS(bankId), {});
  wx.setStorageSync(K_ATTEMPTS(bankId), []);
}

/* ------------------------------------------------------------ AI 结果缓存 */

export interface AiCacheEntry {
  text: string;
  at: number;
  model: string;
}

function readAiMap(storageKey: string): Record<string, AiCacheEntry> {
  const raw = wx.getStorageSync(storageKey);
  return raw && typeof raw === 'object' ? (raw as Record<string, AiCacheEntry>) : {};
}

function writeAiMap(storageKey: string, map: Record<string, AiCacheEntry>) {
  try {
    wx.setStorageSync(storageKey, map);
  } catch (e) {
    // 缓存写不下不是致命问题：丢掉最旧的一半再试一次，仍失败就放弃缓存
    const keys = Object.keys(map).sort((a, b) => map[a].at - map[b].at);
    const keep: Record<string, AiCacheEntry> = {};
    for (const k of keys.slice(Math.floor(keys.length / 2))) keep[k] = map[k];
    try {
      wx.setStorageSync(storageKey, keep);
    } catch (e2) {
      /* 放弃缓存 */
    }
  }
}

function readAiEntry(storageKey: string, key: string): AiCacheEntry | null {
  const map = readAiMap(storageKey);
  return map[key] || null;
}

function writeAiEntry(storageKey: string, key: string, text: string, model: string) {
  const map = readAiMap(storageKey);
  map[key] = { text, at: Date.now(), model };
  writeAiMap(storageKey, map);
}

/**
 * 单题 AI 解析以前按题缓存在本地，现在改成「不保存、切题即清」，
 * 这里把老版本留下的缓存删干净，免得白占空间。
 */
export function dropLegacyAiAnalysis() {
  try {
    wx.removeStorageSync(K_AI_ANALYSIS_LEGACY);
  } catch (e) {
    /* 存储不可用就算了，只是清一份再也读不到的缓存 */
  }
}

/** AI 策略建议按「数据快照指纹」缓存，数据没变就不重复调用模型 */
export function getAllAiStrategy(): Record<string, AiCacheEntry> {
  return readAiMap(K_AI_STRATEGY);
}
export function getAiStrategy(key: string): AiCacheEntry | null {
  return readAiEntry(K_AI_STRATEGY, key);
}
export function setAiStrategy(key: string, text: string, model: string) {
  writeAiEntry(K_AI_STRATEGY, key, text, model);
}
export function clearAiStrategy() {
  wx.removeStorageSync(K_AI_STRATEGY);
}

/* ------------------------------------------------------------ 备份/恢复 */

export interface Backup {
  kind: 'hcia-practice-backup';
  version: 1;
  exportedAt: number;
  settings: Settings;
  progress: Record<string, ProgressMap>;
  attempts: Record<string, Attempt[]>;
  importedBanks: Bank[];
  /** 已生成的 AI 解析，随备份带走可以省掉重新生成的等待 */
  aiStrategy?: Record<string, AiCacheEntry>;
}

export function exportBackup(): string {
  const settings = getSettings();
  const progress: Record<string, ProgressMap> = {};
  const attempts: Record<string, Attempt[]> = {};
  const importedBanks: Bank[] = [];

  for (const item of listBanks()) {
    const id = item.meta.id;
    progress[id] = getProgress(id);
    attempts[id] = getAttempts(id);
    if (!item.builtin) {
      const b = getBank(id);
      if (b) importedBanks.push(b);
    }
  }

  const backup: Backup = {
    kind: 'hcia-practice-backup',
    version: 1,
    exportedAt: Date.now(),
    settings,
    progress,
    attempts,
    importedBanks,
    aiStrategy: getAllAiStrategy(),
  };
  return JSON.stringify(backup);
}

export function restoreBackup(text: string): { ok: boolean; message: string } {
  let data: Backup;
  try {
    data = JSON.parse(text) as Backup;
  } catch (e) {
    return { ok: false, message: '内容不是合法 JSON，请确认复制完整' };
  }
  if (!data || data.kind !== 'hcia-practice-backup') {
    return { ok: false, message: '这不是本系统导出的备份内容' };
  }
  if (data.settings) wx.setStorageSync(K_SETTINGS, Object.assign({}, DEFAULT_SETTINGS, data.settings));

  for (const bankId of Object.keys(data.progress || {})) {
    progressCache[bankId] = data.progress[bankId];
    wx.setStorageSync(K_PROGRESS(bankId), data.progress[bankId]);
  }
  for (const bankId of Object.keys(data.attempts || {})) {
    wx.setStorageSync(K_ATTEMPTS(bankId), data.attempts[bankId]);
  }
  // 旧备份里的 aiAnalysis 字段直接忽略：单题解析已不再保存
  if (data.aiStrategy) wx.setStorageSync(K_AI_STRATEGY, data.aiStrategy);

  if (Array.isArray(data.importedBanks)) {    try {
      const fs = wx.getFileSystemManager();
      try {
        fs.mkdirSync(bankDir(), true);
      } catch (e) {
        /* 已存在 */
      }
      const entries = readImportedEntries().slice();
      for (const b of data.importedBanks) {
        const filePath = `${bankDir()}/${b.bank.id}.json`;
        fs.writeFileSync(filePath, JSON.stringify(b), 'utf8');
        const i = entries.findIndex((e) => e.meta.id === b.bank.id);
        const entry: ImportedEntry = { meta: b.bank, path: filePath, importedAt: Date.now() };
        if (i >= 0) entries[i] = entry;
        else entries.push(entry);
        delete bankCache[b.bank.id];
      }
      writeImportedEntries(entries);
    } catch (e) {
      return { ok: false, message: `进度已恢复，但导入题库写入失败：${String(e)}` };
    }
  }

  return { ok: true, message: '恢复完成' };
}
