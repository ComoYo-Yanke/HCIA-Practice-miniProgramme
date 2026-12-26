import { ImportIssue } from '../../core/import';
import { AiSettings, DEFAULT_AI } from '../../core/schema';
import { overviewCounts } from '../../core/stats';
import { listModels, normalizeBaseUrl } from '../../services/ai';
import {
  deleteImportedBank,
  exportBackup,
  getMergedView,
  getSettings,
  importBankFromPath,
  listBanks,
  listKnown,
  resetProgress,
  restoreBackup,
  saveSettings,
  setBankEnabled,
} from '../../services/db';

interface BankVM {
  id: string;
  name: string;
  subject: string;
  count: number;
  coverage: string;
  builtin: boolean;
  active: boolean;
}

interface IssueVM {
  text: string;
}

const INTENSITIES = [
  { key: 'light', label: '轻度' },
  { key: 'normal', label: '标准' },
  { key: 'strong', label: '强化' },
];

const ORDERS = [
  { key: 'sequence', label: '顺序' },
  { key: 'shuffle', label: '随机' },
];

Page({
  data: {
    fatal: '',
    banks: [] as BankVM[],
    issues: [] as IssueVM[],
    issueTitle: '',
    intensities: INTENSITIES,
    orders: ORDERS,
    intensity: 'normal',
    order: 'sequence',
    autoNext: false,
    shuffleOptions: true,
    dailyNewTarget: 20,
    hasActive: false,
    activeName: '',
    activeCount: 0,
    knownCount: 0,
    masteredCount: 0,
    /* AI 助手 */
    aiEnabled: false,
    aiBaseUrl: '',
    aiModel: '',
    aiBusy: false,
    aiMsg: '',
    aiOk: false,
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
    const settings = getSettings();
    const view = getMergedView();
    const banks: BankVM[] = listBanks().map((b) => ({
      id: b.meta.id,
      name: b.meta.name,
      subject: b.meta.subject || '未分类',
      count: b.meta.questionCount,
      coverage: b.meta.analysisCoverage || '',
      builtin: b.builtin,
      active: b.active,
    }));
    this.setData({
      banks,
      intensity: settings.intensity,
      order: settings.order,
      autoNext: settings.autoNext,
      shuffleOptions: settings.shuffleOptions !== false,
      dailyNewTarget: typeof settings.dailyNewTarget === 'number' ? settings.dailyNewTarget : 0,
      hasActive: view.questions.length > 0,
      activeName: view.banks.map((b) => b.bank.name).join(' + '),
      activeCount: view.questions.length,
      knownCount: listKnown().length,
      masteredCount: overviewCounts(view.questions, (id) => view.progress[id], Date.now()).mastered,
      aiEnabled: settings.ai.enabled,
      aiBaseUrl: settings.ai.baseUrl,
      aiModel: settings.ai.model,
    });
  },

  /* -------------------------------------------------------- AI 助手 */

  patchAi(patch: Partial<AiSettings>) {
    const ai = Object.assign({}, getSettings().ai, patch);
    saveSettings({ ai });
    return ai;
  },

  toggleAi(e: any) {
    const enabled = !!e.detail.value;
    this.patchAi({ enabled });
    this.setData({ aiEnabled: enabled, aiMsg: '' });
  },

  onAiUrlInput(e: any) {
    this.setData({ aiBaseUrl: e.detail.value, aiMsg: '' });
  },

  onAiUrlBlur(e: any) {
    const url = normalizeBaseUrl(String(e.detail.value || ''));
    this.patchAi({ baseUrl: url });
    this.setData({ aiBaseUrl: url });
  },

  onAiModelInput(e: any) {
    this.setData({ aiModel: e.detail.value, aiMsg: '' });
  },

  onAiModelBlur(e: any) {
    const model = String(e.detail.value || '').trim() || DEFAULT_AI.model;
    this.patchAi({ model });
    this.setData({ aiModel: model });
  },

  /** 直接问服务端要模型列表，顺便验证地址通不通 */
  testAi() {
    if (this.data.aiBusy) return;
    const baseUrl = normalizeBaseUrl(this.data.aiBaseUrl);
    const model = String(this.data.aiModel || '').trim() || DEFAULT_AI.model;
    this.patchAi({ baseUrl, model });
    this.setData({ aiBaseUrl: baseUrl, aiModel: model, aiBusy: true, aiMsg: '正在连接…', aiOk: false });

    const started = Date.now();
    listModels({ baseUrl })
      .then((res) => {
        const ms = Date.now() - started;
        if (!res.ok) {
          this.setData({ aiBusy: false, aiOk: false, aiMsg: `连不上：${res.error}` });
          return;
        }
        const has = res.models.indexOf(model) >= 0;
        const head = `${baseUrl} 连接正常（${ms}ms）`;
        const list = res.models.length ? `可用模型：${res.models.join('、')}` : '服务端没有返回模型列表';
        this.setData({
          aiBusy: false,
          aiOk: has,
          aiMsg: has ? `${head}，已找到「${model}」。${list}` : `${head}，但列表里没有「${model}」。${list}`,
        });
      })
      .catch((e) => {
        this.setData({ aiBusy: false, aiOk: false, aiMsg: `连不上：${String((e && (e as Error).message) || e)}` });
      });
  },

  resetAi() {
    this.patchAi({ baseUrl: DEFAULT_AI.baseUrl, model: DEFAULT_AI.model });
    this.setData({ aiBaseUrl: DEFAULT_AI.baseUrl, aiModel: DEFAULT_AI.model, aiMsg: '已恢复默认地址与模型' });
  },

  goMoreBanks() {
    wx.navigateTo({ url: '/pages/more/more' });
  },

  goKnown() {
    wx.navigateTo({ url: '/pages/known/known' });
  },

  /** 去刷题页并切到「已掌握巩固」通道 */
  goMastered() {
    wx.setStorageSync('hcia:pending-mode', 'mastered');
    wx.switchTab({ url: '/pages/practice/practice' });
  },

  /* ------------------------------------------------------------ 题库 */

  /** 启用 / 停用某个题库；可以同时启用多个，刷题与统计会合并 */
  toggleEnable(e: any) {
    const id = String(e.currentTarget.dataset.id);
    const enabled = !!e.detail.value;
    const current = listBanks().filter((b) => b.active).length;
    if (!enabled && current <= 1) {
      wx.showToast({ title: '至少要启用一个题库', icon: 'none' });
      this.refresh();
      return;
    }
    setBankEnabled(id, enabled);
    this.refresh();
  },

  removeBank(e: any) {
    const id = String(e.currentTarget.dataset.id);
    wx.showModal({
      title: '删除导入的题库',
      content: '题库文件和它的做题记录都会被删除，无法恢复。',
      confirmColor: '#e5484d',
      success: (res) => {
        if (!res.confirm) return;
        deleteImportedBank(id);
        this.refresh();
      },
    });
  },

  importBank() {
    wx.chooseMessageFile({
      count: 1,
      type: 'file',
      extension: ['json'],
      success: (res) => {
        const file = res.tempFiles[0];
        if (!file) return;
        const { result, bankId } = importBankFromPath(file.path, file.name || 'imported.json');
        const issues: IssueVM[] = result.issues.slice(0, 30).map((i: ImportIssue) => ({
          text: i.index >= 0 ? `第 ${i.index + 1} 条 · ${i.field}：${i.message}（${i.suggestion}）` : `${i.field}：${i.message}（${i.suggestion}）`,
        }));
        this.setData({
          issues,
          issueTitle: result.ok
            ? `成功导入 ${result.validCount} 题${result.skippedCount > 0 ? `，跳过 ${result.skippedCount} 题` : ''}`
            : '导入失败',
        });
        if (bankId) {
          setBankEnabled(bankId, true);
          this.refresh();
          wx.showToast({ title: `已导入 ${result.validCount} 题`, icon: 'none' });
        } else {
          wx.showToast({ title: '导入失败，请看下方报告', icon: 'none' });
        }
      },
      fail: () => {
        /* 用户取消选择 */
      },
    });
  },

  clearIssues() {
    this.setData({ issues: [], issueTitle: '' });
  },

  /* ------------------------------------------------------------ 设置 */

  pickIntensity(e: any) {
    const key = String(e.currentTarget.dataset.key);
    saveSettings({ intensity: key as any });
    this.setData({ intensity: key });
  },

  pickOrder(e: any) {
    const key = String(e.currentTarget.dataset.key);
    saveSettings({ order: key as any });
    this.setData({ order: key });
  },

  toggleAutoNext(e: any) {
    const value = !!e.detail.value;
    saveSettings({ autoNext: value });
    this.setData({ autoNext: value });
  },

  toggleShuffleOptions(e: any) {
    const value = !!e.detail.value;
    saveSettings({ shuffleOptions: value });
    this.setData({ shuffleOptions: value });
  },

  /** 每日新题目标：0 ~ 200，步进 5；超过 200 就当作「不限制」 */
  patchDailyNewTarget(delta: number) {
    const cur = typeof getSettings().dailyNewTarget === 'number' ? getSettings().dailyNewTarget : 0;
    let next = Math.round((cur + delta) / 5) * 5;
    if (next < 0) next = 0;
    if (next > 200) next = 200;
    saveSettings({ dailyNewTarget: next });
    this.setData({ dailyNewTarget: next });
  },

  decDailyNewTarget() {
    this.patchDailyNewTarget(-5);
  },

  incDailyNewTarget() {
    this.patchDailyNewTarget(5);
  },

  /* ----------------------------------------------------- 备份 / 重置 */

  doExport() {
    const text = exportBackup();
    wx.setClipboardData({
      data: text,
      success: () => {
        wx.showModal({
          title: '备份已复制',
          content: `已把全部做题进度、错题与导入的题库复制到剪贴板（${Math.round(text.length / 1024)} KB）。请粘贴到备忘录或发给自己保存。`,
          showCancel: false,
        });
      },
    });
  },

  doRestore() {
    wx.getClipboardData({
      success: (res) => {
        const r = restoreBackup(String(res.data || ''));
        wx.showModal({ title: r.ok ? '恢复成功' : '恢复失败', content: r.message, showCancel: false });
        if (r.ok) this.refresh();
      },
    });
  },

  doReset() {
    const view = getMergedView();
    if (!view.banks.length) return;
    wx.showModal({
      title: '清空做题记录',
      content: `将清空「${view.banks.map((b) => b.bank.name).join(' + ')}」的正确率、错题本与熟知标记。题库本身不受影响。`,
      confirmColor: '#e5484d',
      success: (res) => {
        if (!res.confirm) return;
        for (const b of view.banks) resetProgress(b.bank.id);
        this.refresh();
        wx.showToast({ title: '已清空', icon: 'none' });
      },
    });
  },
});
