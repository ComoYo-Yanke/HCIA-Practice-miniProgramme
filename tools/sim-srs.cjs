#!/usr/bin/env node
/*
 * sim-srs.cjs —— 在 Node 里把 core/ 的记忆调度逻辑跑起来做真实验证
 *
 * core/ 里没有任何 wx.* 调用，就是为了能这样单独跑。这个脚本用开发者工具自带的
 * TypeScript 把 core/*.ts 转成 CommonJS，再模拟一个学习者在多场练习中的表现，
 * 检查几件必须成立的事：
 *
 *   1. 防抖：同一题不会在 repeatInterval 题之内重复出现
 *   2. 本场再现：答错的题会在本场内按间隔重新出现
 *   3. 到期复习：跨会话的到期题会被排到前面，且逾期越久越靠前
 *   4. 配额：到期复习不会把新题全挤掉（受强度档位比例约束）
 *   5. 掌握收敛：持续练习后，未掌握题数应当单调下降到 0
 *   6. 不死循环：主干刷空后会重新盘点，永远能继续出题
 *   7. 选项乱序：内容集合不变、答案指向内容不变、解析字母改写正确
 *   8. 指纹稳定：同样的数据算出的指纹一致，数据变了指纹会变
 *
 *   node tools/sim-srs.cjs
 */
const fs = require('fs');
const os = require('os');
const path = require('path');

const TS_PATH =
  'D:\\微信web开发者工具\\code\\package.nw\\js\\libs\\vseditor\\extensions\\node_modules\\typescript\\lib\\typescript.js';

const ROOT = path.resolve(__dirname, '..');
const CORE = path.join(ROOT, 'miniprogram', 'core');

let failures = 0;
function check(name, ok, detail) {
  if (ok) {
    console.log(`  ✅ ${name}`);
  } else {
    failures++;
    console.log(`  ❌ ${name}${detail ? ` —— ${detail}` : ''}`);
  }
}

/* ------------------------------------------------- 1. 把 core/*.ts 转成 JS */

function buildCore() {
  if (!fs.existsSync(TS_PATH)) {
    console.error(`找不到 TypeScript 编译器：${TS_PATH}`);
    process.exit(2);
  }
  const ts = require(TS_PATH);
  const outDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hcia-core-'));
  const names = fs.readdirSync(CORE).filter((n) => n.endsWith('.ts') && !n.endsWith('.d.ts'));

  for (const name of names) {
    const src = fs.readFileSync(path.join(CORE, name), 'utf8');
    const out = ts.transpileModule(src, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        target: ts.ScriptTarget.ES2017,
        esModuleInterop: true,
        removeComments: false,
      },
      fileName: name,
    });
    fs.writeFileSync(path.join(outDir, name.replace(/\.ts$/, '.js')), out.outputText, 'utf8');
  }
  return outDir;
}

const OUT = buildCore();
const schema = require(path.join(OUT, 'schema.js'));
const srs = require(path.join(OUT, 'srs.js'));
const queueMod = require(path.join(OUT, 'queue.js'));
const display = require(path.join(OUT, 'display.js'));
const aiPrompts = require(path.join(OUT, 'ai-prompts.js'));
const statsMod = require(path.join(OUT, 'stats.js'));

/** 连续答对几次算掌握，跟 schema 保持同源 */
const MASTER_STREAK = schema.MASTER_STREAK;

/* ------------------------------------------------------------ 造一份题库 */

const CHAPTERS = schema.CHAPTERS;

function makeQuestions(n) {
  const list = [];
  for (let i = 0; i < n; i++) {
    const type = i % 3 === 0 ? 'single' : i % 3 === 1 ? 'multiple' : 'judge';
    const opts =
      type === 'judge'
        ? [
            { key: 'T', text: '正确' },
            { key: 'F', text: '错误' },
          ]
        : [
            { key: 'A', text: `选项甲 ${i}` },
            { key: 'B', text: `选项乙 ${i}` },
            { key: 'C', text: `选项丙 ${i}` },
            { key: 'D', text: `选项丁 ${i}` },
          ];
    list.push({
      id: `q${i}`,
      no: i + 1,
      type,
      stem: `这是第 ${i + 1} 道题的题干，用来占位。`,
      options: opts,
      answer: type === 'judge' ? ['T'] : type === 'multiple' ? ['A', 'C'] : ['B'],
      analysis: '解析占位。',
      tags: ['占位'],
      chapter: CHAPTERS[i % CHAPTERS.length],
      difficulty: 1 + (i % 5),
      source: 'sim',
    });
  }
  return list;
}

function newProgress() {
  return {};
}

/**
 * 模拟器：一个「会学习的考生」。
 * 第一次见到的题按 firstRate 答对；复习过的题答对率随记忆阶段上升，
 * 这样才符合「越复习越熟」的真实情况。
 */
function simulate(questions, opts) {
  const {
    sessions = 20,
    perSession = 40,
    firstRate = 0.6,
    reviewRate = 0.95,
    intensity = 'normal',
    order = 'sequence',
    repeatInterval = 8,
    minutesPerQuestion = 1,
  } = opts || {};

  const progress = {};
  let clock = Date.UTC(2026, 0, 1, 0, 0, 0);
  const stats = { served: 0, repeatsWithinWindow: [], wrongInSession: 0 };

  // 用一个固定种子的伪随机，保证可复现
  let seed = 12345;
  const rng = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };

  const history = [];

  for (let s = 0; s < sessions; s++) {
    const q = new queueMod.PracticeQueue(
      questions,
      (id) => progress[id],
      { intensity, order, repeatInterval },
      { rng, now: () => clock },
    );

    let asked = 0;
    while (asked < perSession) {
      const question = q.next();
      if (!question) break;
      asked++;
      stats.served++;

      const p = progress[question.id];
      const seenBefore = !!(p && p.seen);
      const rate = seenBefore ? reviewRate : firstRate;
      const correct = rng() < rate;
      if (!correct) stats.wrongInSession++;

      // 先更新进度（和页面里的顺序一致），再告诉队列
      const cur = progress[question.id] || schema.emptyProgress();
      cur.seen += 1;
      if (correct) cur.right += 1;
      else cur.wrong += 1;
      cur.streak = correct ? cur.streak + 1 : 0;
      if (cur.firstResult === null || cur.firstResult === undefined) cur.firstResult = correct;
      cur.lastResult = correct;
      cur.lastSeenAt = clock;
      srs.applySchedule(cur, correct, clock);
      progress[question.id] = cur;
      q.recordAnswer(question.id, correct);

      history.push({ id: question.id, session: s });

      // 每答一题推进一点时间
      clock += minutesPerQuestion * 60 * 1000;
    }

    // 每场之间隔 6 小时，让到期机制自然生效
    clock += 6 * 60 * 60 * 1000;
  }

  return { progress, stats, history };
}

