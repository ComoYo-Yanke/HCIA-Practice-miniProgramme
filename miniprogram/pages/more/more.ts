import { BANK_JSON_TEMPLATE, MORE_BANKS, MoreBankItem, TEMPLATE_TIPS } from '../../core/more-banks';

interface MoreVM extends MoreBankItem {
  open: boolean;
}

Page({
  data: {
    fatal: '',
    items: [] as MoreVM[],
    tips: TEMPLATE_TIPS,
    template: BANK_JSON_TEMPLATE,
    showTemplate: false,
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
    this.setData({
      items: MORE_BANKS.map((it) => Object.assign({ open: false }, it) as MoreVM),
    });
  },

  toggle(e: any) {
    const i = Number(e.currentTarget.dataset.i);
    const key = `items[${i}].open`;
    this.setData({ [key]: !this.data.items[i].open });
  },

  toggleTemplate() {
    this.setData({ showTemplate: !this.data.showTemplate });
  },

  copyTemplate() {
    wx.setClipboardData({
      data: this.data.template,
      success: () => wx.showToast({ title: '模板已复制', icon: 'none' }),
    });
  },

  goBank() {
    wx.switchTab({ url: '/pages/bank/bank' });
  },
});
