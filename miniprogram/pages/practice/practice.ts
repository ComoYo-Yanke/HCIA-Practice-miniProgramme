import { ANALYSIS_MAX_CHARS, buildAnalysisPrompt, cleanAiText } from '../../core/ai-prompts';
import { DisplayQuestion, buildDisplay, displayAnswerText, displayChosenText, isDisplayCorrect, remapLetters } from '../../core/display';
import { PracticeQueue } from '../../core/queue';
import { Question, QProgress, SelfTag, typeLabel } from '../../core/schema';
import { dueText, stageText } from '../../core/srs';
import { overviewCounts } from '../../core/stats';
import { askAi, getAiSettings } from '../../services/ai';
import {
  MergedView,
  getAiAnalysis,
  getMergedView,
  getProgress,
  getSettings,
  recordAnswer,
  setAiAnalysis,
  splitKey,
  tagLastAttempt,
  toggleFav,
} from '../../services/db';

const MODE_KEY = 'hcia:pending-mode';

interface OptionVM {
  key: string;
  text: string;
  state: string;
}

interface ChipVM {
  key: string;
  label: string;
  on: boolean;
}

/** 一道题在某个时刻的完整展示状态，用来在「当前题」与「上一题」之间来回切换 */
interface QSnapshot {
  label: string;
  stem: string;
  qType: string;
  qTypeLabel: string;
  chapter: string;
  difficulty: number;
  optionList: OptionVM[];
  chosen: string[];
  submitted: boolean;
  correct: boolean;
  analysis: string;
  reviewNote: string;
  answerText: string;
  chosenText: string;
  fav: boolean;
  srsText: string;
  /** AI 解析的展示文本（已按本次选项编号改写） */
  aiText: string;
  aiCached: boolean;
}

const INTENSITY_LABEL: Record<string, string> = {
  light: '轻度回流',
  normal: '标准回流',
  strong: '强化回流',
};

function emptySnapshot(): QSnapshot {
  return {
    label: '',
    stem: '',
    qType: '',
    qTypeLabel: '',
    chapter: '',
    difficulty: 0,
    optionList: [],
    chosen: [],
    submitted: false,
    correct: false,
    analysis: '',
    reviewNote: '',
    answerText: '',
    chosenText: '',
    fav: false,
    srsText: '',
    aiText: '',
    aiCached: false,
  };
}