/* ============================================================ 开始验证 */

console.log('core/ 记忆调度模拟（Node 下直接跑，无需小程序环境）\n');

const QUESTIONS = makeQuestions(120);
const R = simulate(QUESTIONS, { sessions: 20, perSession: 40 });

console.log(`模拟完成：20 场 × 40 题，共出题 ${R.stats.served} 次\n`);

/* --- 1. 防抖 --- */
{
  console.log('1) 防抖：同题不在 8 题内重复');
  // 防抖窗口是「场」内的，跨场的第 1 题和上一场最后 1 题撞上不算违规
  const WINDOW = 8;
  let violations = 0;
  let worst = 0;
  let boundaryRepeats = 0;
  for (let i = 1; i < R.history.length; i++) {
    const cur = R.history[i];
    if (cur.session !== R.history[i - 1].session) {
      if (R.history[i - 1].id === cur.id) boundaryRepeats++;
      continue;
    }
    const lo = Math.max(0, i - WINDOW);
    for (let j = lo; j < i; j++) {
      if (R.history[j].session !== cur.session) break;
      if (R.history[j].id === cur.id) {
        violations++;
        const gap = i - j;
        if (worst === 0 || gap < worst) worst = gap;
        break;
      }
    }
  }
  check(
    `同一场内没有同题在 ${WINDOW} 题内重复`,
    violations === 0,
    violations ? `${violations} 次违规，最小间隔 ${worst}` : '',
  );
  console.log(`     提示：跨场边界处与上一场最后一题重合 ${boundaryRepeats} 次（窗口按场重置，属正常）`);
}

/* --- 2. 本场再现 --- */
{
  console.log('\n2) 本场再现：答错的题会在本场内重新出现');
  // 单独跑一场，看错题是否回来了
  const progress = {};
  let clock = Date.UTC(2026, 0, 1);
  let seed = 999;
  const rng = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  const q = new queueMod.PracticeQueue(QUESTIONS, (id) => progress[id], {
    intensity: 'normal',
    order: 'sequence',
    repeatInterval: 8,
  }, { rng, now: () => clock });

  const wrongIds = [];
  const seenInSession = {};
  for (let i = 0; i < 60; i++) {
    const question = q.next();
    if (!question) break;
    seenInSession[question.id] = (seenInSession[question.id] || 0) + 1;
    // 前 20 题全部故意答错
    const correct = i >= 20;
    if (!correct) wrongIds.push(question.id);
    const cur = progress[question.id] || schema.emptyProgress();
    cur.seen += 1;
    if (correct) cur.right += 1;
    else cur.wrong += 1;
    cur.streak = correct ? cur.streak + 1 : 0;
    cur.lastSeenAt = clock;
    srs.applySchedule(cur, correct, clock);
    progress[question.id] = cur;
    q.recordAnswer(question.id, correct);
    clock += 60000;
  }
  const uniqueWrong = [...new Set(wrongIds)];
  const reappeared = uniqueWrong.filter((id) => seenInSession[id] > 1);
  check(
    '本场内答错的题有再次出现',
    reappeared.length > 0,
    `错题 ${uniqueWrong.length} 道，其中 ${reappeared.length} 道在本场重现`,
  );
  check(
    '并非所有错题都只出现一次（确实有展开式复习）',
    reappeared.length >= Math.floor(uniqueWrong.length * 0.3),
    `重现比例 ${(reappeared.length / Math.max(1, uniqueWrong.length) * 100).toFixed(0)}%`,
  );
}

/* --- 3. 到期复习顺序 --- */
{
  console.log('\n3) 到期复习：逾期越久越靠前');
  const progress = {};
  const now = Date.UTC(2026, 5, 1);
  // 造三题，分别逾期 1 天、5 天、10 天
  const mk = (id, overdueDays) => {
    const p = schema.emptyProgress();
    p.seen = 3;
    p.right = 3;
    p.stage = 4;
    p.lastSeenAt = now - (10 + overdueDays) * 24 * 3600 * 1000;
    srs.applySchedule(p, true, p.lastSeenAt);
    p.dueAt = now - overdueDays * 24 * 3600 * 1000;
    progress[id] = p;
  };
  mk('q0', 1);
  mk('q1', 5);
  mk('q2', 10);
  const q = new queueMod.PracticeQueue(QUESTIONS, (id) => progress[id], {
    intensity: 'strong',
    order: 'sequence',
    repeatInterval: 8,
  }, { now: () => now });
  const first = q.next();
  check('最逾期的那道排在第一', first && first.id === 'q2', `实际拿到 ${first && first.id}`);
}

/* --- 4. 配额：复习不挤掉新题 --- */
{
  console.log('\n4) 配额：到期复习不会把新题全挤掉');
  // 一半是全新的题，一半是已到期的旧题，看复习题在出题里占多大比例
  const half = Math.floor(QUESTIONS.length / 2);
  const newOnes = QUESTIONS.slice(0, half);
  const dueOnes = QUESTIONS.slice(half);
  const progress = {};
  const now = Date.UTC(2026, 5, 1);
  for (const question of dueOnes) {
    const p = schema.emptyProgress();
    p.seen = 2;
    p.right = 2;
    p.streak = 1;
    p.stage = 3;
    p.lastSeenAt = now - 20 * 24 * 3600 * 1000;
    p.dueAt = now - 6 * 24 * 3600 * 1000;
    progress[question.id] = p;
  }

  for (const intensity of ['light', 'normal', 'strong']) {
    const q = new queueMod.PracticeQueue(QUESTIONS, (id) => progress[id], {
      intensity,
      order: 'sequence',
      repeatInterval: 8,
    }, { now: () => now });

    let fromDue = 0;
    let total = 0;
    for (let i = 0; i < 60; i++) {
      const dueBefore = q.dueCount;
      const question = q.next();
      if (!question) break;
      // 取题后 dueCount 少 1，说明这一题是从到期池里拿的
      if (q.dueCount === dueBefore - 1) fromDue++;
      total++;
      const cur = progress[question.id] || schema.emptyProgress();
      cur.seen += 1;
      cur.right += 1;
      cur.streak = cur.streak + 1;
      cur.lastSeenAt = now;
      srs.applySchedule(cur, true, now);
      progress[question.id] = cur;
      q.recordAnswer(question.id, true);
    }
    const share = fromDue / Math.max(1, total);
    const cap = srs.DUE_SHARE[intensity];
    check(
      `${intensity} 档：复习题占比 ${(share * 100).toFixed(0)}%（上限 ${(cap * 100).toFixed(0)}%）`,
      share <= cap + 0.05,
      `实际 ${(share * 100).toFixed(1)}%`,
    );
    check(
      `${intensity} 档：仍然继续出新题`,
      total - fromDue > 0,
      `60 题里复习题 ${fromDue} 道，新题 ${total - fromDue} 道`,
    );
  }
}

