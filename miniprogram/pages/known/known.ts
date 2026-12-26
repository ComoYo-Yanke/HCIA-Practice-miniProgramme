/* 熟知列表：在这里查看 / 移出被标为「熟知」的题（移出后会重新回到练题库） */
import { getMergedView, listKnown, setKnown, splitKey, unmarkKnown } from '../../services/db';
import { overviewCounts } from '../../core/stats';

interface KnownVM {
  id: string;
  no: number;
  typeText: string;
  chapter: string;
  stem: string;
  answerText: string;
  seen: number;
  right: number;
  wrong: number;
  expanded: boolean;
}

Page({
  data: {
    fatal: '',
    hasBank: false,
    bankName: '',
    list: [] as KnownVM[],
    count: 0,
    /** 还会出现在练题里的题数（总数 - 熟知），让用户对「我藏了多少题」有数 */
    practiceTotal: 0,
    total: 0,
    expandedId: '',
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
    const view = getMergedView();
    if (!view.questions.length) {
      this.setData({ hasBank: false, list: [], count: 0, practiceTotal: 0, total: 0 });
      return;
    }

    const items = listKnown();
    const rows: KnownVM[] = items.map((it) => ({
      id: it.key,
      no: it.no,
      typeText: it.typeLabelText,
      chapter: it.chapter || '未分类',
      stem: it.stem,
      answerText: it.answerText,
      seen: it.seen,
      right: it.right,
      wrong: it.wrong,
      expanded: this.data.expandedId === it.key,
    }));

    const counts = overviewCounts(view.questions, (id) => view.progress[id], Date.now());

    this.setData({
      hasBank: true,
      bankName: view.banks.map((b) => b.bank.name).join(' + '),
      list: rows,
      count: rows.length,
      total: counts.total,
      practiceTotal: counts.practiceTotal,
    });
  },

  toggle(e: any) {
    const id = String(e.currentTarget.dataset.id);
    const expandedId = this.data.expandedId === id ? '' : id;
    this.setData({
      expandedId,
      list: this.data.list.map((r) => ({ ...r, expanded: r.id === expandedId })),
    });
  },

  /** 移出熟知：这题会重新回到练题队列（按记忆曲线到期时出现） */
  unmarkOne(e: any) {
    const id = String(e.currentTarget.dataset.id);
    const { bankId, qid } = splitKey(id);
    if (!bankId) return;
    setKnown(bankId, qid, false);
    this.setData({ expandedId: '' });
    this.refresh();
    wx.showToast({ title: '已移出，会按记忆曲线重新排', icon: 'none' });
  },

  /** 全部移出：把整个熟知列表清空 */
  unmarkAll() {
    if (!this.data.list.length) return;
    wx.showModal({
      title: '全部移出熟知',
      content: `这 ${this.data.list.length} 道题都会重新回到练题库，之后照常按记忆曲线出现。`,
      confirmText: '全部移出',
      success: (res) => {
        if (!res.confirm) return;
        const items: { bankId: string; qid: string }[] = [];
        for (const row of this.data.list) {
          const { bankId, qid } = splitKey(row.id);
          if (bankId) items.push({ bankId, qid });
        }
        const n = unmarkKnown(items);
        this.setData({ expandedId: '' });
        this.refresh();
        wx.showToast({ title: `已移出 ${n} 题`, icon: 'none' });
      },
    });
  },

  goPractice() {
    // 从熟知列表「去刷题」也是回到正常刷题，不是巩固通道
    wx.setStorageSync('hcia:pending-mode', 'normal');
    wx.switchTab({ url: '/pages/practice/practice' });
  },

  goBank() {
    wx.switchTab({ url: '/pages/bank/bank' });
  },
});
