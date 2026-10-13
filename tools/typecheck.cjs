/*
 * 用微信开发者工具自带的 TypeScript 编译器对小程序源码做真实类型检查。
 * 本机没有装 node_modules，所以借用开发者工具 package.nw 里的 typescript 4.1.2。
 *
 *   node tools/typecheck.cjs
 */
const fs = require('fs');
const path = require('path');

const TS_PATH =
  'D:\\微信web开发者工具\\code\\package.nw\\js\\libs\\vseditor\\extensions\\node_modules\\typescript\\lib\\typescript.js';

const ROOT = path.resolve(__dirname, '..');

function walk(dir, out) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (st.isDirectory()) {
      if (name === 'node_modules') continue;
      walk(full, out);
    } else if (/\.ts$/.test(name) && !/\.d\.ts$/.test(name)) {
      out.push(full);
    }
  }
  return out;
}

function main() {
  if (!fs.existsSync(TS_PATH)) {
    console.error(`找不到 TypeScript 编译器：${TS_PATH}`);
    console.error('请确认微信开发者工具装在 D:\\微信web开发者工具\\，或修改本脚本里的 TS_PATH。');
    process.exit(2);
  }
  const ts = require(TS_PATH);

  const tsconfigPath = path.join(ROOT, 'tsconfig.json');
  const raw = ts.readConfigFile(tsconfigPath, (p) => fs.readFileSync(p, 'utf8'));
  if (raw.error) {
    console.error(ts.flattenDiagnosticMessageText(raw.error.messageText, '\n'));
    process.exit(2);
  }
  const parsed = ts.parseJsonConfigFileContent(raw.config, ts.sys, ROOT);

  const files = walk(path.join(ROOT, 'miniprogram'), []);
  // 手动带上 wx 的全局类型声明（typeRoots 只认包目录，直接指向 ./typings 时未必会加载）
  const decls = fs.existsSync(path.join(ROOT, 'typings'))
    ? fs
        .readdirSync(path.join(ROOT, 'typings'))
        .filter((n) => n.endsWith('.d.ts'))
        .map((n) => path.join(ROOT, 'typings', n))
    : [];

  const program = ts.createProgram(files.concat(decls), parsed.options);
  const diagnostics = ts.getPreEmitDiagnostics(program);

  const errors = diagnostics.filter((d) => d.category === ts.DiagnosticCategory.Error);
  const warnings = diagnostics.filter((d) => d.category !== ts.DiagnosticCategory.Error);

  const format = (d) => {
    const msg = ts.flattenDiagnosticMessageText(d.messageText, '\n');
    if (!d.file) return `  [TS${d.code}] ${msg}`;
    const rel = path.relative(ROOT, d.file.fileName).replace(/\\/g, '/');
    const pos = d.file.getLineAndCharacterOfPosition(d.start);
    return `  ${rel}:${pos.line + 1}:${pos.character + 1}  [TS${d.code}] ${msg}`;
  };

  console.log(`检查 ${files.length} 个源文件（TypeScript ${ts.version}）`);
  if (warnings.length) {
    console.log(`\n提示 ${warnings.length} 条：`);
    for (const d of warnings) console.log(format(d));
  }
  if (errors.length) {
    console.log(`\n❌ 错误 ${errors.length} 条：`);
    for (const d of errors) console.log(format(d));
    process.exit(1);
  }
  console.log('\n✅ 类型检查通过，0 错误');
}

main();