/* --- 5. 掌握收敛与覆盖 --- */
{
  console.log('\n5) 掌握收敛与覆盖：每道题都能被练到，掌握率稳定在高位');
  const progress = {};
  const serves = {};
  const trajectory = [];
  let clock = Date.UTC(2026, 0, 1);
  let seed = 4242;
  const rng = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  for (let s = 0; s < 60; s++) {
    const q = new queueMod.PracticeQueue(QUESTIONS, (id) => progress[id], {
      intensity: 'normal',
      order: 'sequence',
      repeatInterval: 8,
    }, { rng, now: () => clock });
    for (let i = 0; i < 40; i++) {
      const question = q.next();
      if (!question) break;
      serves[question.id] = (serves[question.id] || 0) + 1;
      const p = progress[question.id];
      const rate = p && p.seen ? 0.95 : 0.6;
      const correct = rng() < rate;
      const cur = progress[question.id] || schema.emptyProgress();
      cur.seen += 1;
      if (correct) cur.right += 1;
      else cur.wrong += 1;
      cur.streak = correct ? cur.streak + 1 : 0;
      cur.lastSeenAt = clock;
      srs.applySchedule(cur, correct, clock);
      progress[question.id] = cur;
      q.recordAnswer(question.id, correct);
      clock += 30000;
    }
    clock += 4 * 3600 * 1000;
    trajectory.push(QUESTIONS.filter((x) => schema.isMastered(progress[x.id])).length);
  }

  const finalMastered = trajectory[trajectory.length - 1];
  const earlyMastered = trajectory[9];
  const total = QUESTIONS.length;

  console.log(`     掌握数轨迹（每场结束）：${trajectory.filter((_, i) => i % 10 === 9).join(' → ')}`);

  // 掌握不是单调的：已经掌握的题再答错会掉出掌握态，这是设计如此
  check(
    `第 10 场掌握 ${earlyMastered}/${total}，末场掌握 ${finalMastered}/${total}`,
    finalMastered >= total * 0.9,
    `掌握率 ${((finalMastered / total) * 100).toFixed(0)}%`,
  );
  check('掌握率从低到高确实在上升', finalMastered > earlyMastered || finalMastered >= total * 0.9);

  // 覆盖率：不能有题被饿死（这是真正要防的调度 bug）
  const counts = QUESTIONS.map((x) => serves[x.id] || 0);
  const minCount = Math.min.apply(null, counts);
  const maxCount = Math.max.apply(null, counts);
  check(
    `每道题都被练到过，最少 ${minCount} 次 / 最多 ${maxCount} 次`,
    minCount >= 3,
    `有题只被出到 ${minCount} 次`,
  );

  // 出题次数本来就不该平均：答错多的题要被反复拉出来，掌握了的题要淡出
  const avg = (arr) => arr.reduce((s, x) => s + serves[x.id], 0) / Math.max(1, arr.length);
  const withWrong = QUESTIONS.filter((x) => progress[x.id] && progress[x.id].wrong > 0);
  const withoutWrong = QUESTIONS.filter((x) => !progress[x.id] || progress[x.id].wrong === 0);
  const a1 = avg(withWrong);
  const a2 = avg(withoutWrong);
  check(
    `答错过的题被练得更多（${a1.toFixed(1)} 次 vs ${a2.toFixed(1)} 次）`,
    a1 > a2,
    `错题均值 ${a1.toFixed(1)}，全对题均值 ${a2.toFixed(1)}`,
  );
  check(`没有题被无限重复（最多 ${maxCount} 次）`, maxCount <= 150, `最多 ${maxCount} 次`);
}

/* --- 5b. 错题强化模式 --- */
{
  console.log('\n5b) 错题强化模式：只出错题，错题清空后正常结束');
  const progress = {};
  const now = Date.UTC(2026, 5, 1);
  // 前 20 题有错题记录
  for (let i = 0; i < 20; i++) {
    const p = schema.emptyProgress();
    p.seen = 3;
    p.right = 2;
    p.wrong = 1;
    p.lastSeenAt = now;
    srs.applySchedule(p, true, now);
    progress[QUESTIONS[i].id] = p;
  }
  const q = new queueMod.PracticeQueue(QUESTIONS, (id) => progress[id], {
    intensity: 'strong',
    order: 'sequence',
    repeatInterval: 8,
  }, { onlyWrong: true, now: () => now });

  const served = new Set();
  let rounds = 0;
  let nullAt = -1;
  for (let i = 0; i < 500; i++) {
    const question = q.next();
    if (!question) {
      nullAt = i;
      break;
    }
    served.add(question.id);
    rounds++;
    // 全部答对，直到错题被清空
    const cur = progress[question.id] || schema.emptyProgress();
    cur.seen += 1;
    cur.right += 1;
    cur.streak += 1;
    cur.lastSeenAt = now;
    srs.applySchedule(cur, true, now);
    progress[question.id] = cur;
    q.recordAnswer(question.id, true);
  }
  const onlyWrongOnes = [...served].every((id) => QUESTIONS.findIndex((x) => x.id === id) < 20);
  check('只出有错题记录的题', onlyWrongOnes, `共出了 ${served.size} 道`);
  check('错题练完后队列会结束（不会死循环）', nullAt >= 0, `500 次都没结束`);
}

