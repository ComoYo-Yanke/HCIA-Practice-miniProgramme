// 对比两次解析结果是否一致：node tools/regress.cjs <旧parsed.json> <新parsed.json>
const fs = require('fs');
const [a, b] = process.argv.slice(2);
const A = JSON.parse(fs.readFileSync(a, 'utf8'));
const B = JSON.parse(fs.readFileSync(b, 'utf8'));
const key = (q) => JSON.stringify([q.id, q.no, q.type, q.stem, q.options, q.answer]);

const mapA = new Map(A.questions.map((q) => [q.no, key(q)]));
const mapB = new Map(B.questions.map((q) => [q.no, key(q)]));
let diff = 0;
for (const [no, ka] of mapA) {
  const kb = mapB.get(no);
  if (kb === undefined) {
    console.log(`❌ 第${no}题：新版丢失`);
    diff++;
  } else if (ka !== kb) {
    console.log(`❌ 第${no}题：内容发生变化`);
    console.log(`   旧: ${ka.slice(0, 160)}`);
    console.log(`   新: ${kb.slice(0, 160)}`);
    diff++;
  }
}
for (const no of mapB.keys()) if (!mapA.has(no)) { console.log(`❌ 第${no}题：新版多出`); diff++; }
console.log(`${a.split(/[\\/]/).slice(-2)[0]}: 旧 ${A.questions.length} 题 / 新 ${B.questions.length} 题 → 差异 ${diff} 处 ${diff === 0 ? '✅ 完全一致' : ''}`);
