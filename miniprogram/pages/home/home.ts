import { buildAdvice, computeStats } from '../../core/stats';
import { isDue } from '../../core/srs';
import { isMastered, percent } from '../../core/schema';
import { getMergedView } from '../../services/db';

interface AdviceVM {
  title: string;
  detail: string;
  tone: string;
}

Page({
  data: {
    fatal: '',
    hasBank: false,
    bankName: '',
    total: 0,
    answered: 0,
    accuracy: 0,
    masteryRate: 0,
    todayDone: 0,
    todayAccuracy: 0,
    wrongCount: 0,
    favCount: 0,
    dueCount: 0,
    advice: [] as AdviceVM[],
  },

  onShow() {
    try {
      this.refresh();
      if (this.data.fatal) this.setData({ fatal: '' });
    } catch (e) {
      this.setData({ fatal: String((e && (e as Error).message) || e) });
    }
  },

  refresh() {
    // 启用中的多个题库合并成一份练习视图
    const view = getMergedView();
    if (!view.questions.length) {
      this.setData({ hasBank: false });
      return;
    }
    const s = computeStats(view.questions, view.progress, view.attempts);

    const dayStart = new Date();
    dayStart.setHours(0, 0, 0, 0);
    const t0 = dayStart.getTime();
    let todayDone = 0;
    let todayRight = 0;
    for (const a of view.attempts) {
      if (a.at >= t0) {
        todayDone += 1;
        if (a.correct) todayRight += 1;
      }
    }

    let wrongCount = 0;
    let favCount = 0;
    let dueCount = 0;
    const now = Date.now();
    for (const key of Object.keys(view.progress)) {
      const p = view.progress[key];
      if (p.wrong > 0 && !isMastered(p)) wrongCount += 1;
      if (p.fav) favCount += 1;
    }
    // 到复习时间的题按题目算，不是按进度条目（没有进度的新题不算到期）
    for (const q of view.questions) {
      if (isDue(view.progress[q.id], now)) dueCount += 1;
    }

    this.setData({
      hasBank: true,
      bankName: view.banks.map((b) => b.bank.name).join(' + '),
      total: s.total,
      answered: s.answered,
      accuracy: s.accuracy,
      masteryRate: s.masteryRate,
      todayDone,
      todayAccuracy: percent(todayRight, todayDone),
      wrongCount,
      favCount,
      dueCount,
      advice: buildAdvice(s).slice(0, 2) as AdviceVM[],
    });
  },

  goPractice() {
    wx.switchTab({ url: '/pages/practice/practice' });
  },

  startWrong() {
    // 让刷题页切到「只练错题」模式
    wx.setStorageSync('hcia:pending-mode', 'wrong');
    wx.switchTab({ url: '/pages/practice/practice' });
  },

  goStats() {
    wx.switchTab({ url: '/pages/stats/stats' });
  },

  goBank() {
    wx.switchTab({ url: '/pages/bank/bank' });
  },
});