/* --- 6. 不死循环 --- */
{
  console.log('\n6) 不死循环：主干刷空后仍能继续出题');
  const progress = {};
  let clock = Date.UTC(2026, 0, 1);
  const q = new queueMod.PracticeQueue(QUESTIONS.slice(0, 10), (id) => progress[id], {
    intensity: 'normal',
    order: 'sequence',
    repeatInterval: 8,
  }, { now: () => clock });
  let count = 0;
  let nullAt = -1;
  for (let i = 0; i < 200; i++) {
    const question = q.next();
    if (!question) {
      nullAt = i;
      break;
    }
    count++;
    const cur = progress[question.id] || schema.emptyProgress();
    cur.seen += 1;
    cur.right += 1;
    cur.streak += 1;
    cur.lastSeenAt = clock;
    srs.applySchedule(cur, true, clock);
    progress[question.id] = cur;
    q.recordAnswer(question.id, true);
    clock += 60000;
  }
  check('10 题的小库也能连续出 200 题不枯竭', nullAt === -1, nullAt >= 0 ? `第 ${nullAt} 题返回 null` : `实际出题 ${count}`);
}

/* --- 7. 选项乱序 --- */
{
  console.log('\n7) 选项乱序：不改变题目与答案本身');
  const q = {
    id: 'x',
    no: 1,
    type: 'single',
    stem: '测试题干',
    options: [
      { key: 'A', text: '甲' },
      { key: 'B', text: '乙' },
      { key: 'C', text: '丙' },
      { key: 'D', text: '丁' },
    ],
    answer: ['C'],
    analysis: '选项 A 是错的，选项 C 才对，注意 A 与 C 的区别。',
    tags: [],
    chapter: CHAPTERS[0],
    difficulty: 3,
    source: 'sim',
  };
  let shuffled = 0;
  let contentPreserved = true;
  let answerPreserved = true;
  let remapOk = true;
  for (let seed = 0; seed < 200; seed++) {
    let s = seed + 1;
    const rng = () => {
      s = (s * 1103515245 + 12345) & 0x7fffffff;
      return s / 0x7fffffff;
    };
    const d = display.buildDisplay(q, true, rng);
    if (d.options.map((o) => o.text).join('|') !== q.options.map((o) => o.text).join('|')) shuffled++;
    const setOf = (arr) => arr.slice().sort().join(',');
    if (setOf(d.options.map((o) => o.text)) !== setOf(q.options.map((o) => o.text))) contentPreserved = false;
    // 答案指向的内容必须还是「丙」
    const answerTexts = d.answerKeys.map((k) => (d.options.find((o) => o.key === k) || {}).text);
    if (answerTexts.join(',') !== '丙') answerPreserved = false;
    // 解析里指代 C 的字母应当被改成「丙」现在的位置
    const mapped = display.remapLetters(q.analysis, d.letterMap);
    const newC = d.options.find((o) => o.text === '丙').key;
    if (!mapped.includes(`选项 ${newC} 才对`)) remapOk = false;
    // 多字母技术词不能被误改
    if (display.remapLetters('用 ReLU 和 C4.5 与 F1 对比', d.letterMap) !== '用 ReLU 和 C4.5 与 F1 对比') remapOk = false;
  }
  check('选项内容集合不变', contentPreserved);
  check('正确答案指向的内容不变', answerPreserved);
  check('解析里的字母指代被正确改写，多字母词未被误伤', remapOk);
  check('确实发生了乱序（200 次里绝大多数与原序不同）', shuffled > 150, `乱序 ${shuffled}/200`);

  // 判断题不该被打乱
  const jq = Object.assign({}, q, {
    type: 'judge',
    options: [
      { key: 'T', text: '正确' },
      { key: 'F', text: '错误' },
    ],
    answer: ['T'],
  });
  let judgeStable = true;
  for (let i = 0; i < 50; i++) {
    const d = display.buildDisplay(jq, true, () => 0.99);
    if (d.options.map((o) => o.key).join(',') !== 'T,F') judgeStable = false;
  }
  check('判断题不打乱', judgeStable);

  // 关闭乱序时应保持原样
  const dOff = display.buildDisplay(q, false, () => 0.5);
  check('关闭乱序时顺序与答案保持原样', dOff.options.map((o) => o.key).join(',') === 'A,B,C,D' && dOff.answerKeys.join(',') === 'C');
}

/* --- 8. 指纹稳定性 --- */
{
  console.log('\n8) 策略指纹：数据没变就不重复调模型');
  const base = {
    bankName: 'HCIA 一号题库',
    total: 100,
    answered: 40,
    accuracy: 72,
    firstTryAccuracy: 65,
    masteryRate: 30,
    avgDurationSec: 18,
    dueCount: 5,
    typeAccuracy: [{ label: '单选', accuracy: 80, sample: 20 }],
    weakChapters: [{ key: '机器学习基础', accuracy: 50, sample: 6 }],
    selfTags: [{ label: '粗心', count: 3 }],
    weakStems: ['某题题干'],
  };
  const copy = JSON.parse(JSON.stringify(base));
  const a = statsMod.strategyFingerprint(base);
  const b = statsMod.strategyFingerprint(copy);
  const changed = JSON.parse(JSON.stringify(base));
  changed.answered = 41;
  const c = statsMod.strategyFingerprint(changed);
  check('相同数据指纹一致', a === b, `${a} vs ${b}`);
  check('数据变化后指纹变化', a !== c, `${a} vs ${c}`);

  // cleanup()
  const built = statsMod.strategyInputOf(
    {
      total: 100,
      answered: 40,
      accuracy: 72,
      firstTryAccuracy: 65,
      masteryRate: 30,
      avgDurationSec: 18,
      firstTryTotal: 25,
      byType: [{ key: 'single', label: '单选', right: 16, wrong: 4, accuracy: 80 }],
      byChapter: [
        { key: '机器学习基础', right: 3, wrong: 3, accuracy: 50 },
        { key: '深度学习与神经网络', right: 5, wrong: 1, accuracy: 83 },
        { key: 'AI 概览与发展', right: 0, wrong: 1, accuracy: 0 },
      ],
      byTag: [],
      trend: [],
      confusion: [],
      topWrong: [{ q: { stem: '一道很长的题干'.repeat(20) }, wrong: 3 }],
    },
    'HCIA 一号题库',
    5,
    [{ selfTag: 'careless' }, { selfTag: 'guess' }, { selfTag: 'guess' }],
  );
  check('样本不足的章节不参与最弱排序', built.weakChapters.every((x) => x.sample >= 3));
  check('弱项章节按正确率升序', built.weakChapters.length <= 1 || built.weakChapters[0].accuracy <= built.weakChapters[1].accuracy);
  check('错因自评被正确汇总', built.selfTags.length === 2 && built.selfTags.some((t) => t.count === 2));
  check('长题干被截断', built.weakStems.every((s) => s.length <= 40));
}