Page({
  data: {
    fatal: '',
    ready: false,
    empty: false,
    emptyText: '',
    modeLabel: '顺序练习',
    bankName: '',
    total: 0,
    stem: '',
    qType: '',
    qTypeLabel: '',
    chapter: '',
    difficulty: 0,
    optionList: [] as OptionVM[],
    chosen: [] as string[],
    submitted: false,
    correct: false,
    analysis: '',
    reviewNote: '',
    answerText: '',
    chosenText: '',
    fav: false,
    srsText: '',
    selfTags: [] as ChipVM[],
    sessionDone: 0,
    sessionRight: 0,
    sessionAccuracy: 0,
    /** 掌握率：与首页同源（overviewCounts），保留一位小数 */
    masteryRate: 0,
    /** 全局：已练过至少一次的题数 */
    answeredTotal: 0,
    /** 全局：一次都没做过的题数 */
    freshCount: 0,
    /** 全局：此刻到复习时间的题数（与首页一致） */
    dueCount: 0,
    /** 本轮：队列里还排着的题数（主干 + 到期 + 本场再现） */
    roundRemaining: 0,
    /** 本轮：其中属于「到期待复习」的题数 */
    roundDue: 0,
    /* 回看上一题 */
    peeking: false,
    canPeek: false,
    peekTip: '',
    /* AI */
    aiEnabled: false,
    aiText: '',
    aiCached: false,
    aiBusy: false,
    aiError: '',
  },

  /** 页面实例私有状态（不进 data，避免无谓的渲染开销） */
  view: null as MergedView | null,
  queue: null as PracticeQueue | null,
  /** 取某题最新进度的统一入口（合并 id -> 真实题库进度），队列与概览数字共用 */
  progressOf: null as ((id: string) => QProgress | undefined) | null,
  /** 本次出题的显示形态（选项顺序 + 字母映射），每次出题都会重建 */
  display: null as DisplayQuestion | null,
  startedAt: 0,
  currentId: '',
  /** 当前题的展示状态与已作答状态 */
  current: emptySnapshot(),
  /** 上一道「已作答」的题，只能回看这一道 */
  last: null as QSnapshot | null,
  /** 当前题作答时选中的原始字母，供 AI 讲评使用 */
  lastChosenOrigin: [] as string[],

  onShow() {
    try {
      const pending = wx.getStorageSync(MODE_KEY);
      if (pending) {
        wx.removeStorageSync(MODE_KEY);
        this.startSession(String(pending));
      } else if (!this.data.ready) {
        this.startSession('normal');
      }
      if (this.data.fatal) this.setData({ fatal: '' });
    } catch (e) {
      this.setData({ fatal: String((e && (e as Error).message) || e) });
    }
  },

  startSession(mode: string) {
    // 启用中的多个题库在这里合并成一份题目集合，题目 id 形如 "hcia-01#q1a2b3c4d5"
    const view = getMergedView();
    if (!view.questions.length) {
      this.setData({
        ready: true,
        empty: true,
        emptyText: '还没有启用的题库\n去「题库」页导入或启用一个题库',
        optionList: [],
      });
      return;
    }
    const settings = getSettings();

    // 取最新进度的统一入口：队列和页面上的概览数字都走它，避免两处口径不一致
    const progressOf = (id: string): QProgress | undefined => {
      const { bankId, qid } = splitKey(id);
      return bankId ? getProgress(bankId)[qid] : undefined;
    };

    const queue = new PracticeQueue(
      view.questions,
      progressOf,
      { intensity: settings.intensity, order: settings.order, repeatInterval: settings.repeatInterval },
      { onlyWrong: mode === 'wrong' },
    );

    this.view = view;
    this.queue = queue;
    this.progressOf = progressOf;
    // 换模式/换题库就重新开始，上一题回看也随之清空
    this.last = null;

    let modeLabel = '顺序练习';
    if (mode === 'wrong') modeLabel = '错题强化';
    else if (settings.order === 'shuffle') modeLabel = '随机练习';
    modeLabel += ` · ${INTENSITY_LABEL[settings.intensity] || '标准回流'}`;
    if (settings.shuffleOptions !== false) modeLabel += ' · 选项乱序';

    this.setData({
      ready: true,
      empty: false,
      bankName: view.banks.map((b) => b.bank.name).join(' + '),
      total: view.questions.length,
      modeLabel,
      sessionDone: 0,
      sessionRight: 0,
      sessionAccuracy: 0,
      canPeek: false,
      peeking: false,
      aiEnabled: !!getAiSettings().enabled,
      // 新一场开始时先把概览数字刷成当前真实值，避免上一次会话的旧数字停留
      ...this.hudNumbers(),
    });
    this.next();
  },

  /* ------------------------------------------------------------ 出题 */

  next() {
    const queue = this.queue;
    if (!queue) return;

    // 离开当前题时，把它存为「上一题」；只有已作答的题才允许回看
    if (this.current.submitted) this.last = this.current;

    const q = queue.next();
    if (!q) {
      this.setData({
        empty: true,
        emptyText: '错题已全部清空 🎉\n这一轮没有需要强化的题了',
        optionList: [],
        submitted: false,
        stem: '',
      });
      return;
    }

    this.startedAt = Date.now();
    this.currentId = q.id;
    this.lastChosenOrigin = [];
    const { bankId, qid } = splitKey(q.id);
    const p = bankId ? getProgress(bankId)[qid] : undefined;

    // 每次出题都重新决定选项顺序：单选/多选乱序重编号，判断题保持 正确/错误
    const d = buildDisplay(q, getSettings().shuffleOptions !== false);
    this.display = d;

    const cached = getAiAnalysis(q.id);
    this.current = {
      label: `第 ${q.no} 题 · ${typeLabel(q.type)}`,
      stem: q.stem,
      qType: q.type,
      qTypeLabel: typeLabel(q.type),
      chapter: q.chapter || '',
      difficulty: q.difficulty || 0,
      optionList: d.options.map((o) => ({ key: o.key, text: o.text, state: '' })),
      chosen: [],
      submitted: false,
      correct: false,
      // 解析/存疑正文里的字母指代同步改写到本次编号，避免指错选项
      analysis: remapLetters(q.analysis || '', d.letterMap),
      reviewNote: remapLetters(q.reviewNote || '', d.letterMap),
      answerText: displayAnswerText(d),
      chosenText: '',
      fav: !!(p && p.fav),
      srsText: p && p.seen ? `${stageText(p)} · ${dueText(p, Date.now())}` : '新题',
      aiText: cached ? remapLetters(cached.text, d.letterMap) : '',
      aiCached: !!cached,
    };

    this.showSnapshot(this.current, false);
  },

  /** 把某道题的展示状态刷进 data */
  showSnapshot(s: QSnapshot, peeking: boolean) {
    this.setData({
      peeking,
      canPeek: !!this.last,
      peekTip: peeking ? '这是刚才那道题，只能看不能改' : '',
      stem: s.stem,
      qType: s.qType,
      qTypeLabel: s.qTypeLabel,
      chapter: s.chapter,
      difficulty: s.difficulty,
      optionList: s.optionList,
      chosen: s.chosen,
      submitted: s.submitted,
      correct: s.correct,
      analysis: s.analysis,
      reviewNote: s.reviewNote,
      answerText: s.answerText,
      chosenText: s.chosenText,
      fav: s.fav,
      srsText: s.srsText,
      aiText: s.aiText,
      aiCached: s.aiCached,
      aiError: '',
      empty: false,
      selfTags: [
        { key: 'careless', label: '粗心', on: false },
        { key: 'unknown', label: '不会', on: false },
        { key: 'guess', label: '蒙的', on: false },
      ],
      // HUD 数字统一从 hudNumbers 取，保证与首页、统计页同源
      ...this.hudNumbers(),
    });
  },

  /* ------------------------------------------------------ 回看上一题 */

  peekLast() {
    if (!this.last) {
      wx.showToast({ title: '还没有答过的题', icon: 'none' });
      return;
    }
    if (this.data.peeking) return;
    this.showSnapshot(this.last, true);
  },

  backToCurrent() {
    if (!this.data.peeking) return;
    this.showSnapshot(this.current, false);
  },

  /* ------------------------------------------------------------ 统计 */

  /**
   * HUD 上要显示的全部数字。
   *
   * 全局部分（已练 / 已掌握 / 待复习）统一走 overviewCounts，与首页、统计页同源；
   * 本轮部分来自当前队列，是「这一场还排着多少」，与全局数不是一个口径，
   * 所以页面上必须分开标注，不能混在一行里让人以为对不上。
   */
  hudNumbers(): Record<string, number> {
    const view = this.view;
    const of = this.progressOf;
    const queue = this.queue;
    if (!view || !of || !view.questions.length) {
      return { masteryRate: 0, answeredTotal: 0, freshCount: 0, dueCount: 0, roundRemaining: 0, roundDue: 0 };
    }
    const c = overviewCounts(view.questions, of, Date.now());
    const roundDue = queue ? queue.dueCount : 0;
    const roundRemaining = queue ? queue.mainlineRemaining + roundDue + queue.sessionPlanned : 0;
    return {
      masteryRate: c.masteryRate,
      answeredTotal: c.answered,
      freshCount: c.fresh,
      dueCount: c.dueCount,
      roundRemaining,
      roundDue,
    };
  },

  /* ------------------------------------------------------------ 作答 */

  chooseOption(e: any) {
    // 回看模式下只读，防止误改成绩
    if (this.data.peeking) return;
    if (this.data.submitted) return;
    const key = String(e.currentTarget.dataset.key);
    const q = this.currentQuestion();
    if (!q) return;

    if (q.type === 'multiple') {
      const chosen = this.data.chosen.slice();
      const i = chosen.indexOf(key);
      if (i >= 0) chosen.splice(i, 1);
      else chosen.push(key);
      this.applyChosen(chosen);
    } else {
      this.applyChosen([key]);
      this.submit();
    }
  },

  applyChosen(chosen: string[]) {
    const d = this.display;
    if (!d) return;
    const optionList = d.options.map((o) => ({
      key: o.key,
      text: o.text,
      state: chosen.indexOf(o.key) >= 0 ? 'selected' : '',
    }));
    this.current.chosen = chosen;
    this.current.optionList = optionList;
    this.setData({ chosen, optionList });
  },

  currentQuestion(): Question | null {
    const view = this.view;
    if (!view) return null;
    return (view.questions.find((x) => x.id === this.currentId) as Question) || null;
  },

  submit() {
    const q = this.currentQuestion();
    const d = this.display;
    if (!q || !d || this.data.submitted || this.data.peeking) return;
    const chosen = this.data.chosen;
    if (!chosen.length) {
      wx.showToast({ title: '请先选择答案', icon: 'none' });
      return;
    }

    const correct = isDisplayCorrect(d, chosen);
    const durationMs = this.startedAt ? Date.now() - this.startedAt : 0;

    // 记录时换算回「题库 + 原始字母」，这样打乱选项、合并题库都不会影响统计口径
    const { bankId, qid } = splitKey(q.id);
    const chosenOrigin = chosen.map((k) => d.originOf[k] || k);
    this.lastChosenOrigin = chosenOrigin;
    if (bankId) recordAnswer(bankId, qid, chosenOrigin, correct, durationMs);
    if (this.queue) this.queue.recordAnswer(q.id, correct);

    const optionList = d.options.map((o) => {
      let state = '';
      if (d.answerKeys.indexOf(o.key) >= 0) state = 'correct';
      else if (chosen.indexOf(o.key) >= 0) state = 'wrong';
      return { key: o.key, text: o.text, state };
    });

    // 读取刚被调度器推进过的记忆阶段，给用户一个「下次什么时候再见」的反馈
    const p = bankId ? getProgress(bankId)[qid] : undefined;
    this.current.submitted = true;
    this.current.correct = correct;
    this.current.optionList = optionList;
    this.current.chosen = chosen;
    this.current.chosenText = displayChosenText(d, chosen);
    this.current.srsText = p ? `${stageText(p)} · ${dueText(p, Date.now())}` : '';

    const done = this.data.sessionDone + 1;
    const right = this.data.sessionRight + (correct ? 1 : 0);

    this.setData({
      submitted: true,
      correct,
      optionList,
      chosenText: this.current.chosenText,
      srsText: this.current.srsText,
      sessionDone: done,
      sessionRight: right,
      sessionAccuracy: Math.round((right / done) * 100),
      ...this.hudNumbers(),
    });

    if (correct && getSettings().autoNext) {
      setTimeout(() => {
        if (this.data.submitted && !this.data.peeking) this.next();
      }, 700);
    }
  },

  skip() {
    this.next();
  },

  tagSelf(e: any) {
    if (this.data.peeking) return;
    const key = String(e.currentTarget.dataset.key) as SelfTag;
    const { bankId } = splitKey(this.currentId);
    if (!bankId) return;
    tagLastAttempt(bankId, key);
    this.setData({
      selfTags: this.data.selfTags.map((t) => ({ key: t.key, label: t.label, on: t.key === key })),
    });
    wx.showToast({ title: '已记录错因', icon: 'none' });
  },

  toggleFav() {
    if (this.data.peeking) return;
    const { bankId, qid } = splitKey(this.currentId);
    if (!bankId) return;
    const on = toggleFav(bankId, qid);
    this.current.fav = on;
    this.setData({ fav: on });
  },

  /* ------------------------------------------------------------ AI */

  /**
   * 让本机 Ollama 就当前这道题讲一遍。
   * 提示词里给的是**原始**选项字母与答案（题目数据的原生形态），
   * 拿回来的解析再用本次的字母映射改写，这样乱序后也不会指错选项。
   */
  askAnalysis() {
    if (this.data.peeking) return;
    if (this.data.aiBusy) return;
    const q = this.currentQuestion();
    const d = this.display;
    if (!q || !d) return;

    const cfg = getAiSettings();
    if (!cfg.enabled) {
      wx.showToast({ title: '请先在「题库」页开启 AI 解析', icon: 'none' });
      return;
    }

    // 已经有缓存就直接用，不重复打模型
    const cached = getAiAnalysis(q.id);
    if (cached) {
      const text = remapLetters(cached.text, d.letterMap);
      this.current.aiText = text;
      this.current.aiCached = true;
      this.setData({ aiText: text, aiCached: true, aiError: '' });
      return;
    }

    const wrong = this.data.submitted && !this.data.correct;
    const prompt = buildAnalysisPrompt(q, this.lastChosenOrigin, wrong);
    this.setData({ aiBusy: true, aiError: '' });

    askAi(prompt)
      .then((res) => {
        if (!res.ok) {
          this.setData({ aiBusy: false, aiError: res.error });
          return;
        }
        const cleaned = cleanAiText(res.text, ANALYSIS_MAX_CHARS);
        if (!cleaned) {
          this.setData({ aiBusy: false, aiError: '模型返回了空内容，可以再试一次' });
          return;
        }
        setAiAnalysis(q.id, cleaned, cfg.model);
        const text = remapLetters(cleaned, d.letterMap);
        this.current.aiText = text;
        this.current.aiCached = false;
        this.setData({
          aiBusy: false,
          aiText: text,
          aiCached: false,
          aiError: res.truncated ? '' : '',
          srsText: this.current.srsText,
        });
      })
      .catch((e) => {
        this.setData({ aiBusy: false, aiError: String((e && (e as Error).message) || e) });
      });
  },

  copyAi() {
    if (!this.data.aiText) return;
    wx.setClipboardData({
      data: this.data.aiText,
      success: () => wx.showToast({ title: '已复制', icon: 'none' }),
    });
  },

  goBank() {
    wx.switchTab({ url: '/pages/bank/bank' });
  },
});
