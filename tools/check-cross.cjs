// 跨题库重复检查：node tools/check-cross.cjs
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const ids = ['hcia-01', 'hcia-02', 'hcia-03', 'hcia-04'];
const banks = [];
for (const id of ids) {
  const f = path.join(ROOT, 'tools', '.work', id, 'parsed.json');
  if (!fs.existsSync(f)) {
    console.log(`(跳过 ${id}：缺少 parsed.json)`);
    continue;
  }
  const b = JSON.parse(fs.readFileSync(f, 'utf8'));
  banks.push({ id, name: b.bank.name, questions: b.questions });
}

const byId = new Map();
for (const b of banks) {
  for (const q of b.questions) {
    if (!byId.has(q.id)) byId.set(q.id, []);
    byId.get(q.id).push({ bank: b.id, bankName: b.name, q });
  }
}

let dupCount = 0;
for (const [id, list] of byId) {
  if (list.length < 2) continue;
  dupCount++;
  console.log(`\n重复 id: ${id}`);
  for (const it of list) {
    console.log(`  ${it.bankName} 第${it.q.no}题 [${it.q.type}] 答案 ${it.q.answer.join(',')}`);
    console.log(`     ${it.q.stem}`);
  }
  const first = list[0].q;
  const sameContent = list.every((it) => {
    const a = it.q.answer
      .map((k) => (it.q.options.find((o) => o.key === k) || {}).text)
      .sort()
      .join('|');
    const b0 = first.answer
      .map((k) => (first.options.find((o) => o.key === k) || {}).text)
      .sort()
      .join('|');
    return a === b0;
  });
  console.log(`  → 正确答案内容是否一致: ${sameContent ? '一致 ✅（不冲突）' : '不一致 ❌（需要人工确认）'}`);
}

const total = banks.reduce((n, b) => n + b.questions.length, 0);
console.log(`\n合计 ${banks.length} 个题库 / ${total} 题，跨库重复 ${dupCount} 组。`);
