import { dropLegacyAiAnalysis } from './services/db';

App({
  globalData: {},
  onLaunch() {
    // 题库、做题进度、设置均按需从本地存储加载，见 services/db.ts
    // 单题 AI 解析改成不保存了，顺手清掉旧版本留下的缓存
    dropLegacyAiAnalysis();
  },
  // 让真机/模拟器上的脚本错误能在控制台里直接看到，不要静默失败
  onError(err: string) {
    console.error('[题库系统] 未捕获错误：', err);
  },
  onUnhandledRejection(res: any) {
    console.error('[题库系统] 未处理的 Promise 拒绝：', res && res.reason);
  },
});
