#!/usr/bin/env node
/**
 * 题库工具链 —— 一个入口搞定 txt -> JSON -> 内置进小程序。
 *
 * 在项目根目录执行：
 *   node tools/bank.mjs parse   --src <txt路径> --id <题库id> [--name 名称] [--subject 科目]
 *   node tools/bank.mjs split   --id <题库id> [--size 10]
 *   node tools/bank.mjs merge   --id <题库id>
 *   node tools/bank.mjs install --id <题库id>
 *   node tools/bank.mjs adopt   --id <题库id> --from <已有的bank.full.json>
 *
 * 典型新增题库流程（假设新 txt 为 HCIA二号题库1-50.txt）：
 *   1) node tools/bank.mjs parse   --src "HCIA二号题库1-50.txt" --id hcia-02 --name "HCIA 二号题库" --subject HCIA-AI
 *   2) node tools/bank.mjs split   --id hcia-02
 *   3) 让 AI 读取 tools/.work/hcia-02/slices/*.json，把解析写到 tools/.work/hcia-02/analysis/*.json
 *   4) node tools/bank.mjs merge   --id hcia-02
 *   5) node tools/bank.mjs install --id hcia-02
 *
 * 中间产物都在 tools/.work/<id>/ 下，不污染小程序包。
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const WORK = path.join(ROOT, 'tools', '.work');
const BANKS_DIR = path.join(ROOT, 'miniprogram', 'data', 'banks');

const CHAPTERS = [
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

/* ================================================================ CLI === */

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 && process.argv[i + 1] ? process.argv[i + 1] : fallback;
}

function workDir(id) {
  return path.join(WORK, id);
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
}

/* ========================================================= txt 解析器 === */

