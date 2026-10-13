import { buildAdvice, computeStats, overviewCounts } from '../../core/stats';
import { percent } from '../../core/schema';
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

    // 概览数字统一走 overviewCounts：刷题页、统计页取的是同一份口径，
    // 不能在这里再自己写一套循环，否则三个页面的「已掌握/待复习」又会对不上
    const counts = overviewCounts(view.questions, (id) => view.progress[id], Date.now());

    this.setData({
      hasBank: true,
      bankName: view.banks.map((b) => b.bank.name).join(' + '),
      total: counts.total,
      answered: counts.answered,
      accuracy: s.accuracy,
      masteryRate: counts.masteryRate,
      todayDone,
      todayAccuracy: percent(todayRight, todayDone),
      wrongCount: counts.wrongCount,
      favCount: counts.favCount,
      dueCount: counts.dueCount,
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
