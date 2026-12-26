import { buildAdvice, computeStats, overviewCounts } from '../../core/stats';
import { percent } from '../../core/schema';
import { getMergedView, getSettings } from '../../services/db';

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
    knownCount: 0,
    masteredCount: 0,
    dueCount: 0,
    newToday: 0,
    newTarget: 0,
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
      knownCount: counts.knownCount,
      masteredCount: counts.mastered,
      dueCount: counts.dueCount,
      newToday: counts.newToday,
      newTarget: typeof getSettings().dailyNewTarget === 'number' ? getSettings().dailyNewTarget : 0,
      advice: buildAdvice(s).slice(0, 2) as AdviceVM[],
    });
  },

  goPractice() {
    // 明确回到「顺序刷题」：上一步可能停在错题强化 / 已掌握巩固，
    // 不显式指定的话切回来还是那个专题场，用户会以为按钮点错了
    wx.setStorageSync('hcia:pending-mode', 'normal');
    wx.switchTab({ url: '/pages/practice/practice' });
  },

  startWrong() {
    // 让刷题页切到「只练错题」模式
    wx.setStorageSync('hcia:pending-mode', 'wrong');
    wx.switchTab({ url: '/pages/practice/practice' });
  },

  /** 已掌握巩固：把标成熟知/已掌握过的题重新过一遍，答错当场退回规划 */
  startMastered() {
    wx.setStorageSync('hcia:pending-mode', 'mastered');
    wx.switchTab({ url: '/pages/practice/practice' });
  },

  goStats() {
    wx.switchTab({ url: '/pages/stats/stats' });
  },

  goBank() {
    wx.switchTab({ url: '/pages/bank/bank' });
  },

  /** 熟知列表是二级页（不在 tabBar 里），入口在题库页，首页这块数字点一下也能进去 */
  goKnown() {
    wx.navigateTo({ url: '/pages/known/known' });
  },
});