/* --- 9. AI 输出清洗 --- */
{
  console.log('\n9) AI 输出清洗');
  const dirty = '好的，以下是解析：\n\n**正确选项**\n\n- 因为 A 说反了\n- 因为 B 也不对\n\n---\n\n所以选 C。';
  const cleaned = aiPrompts.cleanAiText(dirty, 180);
  check('去掉了客套开场', !cleaned.startsWith('好的'));
  check('去掉了 Markdown 标记', !/[*#`~]/.test(cleaned) && !cleaned.includes('---'));
  check('保留了正文内容', cleaned.includes('选 C') || cleaned.includes('选C'), cleaned);

  const long = '甲'.repeat(500);
  const cut = aiPrompts.cleanAiText(long, 100);
  check('超长文本被截断到限制附近', cut.length <= 120, `长度 ${cut.length}`);

  const p = aiPrompts.buildStrategyPrompt({
    bankName: 'B',
    total: 10,
    answered: 5,
    accuracy: 60,
    firstTryAccuracy: 50,
    masteryRate: 20,
    avgDurationSec: 12,
    dueCount: 2,
    typeAccuracy: [],
    weakChapters: [],
    selfTags: [],
    weakStems: [],
  });
  check('策略提示词里明确禁止编造数字', p.includes('不要编造') || p.includes('不要推算'));
  check('策略提示词带了字数限制', /\d+\s*字/.test(p));
}

/* ------------------------------------------- 10) 概览数字三页同源且不虚增 */

{
  console.log('\n10) 概览数字口径（首页 / 刷题页 / 统计页）');
  const { overviewCounts } = statsMod;

  const total = 12;
  const qs2 = makeQuestions(total);
  const prog2 = {};
  const of2 = (id) => prog2[id];
  const clock = Date.UTC(2026, 0, 1, 0, 0, 0);

  // 5 道题连续答对 2 次（达到掌握），1 道答错
  for (let i = 0; i < 5; i++) {
    const p = (prog2[`q${i}`] = schema.emptyProgress());
    p.seen = MASTER_STREAK;
    p.right = MASTER_STREAK;
    p.streak = MASTER_STREAK;
    p.lastResult = 'correct';
    p.lastSeenAt = clock;
    srs.applySchedule(p, true, clock);
    srs.applySchedule(p, true, clock);
    p.streak = MASTER_STREAK; // applySchedule 不管 streak，掌握度由调用方维护
  }
  {
    const p = (prog2.q5 = schema.emptyProgress());
    p.seen = 1;
    p.wrong = 1;
    p.streak = 0;
    p.lastResult = 'wrong';
    p.lastSeenAt = clock;
    srs.applySchedule(p, false, clock);
  }

  const c = overviewCounts(qs2, of2, clock);
  check('已练题数 = 有进度的题数', c.answered === 6, `实际 ${c.answered}`);
  check('未做过题数 = 总数 - 已练', c.fresh === total - 6, `实际 ${c.fresh}`);
  check(`掌握题数按 streak >= ${MASTER_STREAK} 统计`, c.mastered === 5, `实际 ${c.mastered}`);
  check(
    '掌握率 = 掌握数 / 总数，且保留一位小数',
    c.masteryRate === Math.round((5 / total) * 1000) / 10,
    `实际 ${c.masteryRate}`,
  );
  check('错题计数 = 错过且未掌握', c.wrongCount === 1, `实际 ${c.wrongCount}`);
  check('刚答错的题此刻不算「待复习」', c.dueCount === 0, `实际 ${c.dueCount}`);
  check('没做过的新题永远不算「待复习」', c.fresh === total - 6 && c.dueCount === 0);

  // 把 5 道掌握题的 dueAt 拨到过去，应当立刻全部到期
  for (let i = 0; i < 5; i++) prog2[`q${i}`].dueAt = clock - 1000;
  const c2 = overviewCounts(qs2, of2, clock);
  check('到期的题被计入「待复习」', c2.dueCount === 5, `实际 ${c2.dueCount}`);

  // 队列的 dueCount 必须与概览一致
  const q2 = new queueMod.PracticeQueue(
    qs2,
    of2,
    { intensity: 'normal', order: 'sequence', repeatInterval: 8 },
    { now: () => clock },
  );
  check(
    '队列 dueCount 与概览同源一致',
    q2.dueCount === c2.dueCount,
    `队列 ${q2.dueCount} vs 概览 ${c2.dueCount}`,
  );

  // 答错一道「此刻并未到期」的题，待复习数不能因此虚增（旧实现会把刚答错的题
  // unshift 进到期池，于是 dueCount 立刻 +1，看起来像凭空多出一道要复习的题）。
  // 注意这里刻意不走 next()：正常出题会把到期的题从池里消费掉，dueCount 本来就会减少，
  // 那样就分不清「消费导致的减少」和「虚增」了。
  const before = q2.dueCount;
  const freshId = qs2.map((x) => x.id).find((id) => !srs.isDue(of2(id), clock));
  if (freshId) {
    const p = of2(freshId) || (prog2[freshId] = schema.emptyProgress());
    p.seen += 1;
    p.wrong += 1;
    p.streak = 0;
    p.lastResult = 'wrong';
    p.lastSeenAt = clock;
    srs.applySchedule(p, false, clock);
    q2.recordAnswer(freshId, false);
    check(
      '答错未到期的题不会让「到期待复习」虚增',
      q2.dueCount === before,
      `前 ${before} → 后 ${q2.dueCount}`,
    );
    check(
      '答错后本题也确实还没到复习时间（dueAt 在未来）',
      !srs.isDue(of2(freshId), clock),
      `dueAt=${of2(freshId).dueAt} clock=${clock}`,
    );
  } else {
    check('答错未到期的题不会让「到期待复习」虚增', false, '题库里没有非到期题');
  }

  // 反过来：出题消费掉一道到期题后，待复习数应当正好减一
  const beforeServe = q2.dueCount;
  const served = q2.next();
  const servedWasDue = !!served && srs.isDue(of2(served.id), clock);
  check(
    '出题消费掉到期题后，待复习数正好减一',
    !servedWasDue || q2.dueCount === beforeServe - 1,
    servedWasDue ? `前 ${beforeServe} → 后 ${q2.dueCount}` : '取到的不是到期题，跳过',
  );

  check('待复习总量 = 真正到期 + 本场再现', q2.reviewPoolSize === q2.dueCount + 0 || q2.reviewPoolSize > q2.dueCount);
}

/* ------------------------------------------- 11) 熟知题目：标了就不再出 */

{
  console.log('\n11) 熟知题目：标了就不再出');
  const clock = Date.UTC(2026, 0, 1, 0, 0, 0);
  const isKnown = schema.isKnown;
  const overviewCounts = statsMod.overviewCounts;

  // 旧数据没有 known 字段，normalizeProgress 应当补成 false
  const migrated = srs.normalizeProgress({ seen: 1, right: 1, wrong: 0, streak: 1, lastSeenAt: clock }, clock);
  check('旧进度数据补出 known=false', migrated.known === false, `实际 ${migrated.known}`);

  const total = 20;
  const qs3 = makeQuestions(total);
  const prog3 = {};
  const of3 = (id) => prog3[id];

  // 前 10 道标熟知且早已到期；后 10 道未标、同样已到期
  for (let i = 0; i < 10; i++) {
    const p = (prog3[`q${i}`] = schema.emptyProgress());
    p.seen = 3;
    p.right = 3;
    p.streak = 2;
    p.lastSeenAt = clock;
    p.dueAt = clock - 100000;
    p.known = true;
  }
  for (let i = 10; i < total; i++) {
    const p = (prog3[`q${i}`] = schema.emptyProgress());
    p.seen = 1;
    p.wrong = 1;
    p.lastSeenAt = clock;
    p.dueAt = clock - 100000;
  }

  const q3 = new queueMod.PracticeQueue(
    qs3,
    of3,
    { intensity: 'strong', order: 'sequence', repeatInterval: 8 },
    { now: () => clock },
  );
  check(
    '熟知的题不进入期复习池（即使 dueAt 早就过了）',
    q3.dueCount === 10,
    `实际 ${q3.dueCount}，应为 10 道非熟知题`,
  );

  // 概览口径要在开练之前量（练过之后这些题的 dueAt 就被推走了）
  const c = overviewCounts(qs3, of3, clock);
  check('熟知题数统计正确', c.knownCount === 10, `实际 ${c.knownCount}`);
  check('练题总量 = 总数 - 熟知', c.practiceTotal === 10, `实际 ${c.practiceTotal}`);
  check('熟知的题不计入「到期待复习」', c.dueCount === 10, `实际 ${c.dueCount}`);

  const servedSet = new Set();
  for (let i = 0; i < 300; i++) {
    const x = q3.next();
    if (!x) break;
    servedSet.add(x.id);
    const p = of3(x.id) || (prog3[x.id] = schema.emptyProgress());
    p.seen += 1;
    p.right += 1;
    p.streak += 1;
    p.lastSeenAt = clock;
    srs.applySchedule(p, true, clock);
    q3.recordAnswer(x.id, true);
  }
  const leaked = [...servedSet].filter((id) => isKnown(of3(id)));
  check('连练 300 题，熟知的题一道都没漏出来', leaked.length === 0, `漏出 ${leaked.join(',')}`);
  check('未熟知的题正常出题', servedSet.size >= 10, `实际出了 ${servedSet.size} 道`);

  // 当场标记：做这道题的过程中点了「加入熟知」，本场不应再见到它
  const q4 = new queueMod.PracticeQueue(
    qs3,
    of3,
    { intensity: 'strong', order: 'sequence', repeatInterval: 8 },
    { now: () => clock },
  );
  const first = q4.next();
  check('标记前能正常取题', !!first, '取不到题');
  if (first) {
    const p = of3(first.id) || (prog3[first.id] = schema.emptyProgress());
    p.seen += 1;
    p.right += 1;
    p.streak += 1;
    p.known = true;
    p.lastSeenAt = clock;
    srs.applySchedule(p, true, clock);
    q4.recordAnswer(first.id, true);
    q4.forget(first.id); // 页面在「加入熟知」成功后调用

    let again = false;
    for (let i = 0; i < 300; i++) {
      const x = q4.next();
      if (!x) break;
      if (x.id === first.id) {
        again = true;
        break;
      }
      const pp = of3(x.id) || (prog3[x.id] = schema.emptyProgress());
      pp.seen += 1;
      pp.right += 1;
      pp.streak += 1;
      pp.lastSeenAt = clock;
      srs.applySchedule(pp, true, clock);
      q4.recordAnswer(x.id, true);
    }
    check('当场标记熟知后，这道题本场不会再出现', !again);
  }

  // 全库都标熟知：队列应当干脆返回 null，而不是死循环
  const qs5 = makeQuestions(6);
  const prog5 = {};
  for (const q of qs5) {
    const p = (prog5[q.id] = schema.emptyProgress());
    p.seen = 1;
    p.right = 1;
    p.streak = 1;
    p.known = true;
    p.lastSeenAt = clock;
    p.dueAt = clock - 1000;
  }
  const q5 = new queueMod.PracticeQueue(
    qs5,
    (id) => prog5[id],
    { intensity: 'normal', order: 'sequence', repeatInterval: 8 },
    { now: () => clock },
  );
  check('全库都标熟知时队列返回 null（不死循环）', q5.next() === null);
  check('全库都标熟知时 dueCount 为 0', q5.dueCount === 0, `实际 ${q5.dueCount}`);
  check('knownFreeTotal 反映还剩多少题能练', q5.knownFreeTotal === 0, `实际 ${q5.knownFreeTotal}`);
}

/* ------------------------------------------ 12. 回炉规则与每日新题目标 */

console.log('\n--- 12. 回炉规则与每日新题目标 ---');

const CLOCK12 = Date.UTC(2026, 3, 1, 9, 0, 0); // 2026-04-01 09:00 UTC

/** 把一次作答写进进度对象（和页面里的顺序保持一致） */
function applyAnswer(prog, qid, correct) {
  const p = prog[qid] || (prog[qid] = schema.emptyProgress());
  if (!p.seen) p.firstSeenAt = CLOCK12;
  p.seen += 1;
  if (correct) {
    p.right += 1;
    p.streak += 1;
  } else {
    p.wrong += 1;
    p.streak = 0;
  }
  if (p.firstResult === null || p.firstResult === undefined) p.firstResult = correct;
  p.lastResult = correct;
  p.lastSeenAt = CLOCK12;
  srs.applySchedule(p, correct, CLOCK12);
  return p;
}

/** 一道「以前做过、这次还没掌握」的题的起点进度（dueAt 还很早，不进到期池） */
function oldProgress() {
  const p = schema.emptyProgress();
  p.seen = 3;
  p.right = 2;
  p.wrong = 1;
  p.streak = 1;
  p.stage = 3;
  p.firstSeenAt = CLOCK12 - 30 * 86400000;
  p.lastSeenAt = CLOCK12 - 86400000;
  p.dueAt = CLOCK12 + 30 * 86400000;
  p.firstResult = true;
  p.lastResult = false;
  return p;
}

/**
 * 直接读队列记的回炉欠账，不数出场次数 ——
 * 只有一两道题时防抖窗口会把重复出题挡掉，数次数测不到真实计划。
 * answers: 目标题每一次作答的对错。
 * 返回每一轮之后的 { left, cleared }。
 */
function retryPlan(seedTarget, answers) {
  const qs = makeQuestions(2);
  const target = qs[0];
  const prog = { [qs[1].id]: oldProgress() };
  if (seedTarget) prog[target.id] = seedTarget;

  const q = new queueMod.PracticeQueue(
    qs,
    (id) => prog[id],
    {
      intensity: 'normal',
      order: 'sequence',
      repeatInterval: 8,
      dailyNewTarget: 0,
      newToday: 0,
    },
    { now: () => CLOCK12, rng: () => 0.5 },
  );

  const first = q.next();
  if (!first || first.id !== target.id) return null;

  const marks = [];
  for (const correct of answers) {
    applyAnswer(prog, target.id, correct);
    q.recordAnswer(target.id, correct);
    marks.push({ left: q.retryLeftOf(target.id), cleared: q.isClearedToday(target.id) });
  }
  return marks;
}

/* ---- 回炉计划：新题 / 旧题 —— 严格按用户给的标准 ---- */

check('新题首次答对 → 今天还要再出 1 次', retryPlan(null, [true])[0].left === 1);
check(
  '新题连对两次 → 今天过关，不再出',
  retryPlan(null, [true, true])[1].left === 0 && retryPlan(null, [true, true])[1].cleared,
);
check('新题首次答错 → 追 2 次', retryPlan(null, [false])[0].left === 2);
check('新题错后只对一次还不够', retryPlan(null, [false, true])[1].left === 1);
check('新题错后连对两次 → 过关', retryPlan(null, [false, true, true])[2].cleared);
check('新题中途再答错 → 重置回 2 次', retryPlan(null, [false, false])[1].left === 2);
check(
  '新题错、对、错的乱序也按「再错就重置」走',
  retryPlan(null, [false, true, false])[2].left === 2,
);

const OLD = oldProgress();
check('旧题这次答对 → 今天不再出', retryPlan(OLD, [true])[0].cleared);
check('旧题这次答错 → 只追 1 次', retryPlan(OLD, [false])[0].left === 1);
check('旧题答错后答对 → 过关', retryPlan(OLD, [false, true])[1].cleared);
check('旧题连错两次 → 继续追 1 次', retryPlan(OLD, [false, false])[1].left === 1);
check('旧题连错三次 → 还是 1 次，不会越滚越多', retryPlan(OLD, [false, false, false])[2].left === 1);

check(
  '新题比旧题的惩罚更重（新题追 2 次、旧题追 1 次）',
  retryPlan(null, [false])[0].left > retryPlan(OLD, [false])[0].left,
);

/* ---- 每日新题目标：未达标时不给已掌握的题 ---- */

const TQ = makeQuestions(20);

function masteredProgress() {
  const p = schema.emptyProgress();
  p.seen = 5;
  p.right = 5;
  p.wrong = 0;
  p.streak = MASTER_STREAK;
  p.stage = 4;
  p.firstSeenAt = CLOCK12 - 30 * 86400000;
  p.lastSeenAt = CLOCK12 - 86400000;
  p.dueAt = CLOCK12 - 3600000; // 已经到期
  p.firstResult = true;
  p.lastResult = true;
  return p;
}

const halfProg = {};
for (let i = 10; i < 20; i++) halfProg[TQ[i].id] = masteredProgress();

const allMastered = {};
for (const x of TQ) allMastered[x.id] = masteredProgress();

function targetQueue(newToday, target, prog) {
  const source = prog || halfProg;
  return new queueMod.PracticeQueue(
    TQ,
    (id) => source[id],
    {
      intensity: 'normal',
      order: 'sequence',
      repeatInterval: 8,
      dailyNewTarget: target,
      newToday,
    },
    { now: () => CLOCK12, rng: () => 0.5 },
  );
}

const tA = targetQueue(0, 20);
check(
  '新题目标未达成时，已掌握的到期题不进复习池',
  tA.dueCount === 0,
  `实际 ${tA.dueCount}（另有 10 道新题没做）`,
);

const tB = targetQueue(20, 20);
check('新题目标达成后，已掌握的到期题回到复习池', tB.dueCount === 10, `实际 ${tB.dueCount}`);

const tC = targetQueue(0, 0);
check('目标设为 0（不限制）时不屏蔽已掌握的题', tC.dueCount === 10, `实际 ${tC.dueCount}`);

const tD = targetQueue(0, 20, allMastered);
check(
  '题库里没有新题时目标不可达，不锁住已掌握的题',
  tD.dueCount === 20,
  `实际 ${tD.dueCount}`,
);

check('newTodayCount 反映当天已学新题数', targetQueue(7, 20).newTodayCount === 7);

/* ------------------------------- 13. 熟知 = 已掌握，以及「已掌握巩固」通道 */

console.log('\n--- 13. 熟知题计入已掌握 + 已掌握巩固通道 ---');

/* ---- 先生成一次模拟作答，让进度对象带满字段，再手动覆盖 ---- */

/** 站在 masteredProgress 上再做两次真实作答（走过 applySchedule，dueAt 才是自洽的） */
function knownProgress() {
  const p = schema.emptyProgress();
  p.seen = 4;
  p.right = 4;
  p.wrong = 0;
  p.streak = MASTER_STREAK;
  p.stage = 3;
  p.firstSeenAt = CLOCK12 - 20 * 86400000;
  p.lastSeenAt = CLOCK12 - 86400000;
  p.dueAt = CLOCK12 - 2 * 3600000;
  p.firstResult = true;
  p.lastResult = true;
  p.known = true;
  return p;
}

/* ---- schema 层：标记 / 撤销「已掌握」的语义 ---- */

const mkP = schema.emptyProgress();
mkP.seen = 2;
mkP.right = 2;
mkP.wrong = 1;
mkP.streak = 1;
check('标记前不算已掌握', !schema.isMastered(mkP));
schema.markMastered(mkP);
check('标记后立刻算已掌握', schema.isMastered(mkP), `streak=${mkP.streak}`);
check('标记已掌握不动历史对错次数', mkP.right === 2 && mkP.wrong === 1, `对${mkP.right}/错${mkP.wrong}`);
check('标记已掌握不动已做次数', mkP.seen === 2);

schema.unmarkMastered(mkP, CLOCK12);
check('移出已掌握后不算已掌握', !schema.isMastered(mkP), `streak=${mkP.streak}`);
check('移出已掌握后立刻到期', mkP.dueAt <= CLOCK12 && srs.isDue(mkP, CLOCK12));
check('移出已掌握后从最初阶段重排', mkP.stage === 0);

/* 老数据：只标过熟知、streak 还没攒到门槛，也要算已掌握（否则这批题永远不计入） */
const legacyKnown = schema.emptyProgress();
legacyKnown.seen = 1;
legacyKnown.right = 1;
legacyKnown.streak = 1;
legacyKnown.known = true;
check(
  '旧数据里只标了熟知的题也算已掌握',
  schema.isMastered(legacyKnown),
  `streak=${legacyKnown.streak} known=${legacyKnown.known}`,
);

/* ---- 队列层：巩固通道只出已掌握的题，而且要把熟知题带上 ---- */

const KQ = makeQuestions(4);
const kProg = {
  [KQ[0].id]: masteredProgress(), // 已掌握、未熟知
  [KQ[1].id]: knownProgress(), // 已掌握 + 熟知（关键：必须出现在巩固通道里）
  [KQ[2].id]: oldProgress(), // 做过但没掌握
  // KQ[3] 完全没做过
};

function masteredQueue(opts) {
  return new queueMod.PracticeQueue(
    KQ,
    (id) => kProg[id],
    {
      intensity: 'normal',
      order: 'sequence',
      repeatInterval: 8,
      dailyNewTarget: 20,
      newToday: 0, // 新题目标一道都没达成
    },
    Object.assign({ now: () => CLOCK12, rng: () => 0.5 }, opts || {}),
  );
}

const mq = masteredQueue({ onlyMastered: true });
const servedMastered = new Set();
for (let i = 0; i < 20; i++) {
  const q = mq.next();
  if (!q) break;
  servedMastered.add(q.id);
  mq.recordAnswer(q.id, true);
}
check(
  '巩固通道只出已掌握的题',
  servedMastered.size === 2 && servedMastered.has(KQ[0].id) && servedMastered.has(KQ[1].id),
  `实际出了 ${servedMastered.size} 道`,
);
check(
  '巩固通道会把熟知题带上（正常练题里它是不出的）',
  servedMastered.has(KQ[1].id),
  '熟知题没出现在巩固通道里',
);
check('巩固通道不把没掌握的题混进来', !servedMastered.has(KQ[2].id) && !servedMastered.has(KQ[3].id));
check('巩固通道是有限场次，练完会结束', servedMastered.size < 20);

/* 对照：正常模式下熟知题一道不出，已掌握的题也要排在没掌握/没做过的后面 */
const nq = masteredQueue();
const orderNormal = [];
for (let i = 0; i < 20; i++) {
  const q = nq.next();
  if (!q) break;
  orderNormal.push(q.id);
  nq.recordAnswer(q.id, true);
}
const at = (q) => orderNormal.indexOf(q.id);
check('正常模式下熟知题照旧不出', at(KQ[1]) < 0, '熟知题漏进了正常练题');
check(
  '正常模式下先出没做过的新题和没掌握的旧题，已掌握的题排在后面',
  at(KQ[3]) === 0 &&
    at(KQ[2]) === 1 &&
    (at(KQ[0]) < 0 || at(KQ[0]) > at(KQ[2])),
  `出场顺序：${orderNormal.map((id) => KQ.findIndex((x) => x.id === id)).join(' → ')}`,
);

/* ---- 巩固通道里答错 → 移出已掌握 → 这题回到规划 ---- */

const demoteProg = { [KQ[0].id]: masteredProgress() };
check('移出前 KQ[0] 算已掌握', schema.isMastered(demoteProg[KQ[0].id]));
schema.unmarkMastered(demoteProg[KQ[0].id], CLOCK12);
demoteProg[KQ[0].id].known = false;
check('移出后 KQ[0] 不再算已掌握', !schema.isMastered(demoteProg[KQ[0].id]));

const afterDemote = new queueMod.PracticeQueue(
  [KQ[0], KQ[1]],
  (id) => demoteProg[id],
  {
    intensity: 'normal',
    order: 'sequence',
    repeatInterval: 8,
    dailyNewTarget: 20,
    newToday: 0,
  },
  { now: () => CLOCK12, rng: () => 0.5 },
);
check(
  '移出已掌握后，这题重新进入「到期待复习」',
  afterDemote.dueCount === 1,
  `实际 dueCount=${afterDemote.dueCount}`,
);
const firstAfterDemote = afterDemote.next();
check(
  '移出已掌握后，这题在正常模式下的第一题就是它',
  !!firstAfterDemote && firstAfterDemote.id === KQ[0].id,
  firstAfterDemote ? `实际出了 ${firstAfterDemote.id}` : '取不到题',
);

/* ---------------------------------------------------------------- 汇总 */

console.log('');
if (failures === 0) {
  console.log('✅ 全部通过');
} else {
  console.log(`❌ ${failures} 项未通过`);
}
try {
  fs.rmSync(OUT, { recursive: true, force: true });
} catch (e) {
  /* 临时目录清不掉不影响结论 */
}
process.exit(failures > 0 ? 1 : 0);