// 题干行：兼容 Markdown 标题前缀（如 "### 101.【单选】"）与加粗包裹
const RE_QHEAD = /^\s*(?:#{1,6}\s*)?(?:\*\*)?(\d+)\s*[.、．]\s*【\s*(单选|多选|判断)\s*】\s*(.*)$/;
// 无题型标记的题干行，如 "### 221"（三号题库 221-230 段），题型后续按答案推断
const RE_QHEAD_PLAIN = /^\s*#{1,6}\s+(\d+)\s*$/;
// 答案行：兼容 "答案：A" / "参考答案：A" / "**答案**：A"
const RE_ANS = /^\s*(?:\*\*)?\s*(?:参考答案|答案)\s*(?:\*\*)?\s*[：:]\s*(.+?)\s*$/;
const RE_NOISE = /^\s*(?:\*\*)?\s*(?:💡\s*)?(?:解答|解析)\s*(?:\*\*)?\s*$/;
// 选项行：兼容 "A xxx" / "A. xxx" / "- A xxx"（三号题库用列表项写法）
const RE_OPT = /^\s*(?:[-*•]\s*)?([A-F])(?:[.、．:：]|\s)\s*(.*)$/;
// 题干前缀："**题目**：" / "题目："
const RE_STEM_PREFIX = /^\s*(?:\*\*)?\s*(?:题目|题干)\s*(?:\*\*)?\s*[：:]\s*/;
const TYPE_MAP = { 单选: 'single', 多选: 'multiple', 判断: 'judge' };
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
const TRUE_WORDS = ['对', '正确', '是', 'T', '√', 'TRUE', 'Y', 'YES'];
const FALSE_WORDS = ['错', '错误', '否', 'F', '×', 'X', 'FALSE', 'N', 'NO'];
const JUDGE_OPTIONS = [
  { key: 'T', text: '正确' },
  { key: 'F', text: '错误' },
];

function splitInline(text, startLetter) {
  const s = LETTERS.indexOf(startLetter);
  const marks = [];
  let from = 0;
  for (let k = s + 1; k < LETTERS.length; k++) {
    const L = LETTERS[k];
    const re = new RegExp(`(?:^|\\s)${L}\\s`, 'g');
    re.lastIndex = from;
    const m = re.exec(text);
    if (!m) break;
    // 源文件混用半角/全角空格，必须按首个非空白字符定位字母
    marks.push({ letter: L, at: m.index + m[0].search(/\S/) });
    from = marks[marks.length - 1].at + 1;
  }
  if (!marks.length) return [{ letter: startLetter, text: text.trim() }];
  const out = [{ letter: startLetter, text: text.slice(0, marks[0].at).trim() }];
  for (let k = 0; k < marks.length; k++) {
    const end = k + 1 < marks.length ? marks[k + 1].at : text.length;
    out.push({ letter: marks[k].letter, text: text.slice(marks[k].at + 1, end).trim() });
  }
  return out;
}

function typeLabelCn(t) {
  return t === 'judge' ? '判断' : t === 'multiple' ? '多选' : '单选';
}

/** 源文件没写题型时，按答案内容推断（对/错 -> 判断；多字母 -> 多选；否则单选） */
function inferType(answerRaw) {
  const c = String(answerRaw || '').replace(/[。．.]\s*$/, '').trim();
  const up = c.toUpperCase();
  if (TRUE_WORDS.includes(up) || TRUE_WORDS.includes(c)) return 'judge';
  if (FALSE_WORDS.includes(up) || FALSE_WORDS.includes(c)) return 'judge';
  return normalizeAnswer(c, 'single').length >= 2 ? 'multiple' : 'single';
}

/**
 * 找出选项块：取「以 A 开头、字母严格递增连续」的最长连续行段，
 * 再展开行内联选项。这样即使题干首行误带 "A " 前缀（如三号题库第 276 题），
 * 也不会被当成选项起点。
 */
function findOptionBlock(lines) {
  let best = null;
  for (let i = 0; i < lines.length; i++) {
    const head = RE_OPT.exec(lines[i]);
    if (!head || head[1] !== 'A') continue;
    const raw = [];
    for (let k = i; k < lines.length; k++) {
      const mm = RE_OPT.exec(lines[k]);
      if (!mm || mm[1] !== LETTERS[raw.length]) break;
      raw.push(mm[2]);
    }
    const options = raw
      .flatMap((text, idx) => splitInline(text, LETTERS[idx]))
      .filter((o) => o.text !== '')
      .map((o) => ({ key: o.letter, text: o.text }));
    if (options.length < 2) continue;
    if (!best || options.length > best.options.length) best = { start: i, end: i + raw.length, options };
  }
  return best || { start: -1, end: -1, options: [] };
}

function normalizeAnswer(raw, type) {
  const cleaned = raw.replace(/[。．.]\s*$/, '').trim();
  if (type === 'judge') {
    const up = cleaned.toUpperCase();
    if (TRUE_WORDS.includes(up) || TRUE_WORDS.includes(cleaned)) return ['T'];
    if (FALSE_WORDS.includes(up) || FALSE_WORDS.includes(cleaned)) return ['F'];
    return [];
  }
  const keys = cleaned
    .split(/[,，、;；\s/|]+/)
    .map((x) => x.replace(/[^A-Fa-f]/g, '').toUpperCase())
    .filter((x) => x.length === 1 && LETTERS.includes(x));
  if (!keys.length && /^[A-Fa-f]{2,}$/.test(cleaned)) return cleaned.toUpperCase().split('');
  return [...new Set(keys)].sort();
}

function canonical(s) {
  return s
    .replace(/\s+/g, ' ')
    .replace(/[，。、；：？！“”‘’（）【】《》,.;:?!"'()\[\]<>]/g, '')
    .trim()
    .toLowerCase();
}

function stableId(type, stem) {
  return `q${crypto.createHash('sha1').update(`${type}|${canonical(stem)}`).digest('hex').slice(0, 10)}`;
}

function tidy(s) {
  return s
    .split('\n')
    .map((l) => l.replace(/[ \t\u3000]+/g, ' ').trim())
    .filter((l, i, arr) => !(l === '' && arr[i - 1] === ''))
    .join('\n')
    .trim();
}

function parseTxt(src) {
  const lines = fs.readFileSync(src, 'utf8').replace(/\r\n?/g, '\n').split('\n');
  const blocks = [];
  const warnings = [];
  let cur = null;
  for (let i = 0; i < lines.length; i++) {
    const m = RE_QHEAD.exec(lines[i]);
    const mp = m ? null : RE_QHEAD_PLAIN.exec(lines[i]);
    if (m || mp) {
      if (cur) blocks.push(cur);
      cur = m
        ? { no: Number(m[1]), typeCn: m[2], head: m[3], lines: [], lineNo: i + 1 }
        : { no: Number(mp[1]), typeCn: null, head: '', lines: [], lineNo: i + 1 };
    } else if (cur) {
      cur.lines.push(lines[i]);
    } else if (lines[i].trim() !== '') {
      warnings.push({ no: 0, level: 'warn', msg: `第 ${i + 1} 行在首个题号之前，已忽略: ${lines[i].slice(0, 50)}` });
    }
  }
  if (cur) blocks.push(cur);

  const questions = [];
  const seen = new Map();

  for (const b of blocks) {
    const answerIdx = b.lines.findIndex((l) => RE_ANS.test(l));
    let answerRaw = '';
    let bodyLines = b.lines;
    if (answerIdx >= 0) {
      answerRaw = RE_ANS.exec(b.lines[answerIdx])[1];
      bodyLines = b.lines.filter((_, i) => i !== answerIdx);
    } else {
      warnings.push({ no: b.no, level: 'error', lineNo: b.lineNo, msg: '缺少「答案：」行' });
    }
    // 题型：优先源文件标记；无标记则按答案推断（三号题库 221-230 段）
    const type = b.typeCn ? TYPE_MAP[b.typeCn] : inferType(answerRaw);
    if (!b.typeCn) {
      warnings.push({ no: b.no, level: 'info', lineNo: b.lineNo, msg: `源文件无题型标记，按答案「${answerRaw}」推断为 ${typeLabelCn(type)}` });
    }
    const noise = bodyLines.filter((l) => RE_NOISE.test(l));
    if (noise.length) warnings.push({ no: b.no, level: 'info', lineNo: b.lineNo, msg: `剔除噪声行: ${noise.map((d) => d.trim()).join('/')}` });
    bodyLines = bodyLines.filter((l) => !RE_NOISE.test(l));

    let stemParts = [];
    let options = [];

    if (type === 'judge') {
      stemParts = [b.head, ...bodyLines];
      options = JUDGE_OPTIONS.map((o) => ({ ...o }));
    } else {
      const block = findOptionBlock(bodyLines);
      if (block.start < 0) {
        warnings.push({ no: b.no, level: 'error', lineNo: b.lineNo, msg: '未找到 A 选项起始行' });
        stemParts = [b.head, ...bodyLines];
      } else {
        stemParts = [b.head, ...bodyLines.slice(0, block.start)];
        options = block.options;
        for (let k = block.end; k < bodyLines.length; k++) {
          if (bodyLines[k].trim() !== '') {
            warnings.push({ no: b.no, level: 'warn', lineNo: b.lineNo, msg: `选项区之后仍有内容，已并入题干: ${bodyLines[k].slice(0, 40)}` });
            stemParts.push(bodyLines[k]);
          }
        }
      }
    }

    let stem = tidy(stemParts.join('\n'));
    // 去掉源文件里的「**题目**：」前缀
    const stripped = stem.replace(RE_STEM_PREFIX, '').trim();
    if (stripped !== stem) stem = stripped;
    // 题干首行误带选项标记（三号题库第 276 题为 "A 企业..."）
    const glitch = /^([A-F])\s+([\s\S]+)$/.exec(stem);
    if (glitch && type !== 'judge' && options.length && glitch[1] === options[0].key) {
      warnings.push({ no: b.no, level: 'warn', lineNo: b.lineNo, msg: `题干疑似混入选项标记「${glitch[1]} 」，已去除` });
      stem = glitch[2].trim();
    }
    const optKeys = options.map((o) => o.key);
    const expected = LETTERS.slice(0, optKeys.length);
    if (type !== 'judge' && optKeys.join('') !== expected.join('')) {
      warnings.push({ no: b.no, level: 'warn', lineNo: b.lineNo, msg: `选项字母不连续: [${optKeys.join(',')}] 期望 [${expected.join(',')}]` });
    }
    if (type !== 'judge' && options.length < 2) {
      warnings.push({ no: b.no, level: 'error', lineNo: b.lineNo, msg: `选项数不足: ${options.length}` });
    }

    const answer = normalizeAnswer(answerRaw, type);
    if (!answer.length) warnings.push({ no: b.no, level: 'error', lineNo: b.lineNo, msg: `答案无法解析: "${answerRaw}"` });
    if (type === 'single' && answer.length !== 1) warnings.push({ no: b.no, level: 'warn', lineNo: b.lineNo, msg: `单选却给出 ${answer.length} 个答案` });
    if (type === 'multiple' && answer.length < 2) warnings.push({ no: b.no, level: 'warn', lineNo: b.lineNo, msg: `多选却只有 ${answer.length} 个答案` });
    for (const a of answer) {
      if (!optKeys.includes(a)) warnings.push({ no: b.no, level: 'error', lineNo: b.lineNo, msg: `答案键 "${a}" 不在选项中 [${optKeys.join(',')}]` });
    }
    if (!stem) warnings.push({ no: b.no, level: 'error', lineNo: b.lineNo, msg: '题干为空' });

    const id = stableId(type, stem);
    if (seen.has(id)) {
      warnings.push({ no: b.no, level: 'warn', lineNo: b.lineNo, msg: `与第 ${seen.get(id)} 题题干归一化后相同，已去重` });
      continue;
    }
    seen.set(id, b.no);

    questions.push({
      id,
      no: b.no,
      type,
      stem,
      options,
      answer,
      analysis: '',
      tags: [],
      chapter: '',
      difficulty: null,
      source: path.basename(src).replace(/\.txt$/i, ''),
      _debug: { typeCn: b.typeCn, answerRaw, lineNo: b.lineNo },
    });
  }

  // 源文件题号可能乱序，按题号排序，保证练习顺序与题号一致
  questions.sort((a, b) => a.no - b.no);

  return { questions, warnings, totalLines: lines.length, blocks: blocks.length };
}

/* ============================================================ 子命令 === */

function cmdParse() {
  const src = arg('src');
  const id = arg('id');
  if (!src || !id) throw new Error('用法: bank.mjs parse --src <txt> --id <题库id> [--name 名称] [--subject 科目]');
  const abs = path.isAbsolute(src) ? src : path.join(ROOT, src);
  if (!fs.existsSync(abs)) throw new Error(`源文件不存在: ${abs}`);

  const { questions, warnings, totalLines, blocks } = parseTxt(abs);
  const meta = {
    id,
    name: arg('name', id),
    subject: arg('subject', '未分类'),
    version: arg('version', '1.0.0'),
    description: arg('desc', `由「${path.basename(abs)}」转换而来`),
    sourceFile: path.basename(abs),
    questionCount: questions.length,
    convertedAt: new Date().toISOString(),
  };

  const dir = workDir(id);
  writeJson(path.join(dir, 'parsed.json'), { schemaVersion: '1.0', bank: meta, questions });

  const byType = questions.reduce((a, q) => ((a[q.type] = (a[q.type] || 0) + 1), a), {});
  const errs = warnings.filter((w) => w.level === 'error');
  const warns = warnings.filter((w) => w.level === 'warn');

  fs.writeFileSync(
    path.join(dir, 'parse-report.md'),
    `# ${meta.name} 转换报告

- 源文件: \`${path.basename(abs)}\`（${totalLines} 行）
- 识别题目块: ${blocks}
- 成功入库: ${questions.length}
- 题型: ${JSON.stringify(byType)}

## 告警

| 级别 | 数量 |
|---|---|
| ❌ 错误 | ${errs.length} |
| ⚠️ 警告 | ${warns.length} |

${warnings.length === 0 ? '> ✅ 无任何告警。\n' : warnings.map((w) => `- ${w.level === 'error' ? '❌' : w.level === 'warn' ? '⚠️' : 'ℹ️'} 第 ${w.no} 题（源文件第 ${w.lineNo} 行）: ${w.msg}`).join('\n')}
`,
    'utf8',
  );

  console.log(`✅ 解析完成: ${path.join(dir, 'parsed.json')}`);
  console.log(`   ${blocks} 个题目块 -> 入库 ${questions.length} 题  题型 ${JSON.stringify(byType)}`);
  console.log(`   告警: 错误 ${errs.length} / 警告 ${warns.length}  ->  ${path.join(dir, 'parse-report.md')}`);
  if (errs.length) console.log(`   ⚠️ 存在错误，请先看报告再继续`);
}

function cmdSplit() {
  const id = arg('id');
  const size = Number(arg('size', '10'));
  const dir = workDir(id);
  const bank = readJson(path.join(dir, 'parsed.json'));
  const out = path.join(dir, 'slices');
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out, { recursive: true });

  const batches = [];
  for (let i = 0; i < bank.questions.length; i += size) {
    const chunk = bank.questions.slice(i, i + size).map((q) => ({
      id: q.id,
      no: q.no,
      type: q.type,
      stem: q.stem,
      options: q.options,
      answer: q.answer,
    }));
    const n = String(batches.length + 1).padStart(2, '0');
    writeJson(path.join(out, `batch-${n}.json`), chunk);
    batches.push({ n, file: path.join(out, `batch-${n}.json`), out: path.join(dir, 'analysis', `analysis-${n}.json`), count: chunk.length, from: chunk[0].no, to: chunk[chunk.length - 1].no });
  }

  writeJson(path.join(out, 'index.json'), { bankId: id, total: bank.questions.length, batchSize: size, batches, chapters: CHAPTERS }, 'utf8');
  console.log(`✅ 切成 ${batches.length} 批 -> ${out}`);
  for (const b of batches) console.log(`   batch-${b.n}.json  第 ${b.from}-${b.to} 题`);
  console.log(`   下一步: 让 AI 读 slices，把解析写到 ${path.join(dir, 'analysis')}`);
}

function cmdMerge() {
  const id = arg('id');
  const dir = workDir(id);
  const bank = readJson(path.join(dir, 'parsed.json'));
  const analysisDir = path.join(dir, 'analysis');
  const byId = new Map(bank.questions.map((q) => [q.id, q]));
  const problems = [];
  const seen = new Set();

  const files = fs.existsSync(analysisDir) ? fs.readdirSync(analysisDir).filter((f) => f.endsWith('.json')).sort() : [];
  for (const f of files) {
    let arr;
    try {
      arr = readJson(path.join(analysisDir, f));
    } catch (e) {
      problems.push({ level: 'error', where: f, msg: `JSON 解析失败: ${e.message}` });
      continue;
    }
    if (!Array.isArray(arr)) {
      problems.push({ level: 'error', where: f, msg: '顶层不是数组' });
      continue;
    }
    for (const item of arr) {
      const q = byId.get(item && item.id);
      if (!q) {
        problems.push({ level: 'error', where: f, msg: `未知 id: ${item && item.id}` });
        continue;
      }
      if (seen.has(item.id)) {
        problems.push({ level: 'error', where: f, msg: `重复 id: ${item.id}` });
        continue;
      }
      seen.add(item.id);

      const analysis = String(item.analysis == null ? '' : item.analysis).trim();
      if (analysis.length < 20) problems.push({ level: 'error', where: f, msg: `${item.id} 解析过短/为空` });
      if (/^(暂无|无解析|待补充|待生成|略$|略。|N\/A)/i.test(analysis)) problems.push({ level: 'warn', where: f, msg: `${item.id} 解析疑似占位` });

      const tags = Array.isArray(item.tags) ? item.tags.filter((t) => typeof t === 'string' && t.trim()) : [];
      if (!tags.length) problems.push({ level: 'warn', where: f, msg: `${item.id} 缺少标签` });
      if (tags.length > 5) problems.push({ level: 'warn', where: f, msg: `${item.id} 标签过多(${tags.length})` });

      const chapter = String(item.chapter == null ? '' : item.chapter).trim();
      if (!CHAPTERS.includes(chapter)) problems.push({ level: 'warn', where: f, msg: `${item.id} 章节不在词表内: "${chapter}"` });

      const difficulty = Number(item.difficulty);
      if (!Number.isInteger(difficulty) || difficulty < 1 || difficulty > 5) {
        problems.push({ level: 'warn', where: f, msg: `${item.id} 难度非法: ${item.difficulty}` });
      }

      q.analysis = analysis;
      q.tags = tags;
      q.chapter = chapter;
      q.difficulty = Number.isInteger(difficulty) ? difficulty : null;
      if (item.reviewNote && String(item.reviewNote).trim()) q.reviewNote = String(item.reviewNote).trim();
    }
  }

  const missing = bank.questions.filter((q) => !seen.has(q.id)).map((q) => q.no);
  const covered = bank.questions.length - missing.length;
  bank.bank.analysisGeneratedAt = new Date().toISOString();
  bank.bank.analysisCoverage = `${covered}/${bank.questions.length}`;
  writeJson(path.join(dir, 'full.json'), bank);

  const errs = problems.filter((p) => p.level === 'error');
  const warns = problems.filter((p) => p.level === 'warn');
  const chapterHist = {};
  for (const q of bank.questions) if (q.analysis) chapterHist[q.chapter] = (chapterHist[q.chapter] || 0) + 1;

  fs.writeFileSync(
    path.join(dir, 'analysis-report.md'),
    `# ${bank.bank.name} 解析合并报告

- 批次文件: ${files.length}
- 题目总数: ${bank.questions.length}
- 解析覆盖: **${covered}** / ${bank.questions.length}
- 未覆盖题号: ${missing.length ? missing.join(', ') : '无 ✅'}

## 校验

| 级别 | 数量 |
|---|---|
| ❌ 错误 | ${errs.length} |
| ⚠️ 警告 | ${warns.length} |

${problems.length === 0 ? '> ✅ 无任何问题。\n' : problems.map((p) => `- ${p.level === 'error' ? '❌' : '⚠️'} [${p.where}] ${p.msg}`).join('\n')}

## 章节分布

| 章节 | 题目数 |
|---|---|
${CHAPTERS.map((c) => `| ${c} | ${chapterHist[c] || 0} |`).join('\n')}
`,
    'utf8',
  );

  console.log(`✅ 合并完成: ${path.join(dir, 'full.json')}`);
  console.log(`   解析覆盖 ${covered}/${bank.questions.length}${missing.length ? `  缺失题号: ${missing.join(',')}` : ''}`);
  console.log(`   错误 ${errs.length} / 警告 ${warns.length}`);
  if (errs.length) process.exitCode = 1;
}

function cmdAdopt() {
  const id = arg('id');
  const from = arg('from');
  if (!id || !from) throw new Error('用法: bank.mjs adopt --id <id> --from <bank.full.json>');
  const dir = workDir(id);
  const full = readJson(from);
  full.bank.id = id;
  const parsed = JSON.parse(JSON.stringify(full));
  for (const q of parsed.questions) {
    delete q.analysis;
    delete q.tags;
    delete q.chapter;
    delete q.difficulty;
    delete q.reviewNote;
  }
  delete parsed.bank.analysisGeneratedAt;
  delete parsed.bank.analysisCoverage;
  writeJson(path.join(dir, 'parsed.json'), parsed);
  writeJson(path.join(dir, 'full.json'), full);
  console.log(`✅ 已采用 ${from} -> ${dir}`);
  console.log(`   ${full.questions.length} 题，解析覆盖 ${full.bank.analysisCoverage || '未知'}`);
}

function sanitizeIdent(id) {
  const s = id.replace(/[^A-Za-z0-9]/g, '');
  return /^[0-9]/.test(s) ? `bank${s}` : s;
}

function cmdInstall() {
  const id = arg('id');
  const dir = workDir(id);
  const full = readJson(path.join(dir, 'full.json'));
  fs.mkdirSync(BANKS_DIR, { recursive: true });

  // 剔除转换溯源字段
  for (const q of full.questions) delete q._debug;

  const meta = { id: full.bank.id, name: full.bank.name };
  const src = `// BANK-META ${JSON.stringify(meta)}
// 由 tools/bank.mjs install 生成，请勿手改。
import type { Bank } from '../../core/schema';

const bank: Bank = ${JSON.stringify(full, null, 2)};

export default bank;
`;
  fs.writeFileSync(path.join(BANKS_DIR, `${id}.ts`), src, 'utf8');

  // 重建注册表
  const entries = fs
    .readdirSync(BANKS_DIR)
    .filter((f) => f.endsWith('.ts') && f !== 'registry.ts')
    .map((f) => {
      const head = fs.readFileSync(path.join(BANKS_DIR, f), 'utf8').split('\n')[0];
      const m = /BANK-META (\{.*\})/.exec(head);
      const metaObj = m ? JSON.parse(m[1]) : { id: f.replace(/\.ts$/, ''), name: f.replace(/\.ts$/, '') };
      return { file: f.replace(/\.ts$/, ''), ident: sanitizeIdent(metaObj.id), key: metaObj.id, name: metaObj.name };
    })
    .sort((a, b) => a.key.localeCompare(b.key));

  const registry = `/* 内置题库注册表。由 tools/bank.mjs install 自动生成，请勿手改。 */
import type { Bank } from '../../core/schema';
${entries.map((e) => `import ${e.ident} from './${e.file}';`).join('\n')}

export const BUILTIN_BANKS: Bank[] = [${entries.map((e) => e.ident).join(', ')}];
`;
  fs.writeFileSync(path.join(BANKS_DIR, 'registry.ts'), registry, 'utf8');

  const kb = Math.round(fs.statSync(path.join(BANKS_DIR, `${id}.ts`)).size / 1024);
  console.log(`✅ 已内置: miniprogram/data/banks/${id}.ts  (${full.questions.length} 题, ${kb} KB)`);
  console.log(`✅ 注册表已重建，当前内置 ${entries.length} 个题库: ${entries.map((e) => `${e.key}(${e.name})`).join(', ')}`);
}

/* ================================================================ 入口 === */

const cmd = process.argv[2];
const table = { parse: cmdParse, split: cmdSplit, merge: cmdMerge, install: cmdInstall, adopt: cmdAdopt };

if (!table[cmd]) {
  console.log(`题库工具链

  node tools/bank.mjs parse   --src <txt> --id <题库id> [--name 名称] [--subject 科目]
  node tools/bank.mjs split   --id <题库id> [--size 10]
  node tools/bank.mjs merge   --id <题库id>
  node tools/bank.mjs install --id <题库id>
  node tools/bank.mjs adopt   --id <题库id> --from <bank.full.json>
`);
  process.exit(1);
}

try {
  table[cmd]();
} catch (e) {
  console.error(`❌ ${e.message}`);
  process.exit(1);
}
