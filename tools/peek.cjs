// 抽样查看解析结果：node tools/peek.cjs <parsed.json> [题号...]
const fs = require('fs');
const bank = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const nos = process.argv.slice(3).map(Number);
for (const q of bank.questions) {
  if (nos.length && !nos.includes(q.no)) continue;
  console.log(`--- 第${q.no}题 [${q.type}] 答案 ${q.answer.join(',')} | 选项 ${q.options.length} 个`);
  console.log(`题干: ${q.stem}`);
  for (const o of q.options) console.log(`   ${o.key}. ${o.text}`);
}
