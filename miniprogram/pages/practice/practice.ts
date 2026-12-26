import { ANALYSIS_MAX_CHARS, buildAnalysisPrompt, cleanAiText } from '../../core/ai-prompts';
import { DisplayQuestion, buildDisplay, displayAnswerText, displayChosenText, isDisplayCorrect, remapLetters } from '../../core/display';
import { PracticeQueue } from '../../core/queue';
import { Question, QProgress, SelfTag, isMastered, typeLabel } from '../../core/schema';
import { dueText, stageText } from '../../core/srs';
import { overviewCounts } from '../../core/stats';
import { askAi, getAiSettings } from '../../services/ai';
import {
  MergedView,
  getMergedView,
  getProgress,
  getSettings,
  recordAnswer,
  setKnown,
  demoteMastered,
  splitKey,
  tagLastAttempt,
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
  /** 是否已被标为熟知（标了就不会再出） */
  known: boolean;
  /** 这道题在本次出题时是否算「已掌握」（答错时用来决定要不要给「移出已掌握」） */
  mastered: boolean;
  srsText: string;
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
    known: false,
    mastered: false,
    srsText: '',
  };
}

Page({
  data: {
    fatal: '',
    ready: false,
    empty: false,
    emptyText: '',
    /** 当前场次模式：normal / wrong / mastered，用来给顶部模式标签上色 */
    modeKey: 'normal',
    /** 顶部模式标题，如「错题强化」 */
    modeTitle: '顺序刷题',
    /** 模式标题右边的一句补充（回流强度、选项乱序等） */
    modeHint: '',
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
    known: false,
    /** 当前这道题是否算「已掌握」（答错时给「移出已掌握」按钮） */
    mastered: false,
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
    /** 今天已经学过的新题数（本场开始前的 + 本场新学的） */
    newToday: 0,
    /** 用户设置的「今天最少学多少道新题」，0 表示不限制 */
    newTarget: 0,
    /** 本场还欠着回炉的题数 */
    retryPending: 0,
    /* 回看上一题 */
    peeking: false,
    canPeek: false,
    peekTip: '',
    /* AI。解析不落盘，只活在当前这道题上，切题即清 */
    aiEnabled: false,
    aiText: '',
    aiBusy: false,
    aiError: '',
  },

  /** 页面实例私有状态（不进 data，避免无谓的渲染开销） */
  view: null as MergedView | null,
  queue: null as PracticeQueue | null,
  /** 当前场次模式：normal / wrong / mastered */
  mode: '',
  /** 当前场次的身份串，onShow 时比对，变了就重建队列 */
  sessionKey: '',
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
      // 别的页面点名要刷哪一种（顺序刷题 / 错题强化 / 已掌握巩固）
      const pending = wx.getStorageSync(MODE_KEY);
      if (pending) wx.removeStorageSync(MODE_KEY);

      const mode = pending ? String(pending) : this.mode || 'normal';
      // 身份串里含 mode，所以「模式变了」和「设置/题库变了」是同一条判断
      const stale = this.sessionKeyFor(mode) !== this.sessionKey;
      // 上一场已经结束（错题强化 / 巩固通道都会练完），回到页面就重开一轮
      const finished = !!this.data.ready && !!this.data.empty && !!this.mode;

      // 只有这三种情况才重开一场：第一次进来、设置/题库/模式变了、上一场练完了。
      // 已经开着的同一场直接沿用 —— 否则从首页点「继续刷题」会把进度冲掉。
      if (!this.data.ready || !this.mode || stale || finished) {
        this.startSession(mode);
      }
      if (this.data.fatal) this.setData({ fatal: '' });
    } catch (e) {
      this.setData({ fatal: String((e && (e as Error).message) || e) });
    }
  },

  /**
   * 一场练习的「身份」：模式 + 影响出题的全部设置 + 启用中的题库。
   * 只要这个串没变，就不用重开一场（免得每次切回页面都把进度冲掉）；
   * 变了说明用户改了东西，必须重建队列才生效。
   */
  sessionKeyFor(mode: string): string {
    const s = getSettings();
    let banks = '';
    try {
      banks = getMergedView()
        .banks.map((b) => b.bank.id)
        .join(',');
    } catch (e) {
      banks = '';
    }
    return [
      mode,
      s.intensity,
      s.order,
      s.repeatInterval,
      typeof s.dailyNewTarget === 'number' ? s.dailyNewTarget : 0,
      s.shuffleOptions !== false ? 1 : 0,
      banks,
    ].join('|');
  },

  /** 「本场结束」页上的重开按钮 */
  restart() {
    this.startSession(this.mode || 'normal');
  },

  /** 一场练完时的提示语，按模式区分 */
  emptyTextFor(): string {
    if (this.mode === 'wrong') return '错题已全部清空 🎉\n这一轮没有需要强化的题了';
    if (this.mode === 'mastered') return '已掌握的题都过了一遍 🎉\n答错时点「移出已掌握」的题已经回到规划里';
    return '这一轮没有需要练的题了';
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

    // 记下这一场的身份与模式，onShow 时用来判断「设置变没变、是不是该重开」
    this.mode = mode;
    this.sessionKey = this.sessionKeyFor(mode);

    // 取最新进度的统一入口：队列和页面上的概览数字都走它，避免两处口径不一致
    const progressOf = (id: string): QProgress | undefined => {
      const { bankId, qid } = splitKey(id);
      return bankId ? getProgress(bankId)[qid] : undefined;
    };

    // 今天已经学掉的新题数：决定要不要把「已掌握」的题放回来出
    const newToday = overviewCounts(view.questions, progressOf, Date.now()).newToday;

    const queue = new PracticeQueue(
      view.questions,
      progressOf,
      {
        intensity: settings.intensity,
        order: settings.order,
        repeatInterval: settings.repeatInterval,
        dailyNewTarget: typeof settings.dailyNewTarget === 'number' ? settings.dailyNewTarget : 0,
        newToday,
      },
      { onlyWrong: mode === 'wrong', onlyMastered: mode === 'mastered' },
    );

    this.view = view;
    this.queue = queue;
    this.progressOf = progressOf;
    // 换模式/换题库就重新开始，上一题回看也随之清空
    this.last = null;

    // 顶部模式标识：一眼能看出现在刷的是哪一批题
    let modeTitle = '顺序刷题';
    if (mode === 'wrong') modeTitle = '错题强化';
    else if (mode === 'mastered') modeTitle = '已掌握巩固';
    else if (settings.order === 'shuffle') modeTitle = '随机刷题';

    let modeHint = INTENSITY_LABEL[settings.intensity] || '标准回流';
    if (settings.shuffleOptions !== false) modeHint += ' · 选项乱序';
    if (mode === 'wrong') modeHint += ' · 只出做错过的题';
    else if (mode === 'mastered') modeHint += ' · 只出已掌握的题';

    // 模式也写到导航栏标题上，滑到题卡下方时抬头就能看见
    wx.setNavigationBarTitle({ title: modeTitle });

    this.setData({
      ready: true,
      empty: false,
      bankName: view.banks.map((b) => b.bank.name).join(' + '),
      total: view.questions.length,
      modeKey: mode || 'normal',
      modeTitle,
      modeHint,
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
        emptyText: this.emptyTextFor(),
        optionList: [],
        submitted: false,
        stem: '',
        aiText: '',
        aiError: '',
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
      known: !!(p && p.known),
      mastered: isMastered(p),
      srsText: p && p.seen ? `${stageText(p)} · ${dueText(p, Date.now())}` : '新题',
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
      known: s.known,
      mastered: s.mastered,
      srsText: s.srsText,
      // 每换一道题就把上一题的 AI 解析清掉：解析不保存，也不跟着题目走。
      // aiBusy 也一并复位 —— 上一题的请求即使还在飞，它的结果也已经作废了。
      aiText: '',
      aiBusy: false,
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
      return {
        masteryRate: 0,
        answeredTotal: 0,
        freshCount: 0,
        dueCount: 0,
        roundRemaining: 0,
        roundDue: 0,
        newToday: 0,
        newTarget: 0,
        retryPending: 0,
      };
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
      // 「今天学了几道新题 / 目标几道」——这一行是用户能看见「为什么旧题不再刷屏」的地方
      newToday: queue ? queue.newTodayCount : c.newToday,
      newTarget: typeof getSettings().dailyNewTarget === 'number' ? getSettings().dailyNewTarget : 0,
      retryPending: queue ? queue.retryPending : 0,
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

  /**
   * 把这道题加进「熟知」——之后练题队列不再出它。
   *
   * 只有答对过的题才能标（用户要求「做对一道题才可以加进熟知」）；
   * 已经标过的再点一次就是移出，免得还要专门跑一趟熟知列表。
   */
  markKnown() {
    if (this.data.peeking) return;
    const { bankId, qid } = splitKey(this.currentId);
    if (!bankId) return;

    if (!this.current.known) {
      if (!this.current.submitted) {
        wx.showToast({ title: '先把这道题做完', icon: 'none' });
        return;
      }
      if (!this.current.correct) {
        wx.showToast({ title: '答对之后才能加入熟知', icon: 'none' });
        return;
      }
    }

    const on = setKnown(bankId, qid, !this.current.known);
    this.current.known = on;
    // 队列里也要立刻摘掉：不然本题这一场还会因为已排定的再现再冒出来一次
    if (on && this.queue) this.queue.forget(this.currentId);

    this.setData({ known: on, ...this.hudNumbers() });
    wx.showToast({
      title: on ? '已加入熟知，不会再出' : '已移出熟知，会重新出现',
      icon: 'none',
    });
  },

  /**
   * 「移出已掌握」：答错时**由用户自己决定**要不要把这题退回练题库。
   *
   * 答错本身只是给个提示，绝不自动降级；而且这是会丢掉已有进度的操作，
   * 所以先弹确认，避免误触。
   */
  unmasterCurrent() {
    if (this.data.peeking) return;
    const { bankId, qid } = splitKey(this.currentId);
    if (!bankId) return;
    if (!this.current.mastered) {
      wx.showToast({ title: '这题已经不算已掌握了', icon: 'none' });
      return;
    }

    wx.showModal({
      title: '移出已掌握？',
      content: '这题会退出已掌握，立刻回到练题规划里重新排，熟知标记也一起取消。\n只是答错的话，不移出也可以继续练。',
      confirmText: '移出',
      cancelText: '不移出',
      success: (res) => {
        if (!res.confirm) return;
        if (!demoteMastered(bankId, qid)) {
          wx.showToast({ title: '这道题还没有进度', icon: 'none' });
          return;
        }

        this.current.mastered = false;
        this.current.known = false;
        // 队列缓存了「已掌握」判断，直接摘掉，避免本题这一场又被当成已掌握
        if (this.queue) this.queue.forget(this.currentId);

        this.setData({ mastered: false, known: false, ...this.hudNumbers() });
        wx.showToast({ title: '已移出，这道题回到规划里了', icon: 'none' });
      },
    });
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

    // 不查缓存也不写缓存：解析只在内存里活着，切题就没了，
    // 所以每次点「AI 解析」都是真的打一次模型
    const wrong = this.data.submitted && !this.data.correct;
    const prompt = buildAnalysisPrompt(q, this.lastChosenOrigin, wrong);
    // 记下是给哪道题问的：模型还没回来就换题的话，这次结果直接丢掉
    const askedId = this.currentId;
    this.setData({ aiBusy: true, aiError: '' });

    askAi(prompt)
      .then((res) => {
        if (this.currentId !== askedId) return;
        if (!res.ok) {
          this.setData({ aiBusy: false, aiError: res.error });
          return;
        }
        const cleaned = cleanAiText(res.text, ANALYSIS_MAX_CHARS);
        if (!cleaned) {
          this.setData({ aiBusy: false, aiError: '模型返回了空内容，可以再试一次' });
          return;
        }
        const text = remapLetters(cleaned, d.letterMap);
        this.setData({
          aiBusy: false,
          aiText: text,
          aiError: '',
          srsText: this.current.srsText,
        });
      })
      .catch((e) => {
        if (this.currentId !== askedId) return;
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
