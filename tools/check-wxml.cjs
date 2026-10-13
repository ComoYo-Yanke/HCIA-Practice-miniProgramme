#!/usr/bin/env node
/*
 * check-wxml.cjs —— 静态检查小程序页面接线是否完整
 *
 * 小程序的绑定错误在编译期不报错：bindtap 写错一个字母，点了没反应，
 * 控制台也不会提示。这个脚本把这些「静默失败」提前抓出来。
 *
 * 检查项：
 *   1. app.json 里每个页面的 .ts/.wxml/.scss/.json 四个文件都在
 *   2. wxml 里所有 bind / catch 处理函数都在对应 .ts 里有定义
 *   3. wxml 里用到的顶层 data 变量都在 .ts 的 data 里出现过
 *   4. 页面里没有残留的旧接口调用（activeBankId 单数、getActiveBank 等）
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const MP = path.join(ROOT, 'miniprogram');

let errors = 0;
let warnings = 0;

function err(msg) {
  errors++;
  console.log(`  ❌ ${msg}`);
}

function warn(msg) {
  warnings++;
  console.log(`  ⚠️  ${msg}`);
}

/* ------------------------------------------------------------ 1. 页面文件 */

const appJson = JSON.parse(fs.readFileSync(path.join(MP, 'app.json'), 'utf8'));
const pages = appJson.pages || [];
const tabPaths = ((appJson.tabBar || {}).list || []).map((t) => t.pagePath);

console.log(`检查 ${pages.length} 个页面\n`);

for (const p of pages) {
  const base = path.join(MP, p);
  const missing = [];
  for (const ext of ['.ts', '.wxml', '.scss', '.json']) {
    if (!fs.existsSync(base + ext)) missing.push(ext);
  }
  if (missing.length) err(`${p} 缺少文件：${missing.join(', ')}`);
}

/* ------------------------------------------------- 2/3. 绑定与 data 变量 */

for (const p of pages) {
  const wxmlPath = path.join(MP, `${p}.wxml`);
  const tsPath = path.join(MP, `${p}.ts`);
  if (!fs.existsSync(wxmlPath) || !fs.existsSync(tsPath)) continue;

  const wxml = fs.readFileSync(wxmlPath, 'utf8');
  const ts = fs.readFileSync(tsPath, 'utf8');
  const short = p.replace('pages/', '');

  /* 2. 事件处理函数 */
  const handlers = new Set();
  const reBind = /\b(?:bind|catch|capture-bind|capture-catch)[:]?([a-zA-Z]+)\s*=\s*"([^"{}]+)"/g;
  let m;
  while ((m = reBind.exec(wxml))) handlers.add(m[2].trim());

  const missingHandlers = [];
  for (const h of handlers) {
    /* 方法在 Page({...}) 里以 `name(` 或 `name:` 形式出现 */
    const reFn = new RegExp(`(^|[\\s,{])${h}\\s*[(:]`, 'm');
    if (!reFn.test(ts)) missingHandlers.push(h);
  }
  if (missingHandlers.length) {
    err(`${short}.wxml 绑定了不存在的方法：${missingHandlers.join(', ')}`);
  }

  /* 3. data 顶层变量 */
  const dataStart = ts.indexOf('data:');
  let dataBlock = '';
  if (dataStart >= 0) {
    /* 从 data: { 开始做括号配平，取出完整的 data 对象字面量 */
    let i = ts.indexOf('{', dataStart);
    if (i >= 0) {
      let depth = 0;
      let j = i;
      for (; j < ts.length; j++) {
        if (ts[j] === '{') depth++;
        else if (ts[j] === '}') {
          depth--;
          if (depth === 0) break;
        }
      }
      dataBlock = ts.slice(i, j + 1);
    }
  }

  const dataKeys = new Set();
  /* 只取对象字面量第一层：行首（允许缩进）的 `key:` */
  for (const line of dataBlock.split('\n')) {
    const km = /^\s*(?:['"]?)([A-Za-z_$][\w$]*)(?:['"]?)\s*:/.exec(line);
    if (km) dataKeys.add(km[1]);
    /* 也收集 `key = ` 这种 setData 用到的名字 */
  }
  /* CSS 类名、wx:for 的 item/index 等不算 */
  const reMustache = /\{\{([^}]+)\}\}/g;
  const usedVars = new Set();
  while ((m = reMustache.exec(wxml))) {
    const expr = m[1];
    /* 去掉字符串字面量 */
    const cleaned = expr.replace(/'[^']*'/g, '').replace(/"[^"]*"/g, '');
    /* 只认不是属性访问的标识符：item.open 里的 open 不算 data 变量 */
    const reIdent = /(^|[^.\w$])([A-Za-z_$][\w$]*)/g;
    let idm;
    while ((idm = reIdent.exec(cleaned))) {
      usedVars.add(idm[2]);
    }
  }

  /* wx:for-item / wx:for-index 引入的局部变量，以及模板里常用的内置名 */
  const locals = new Set(['item', 'index', 'true', 'false', 'null', 'undefined']);
  for (const lm of wxml.matchAll(/wx:for-(?:item|index)\s*=\s*"([^"]+)"/g)) locals.add(lm[1]);
  for (const lm of wxml.matchAll(/wx:for-item\s*=\s*"([^"]+)"/g)) locals.add(lm[1]);

  const builtins = new Set([
    'true', 'false', 'null', 'undefined', 'length', 'indexOf', 'slice', 'toFixed',
  ]);

  const unknown = [];
  for (const v of usedVars) {
    if (locals.has(v) || builtins.has(v)) continue;
    if (dataKeys.has(v)) continue;
    /* setData 里动态赋值过的也算 */
    if (new RegExp(`['"\`]${v}['"\`]\\s*:`).test(ts)) continue;
    unknown.push(v);
  }
  if (unknown.length) {
    warn(`${short}.wxml 引用了 data 里没声明的变量：${[...new Set(unknown)].join(', ')}`);
  }
}

