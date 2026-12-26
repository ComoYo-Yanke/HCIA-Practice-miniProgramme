import { STRATEGY_MAX_CHARS, StrategyInput, buildStrategyPrompt, cleanAiText } from '../../core/ai-prompts';
import { buildAdvice, computeStats, overviewCounts, strategyFingerprint, strategyInputOf } from '../../core/stats';
import { askAi, getAiSettings } from '../../services/ai';
import { getAiStrategy, getMergedView, setAiStrategy } from '../../services/db';

interface BarVM {
  label: string;
  accuracy: number;
  sample: number;
  tone: string;
}

interface AdviceVM {
  title: string;
  detail: string;
  tone: string;
}

function tone(acc: number): string {
  if (acc >= 80) return 'ok';
  if (acc >= 60) return 'warn';
  return 'bad';
}

/** 把时间戳格式化成「今天 14:05」这种一眼能读的样子 */
function formatTime(ts: number): string {
  const d = new Date(ts);
  const hh = `${d.getHours()}`.padStart(2, '0');
  const mm = `${d.getMinutes()}`.padStart(2, '0');
  const today = new Date();
  const sameDay = d.getFullYear() === today.getFullYear() && d.getMonth() === today.getMonth() && d.getDate() === today.getDate();
  return sameDay ? `今天 ${hh}:${mm}` : `${d.getMonth() + 1}月${d.getDate()}日 ${hh}:${mm}`;
}

Page({
  data: {
    fatal: '',
    hasBank: false,
    bankName: '',
    answered: 0,
    total: 0,
    accuracy: 0,
    masteryRate: 0,
    avgDurationSec: 0,
    firstTryAccuracy: 0,
    firstTryTotal: 0,
    typeBars: [] as BarVM[],
    chapterBars: [] as BarVM[],
    trendBars: [] as BarVM[],
    confusion: [] as any[],
    topWrong: [] as any[],
    advice: [] as AdviceVM[],
    weakest: null as BarVM | null,
    dueCount: 0,
    /* AI 策略建议 */
    aiEnabled: false,
    aiBusy: false,
    aiText: '',
    aiCached: false,
    aiError: '',
    aiAt: '',
    aiFingerprint: '',
  },

  /** 生成 AI 建议用的事实清单（私有，不进 data） */
  facts: null as StrategyInput | null,

  onShow() {
    try {
      this.refresh();
      if (this.data.fatal) this.setData({ fatal: '' });
    } catch (e) {
      this.setData({ fatal: String((e && (e as Error).message) || e) });
    }
  },

  refresh() {
    const view = getMergedView();
    if (!view.questions.length) {
      this.facts = null;
      this.setData({ hasBank: false, aiText: '', aiCached: false, aiAt: '', aiError: '' });
      return;
    }
    const s = computeStats(view.questions, view.progress, view.attempts);

    const typeBars: BarVM[] = s.byType
      .filter((t) => t.right + t.wrong > 0)
      .map((t) => ({ label: t.label, accuracy: t.accuracy, sample: t.right + t.wrong, tone: tone(t.accuracy) }));

    const chapterBars: BarVM[] = s.byChapter.map((c) => ({
      label: c.key,
      accuracy: c.accuracy,
      sample: c.right + c.wrong,
      tone: tone(c.accuracy),
    }));

    const trendBars: BarVM[] = s.trend.map((t) => ({
      label: t.label,
      accuracy: t.accuracy,
      sample: t.right + t.wrong,
      tone: tone(t.accuracy),
    }));

    const topWrong = s.topWrong.map((x) => ({
      no: x.q.no,
      wrong: x.wrong,
      stem: x.q.stem.length > 42 ? `${x.q.stem.slice(0, 42)}…` : x.q.stem,
    }));

    // 与首页、刷题页同源，避免三处各算一遍导致「待复习」数字对不上
    const counts = overviewCounts(view.questions, (id) => view.progress[id], Date.now());
    const dueCount = counts.dueCount;
    const bankName = view.banks.map((b) => b.bank.name).join(' + ');
    const facts = strategyInputOf(s, bankName, dueCount, view.attempts);
    const fingerprint = strategyFingerprint(facts);
    this.facts = facts;

    // 数据没变就直接用缓存，不再打一次模型
    const cached = getAiStrategy(fingerprint);

    this.setData({
      hasBank: true,
      bankName,
      answered: counts.answered,
      total: counts.total,
      accuracy: s.accuracy,
      masteryRate: counts.masteryRate,
      avgDurationSec: s.avgDurationSec,
      firstTryAccuracy: s.firstTryAccuracy,
      firstTryTotal: s.firstTryTotal,
      typeBars,
      chapterBars,
      trendBars,
      confusion: s.confusion,
      topWrong,
      advice: buildAdvice(s) as AdviceVM[],
      weakest: chapterBars.length ? chapterBars[0] : null,
      dueCount,
      aiEnabled: !!getAiSettings().enabled,
      aiFingerprint: fingerprint,
      aiText: cached ? cached.text : '',
      aiCached: !!cached,
      aiAt: cached ? formatTime(cached.at) : '',
      aiError: '',
    });
  },

  /* ------------------------------------------------------------ AI 策略 */

  /** useCache=false 时强制重新生成（用户点了「重新生成」） */
  askStrategy(force: boolean) {
    if (this.data.aiBusy) return;
    const facts = this.facts;
    if (!facts) return;

    const cfg = getAiSettings();
    if (!cfg.enabled) {
      wx.showToast({ title: '请先在「题库」页开启 AI', icon: 'none' });
      return;
    }

    const fingerprint = this.data.aiFingerprint;
    if (!force) {
      const cached = getAiStrategy(fingerprint);
      if (cached) {
        this.setData({ aiText: cached.text, aiCached: true, aiAt: formatTime(cached.at), aiError: '' });
        return;
      }
    }

    this.setData({ aiBusy: true, aiError: '' });
    askAi(buildStrategyPrompt(facts))
      .then((res) => {
        if (!res.ok) {
          this.setData({ aiBusy: false, aiError: res.error });
          return;
        }
        const cleaned = cleanAiText(res.text, STRATEGY_MAX_CHARS);
        if (!cleaned) {
          this.setData({ aiBusy: false, aiError: '模型返回了空内容，可以再试一次' });
          return;
        }
        setAiStrategy(fingerprint, cleaned, cfg.model);
        this.setData({
          aiBusy: false,
          aiText: cleaned,
          aiCached: false,
          aiAt: formatTime(Date.now()),
          aiError: '',
        });
      })
      .catch((e) => {
        this.setData({ aiBusy: false, aiError: String((e && (e as Error).message) || e) });
      });
  },

  genStrategy() {
    this.askStrategy(false);
  },

  regenStrategy() {
    this.askStrategy(true);
  },

  copyStrategy() {
    if (!this.data.aiText) return;
    wx.setClipboardData({
      data: this.data.aiText,
      success: () => wx.showToast({ title: '已复制', icon: 'none' }),
    });
  },

  goPractice() {
    // 同首页：明确回到「顺序刷题」，别停在上一次的专题场
    wx.setStorageSync('hcia:pending-mode', 'normal');
    wx.switchTab({ url: '/pages/practice/practice' });
  },
});
