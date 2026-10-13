// 内置题库体检：node tools/verify-banks.cjs
// 校验 miniprogram/data/banks/*.ts 的结构、解析覆盖率与答案键合法性。
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const DIR = path.join(ROOT, 'miniprogram', 'data', 'banks');
const CHAPTERS = [
  'AI 概览与发展', '机器学习基础', '深度学习与神经网络', '计算机视觉',
  '自然语言处理与大模型', 'AI 开发框架', 'AI 芯片与算力', '昇腾 AI 软硬件栈',
  '数据工程与数据处理', '算法与数据结构', 'AI 应用与行业场景',
];

const MARK = 'const bank: Bank = ';
let problems = 0;
const flag = (m) => { console.log(`   ❌ ${m}`); problems++; };

const files = fs.readdirSync(DIR).filter((f) => f.endsWith('.ts') && f !== 'registry.ts').sort();
let grandTotal = 0;

for (const f of files) {
  const text = fs.readFileSync(path.join(DIR, f), 'utf8');
  const name = f.replace(/\.ts$/, '');

  // 行分隔符 U+2028/U+2029 在 TS 源文件里可能是语法隐患
  if (/[\u2028\u2029]/.test(text)) flag(`${f}: 含 U+2028/U+2029 行分隔符`);

  const start = text.indexOf(MARK);
  const end = text.lastIndexOf(';\n\nexport default bank;');
  if (start < 0 || end < 0) { flag(`${f}: 无法定位 JSON 主体`); continue; }

  let data;
  try {
    data = JSON.parse(text.slice(start + MARK.length, end));
  } catch (e) {
    flag(`${f}: JSON 解析失败 ${e.message}`);
    continue;
  }

  const qs = data.questions || [];
  const bank = data.bank || {};
  console.log(`\n${bank.name || name}  (${name})   ${qs.length} 题`);

  if (bank.questionCount !== qs.length) flag(`questionCount=${bank.questionCount} 与实际 ${qs.length} 不符`);
  if (bank.analysisCoverage && bank.analysisCoverage !== `${qs.length}/${qs.length}`) flag(`解析覆盖 ${bank.analysisCoverage}`);

  const ids = new Set();
  const byType = {};
  const chapters = {};
  let noAnalysis = 0, noTags = 0, badChapter = 0, badDiff = 0, badAnswer = 0, unreviewed = 0;

  for (const q of qs) {
    if (ids.has(q.id)) flag(`${name} 第${q.no}题 id 重复`);
    ids.add(q.id);
    byType[q.type] = (byType[q.type] || 0) + 1;

    if (!q.analysis || q.analysis.trim().length < 20) { noAnalysis++; }
    if (!Array.isArray(q.tags) || q.tags.length < 1 || q.tags.length > 5) noTags++;
    if (!CHAPTERS.includes(q.chapter)) { badChapter++; if (badChapter <= 2) console.log(`     章节异常: 第${q.no}题 "${q.chapter}"`); }
    if (!Number.isInteger(q.difficulty) || q.difficulty < 1 || q.difficulty > 5) badDiff++;
    if (q.reviewNote) unreviewed++;

    const keys = q.options.map((o) => o.key);
    for (const a of q.answer) if (!keys.includes(a)) { badAnswer++; console.log(`     答案键越界: 第${q.no}题 答案 ${a} 不在 [${keys.join(',')}]`); }
    if (q.type !== 'judge') {
      const expect = 'ABCDEF'.slice(0, keys.length);
      if (keys.join('') !== expect) flag(`${name} 第${q.no}题 选项字母不连续 [${keys.join(',')}]`);
    }
    if (q.type === 'single' && q.answer.length !== 1) badAnswer++;
    if (q.type === 'multiple' && q.answer.length < 2) badAnswer++;
    if (q.options.some((o) => !o.text || !o.text.trim())) console.log(`     空选项文本: 第${q.no}题`);
    chapters[q.chapter] = (chapters[q.chapter] || 0) + 1;
  }

  console.log(`   题型 ${JSON.stringify(byType)}`);
  console.log(`   解析缺失 ${noAnalysis} / 标签异常 ${noTags} / 章节越界 ${badChapter} / 难度越界 ${badDiff} / 答案键异常 ${badAnswer} / 带 reviewNote ${unreviewed}`);
  if (noAnalysis || noTags || badChapter || badDiff || badAnswer) { problems++; }
  grandTotal += qs.length;
}

console.log(`\n合计 ${files.length} 个内置题库 / ${grandTotal} 题 → ${problems === 0 ? '✅ 全部通过' : `❌ ${problems} 项问题`}`);
process.exitCode = problems === 0 ? 0 : 1;