/* ------------------------------------------------------- 4. 旧接口残留 */

const LEGACY = [
  { re: /\bactiveBankId\b/g, why: 'activeBankId 是单数字段，已改为 activeBankIds 数组' },
  { re: /\bgetActiveBank\s*\(/g, why: 'getActiveBank 已废弃，请用 getActiveBanks / getMergedView' },
  { re: /\bsetActiveBank\s*\(/g, why: 'setActiveBank 已废弃，请用 setBankEnabled' },
];

function walk(dir, out) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (st.isDirectory()) walk(full, out);
    else if (/\.(ts|wxml)$/.test(name)) out.push(full);
  }
  return out;
}

const sources = walk(MP, []);
for (const f of sources) {
  const rel = path.relative(MP, f).replace(/\\/g, '/');
  /* db.ts 里有刻意保留的兼容包装，注释里也会提到旧名字，这里只看页面与 core */
  if (!/^(pages|core)\//.test(rel)) continue;
  const lines = fs.readFileSync(f, 'utf8').split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();
    if (trimmed.startsWith('*') || trimmed.startsWith('//') || trimmed.startsWith('/*')) continue;
    for (const { re, why } of LEGACY) {
      re.lastIndex = 0;
      if (re.test(line)) err(`${rel}:${i + 1} 出现旧接口：${why}`);
    }
  }
}

/* ------------------------------------------------------------ tabBar 校验 */

for (const t of tabPaths) {
  if (pages.indexOf(t) < 0) err(`tabBar 里的 ${t} 不在 pages 列表中`);
}

/* ---------------------------------------------------------------- 汇总 */

console.log('');
if (errors === 0 && warnings === 0) {
  console.log(`✅ 检查通过：${pages.length} 个页面，接线完整，无旧接口残留`);
} else {
  console.log(`结果：错误 ${errors} / 警告 ${warnings}`);
}
process.exit(errors > 0 ? 1 : 0);
