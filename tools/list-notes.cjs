// 列出所有带 reviewNote 的题目：node tools/list-notes.cjs
const fs = require('fs');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
const DIR = path.join(ROOT, 'miniprogram', 'data', 'banks');
const MARK = 'const bank: Bank = ';

for (const f of fs.readdirSync(DIR).filter((x) => x.endsWith('.ts') && x !== 'registry.ts').sort()) {
  const text = fs.readFileSync(path.join(DIR, f), 'utf8');
  const start = text.indexOf(MARK);
  const end = text.lastIndexOf(';\n\nexport default bank;');
  const data = JSON.parse(text.slice(start + MARK.length, end));
  const hits = data.questions.filter((q) => q.reviewNote);
  if (!hits.length) continue;
  console.log(`\n【${data.bank.name}】${hits.length} 条`);
  for (const q of hits) {
    console.log(`  第${q.no}题 [${q.type}] ${q.stem.slice(0, 46)}${q.stem.length > 46 ? '…' : ''}`);
    console.log(`    → ${q.reviewNote}`);
  }
}
