import { isMastered, typeLabel } from '../../core/schema';
import { getMergedView, removeFromWrong, splitKey } from '../../services/db';

interface WrongVM {
  id: string;
  no: number;
  typeText: string;
  chapter: string;
  wrong: number;
  stem: string;
  answerText: string;
  analysis: string;
  expanded: boolean;
}

Page({
  data: {
    fatal: '',
    hasBank: false,
    bankName: '',
    list: [] as WrongVM[],
    count: 0,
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
      this.setData({ hasBank: false, list: [], count: 0 });
      return;
    }
    const rows: WrongVM[] = [];
    for (const q of view.questions) {
      const p = view.progress[q.id];
      if (!p || p.wrong <= 0 || isMastered(p)) continue;
      rows.push({
        id: q.id,
        no: q.no,
        typeText: typeLabel(q.type),
        chapter: q.chapter || '未分类',
        wrong: p.wrong,
        stem: q.stem,
        answerText: q.answer
          .map((k) => {
            const o = q.options.find((x) => x.key === k);
            return o ? `${k}. ${o.text}` : k;
          })
          .join('  '),
        analysis: q.analysis || '（本题暂无解析）',
        expanded: this.data.expandedId === q.id,
      });
    }
    rows.sort((a, b) => b.wrong - a.wrong || a.no - b.no);
    this.setData({
      hasBank: true,
      bankName: view.banks.map((b) => b.bank.name).join(' + '),
      list: rows,
      count: rows.length,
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

  removeOne(e: any) {
    const id = String(e.currentTarget.dataset.id);
    wx.showModal({
      title: '移出错题本',
      content: '这题将不再出现在错题强化和回流队列里，作答历史仍保留。',
      success: (res) => {
        if (!res.confirm) return;
        const { bankId, qid } = splitKey(id);
        if (bankId) removeFromWrong(bankId, qid);
        this.setData({ expandedId: '' });
        this.refresh();
      },
    });
  },

  startWrong() {
    wx.setStorageSync('hcia:pending-mode', 'wrong');
    wx.switchTab({ url: '/pages/practice/practice' });
  },

  goBank() {
    wx.switchTab({ url: '/pages/bank/bank' });
  },
});
