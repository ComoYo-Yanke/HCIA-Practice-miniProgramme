/* AI 调用层：访问局域网里自建的 Ollama，不经过任何第三方服务 */
import { AiSettings, DEFAULT_AI } from '../core/schema';
import { getSettings } from './db';

export interface AiResult {
  ok: boolean;
  text: string;
  error: string;
  ms: number;
  /** 是否被 maxTokens 截断 */
  truncated: boolean;
}

/** 当前生效的 AI 配置（补齐默认值，兼容旧版本没有 ai 字段的设置） */
export function getAiSettings(): AiSettings {
  const s = getSettings();
  const raw = (s.ai || {}) as Partial<AiSettings>;
  const merged = Object.assign({}, DEFAULT_AI, raw) as AiSettings;
  merged.baseUrl = normalizeBaseUrl(merged.baseUrl);
  return merged;
}

export function normalizeBaseUrl(url: string): string {
  let u = String(url || '').trim();
  if (!u) return DEFAULT_AI.baseUrl;
  if (!/^https?:\/\//i.test(u)) u = `http://${u}`;
  return u.replace(/\/+$/, '');
}

/** 把 wx 的错误码翻译成用户能照着做的提示 */
export function describeAiError(err: any): string {
  const msg = String((err && (err.errMsg || err.message)) || err || '');
  if (/url not in domain list|不在以下 request 合法域名/i.test(msg)) {
    return '请求被域名白名单拦截：开发者工具请在「详情 → 本地设置」勾选「不校验合法域名、web-view、TLS 及 HTTPS 证书」；真机请在右上角菜单打开「调试」后重进。';
  }
  if (/timeout/i.test(msg)) {
    return '请求超时：模型可能正在加载到显存，或手机与电脑不在同一网络。可在下方把超时时间调大后重试。';
  }
  if (/fail|ERR_|refused|unreachable/i.test(msg)) {
    return `连不上模型服务（${msg}）。请依次确认：手机与电脑在同一局域网；Ollama 以 OLLAMA_HOST=0.0.0.0:11434 启动；Windows 防火墙已放行 11434 端口。`;
  }
  return msg || '未知错误';
}

interface RequestOptions {
  url: string;
  method: 'GET' | 'POST';
  data?: any;
  timeout: number;
}

function request(opts: RequestOptions): Promise<{ ok: boolean; statusCode: number; data: any; error: string; ms: number }> {
  const started = Date.now();
  return new Promise((resolve) => {
    try {
      wx.request({
        url: opts.url,
        method: opts.method,
        data: opts.data,
        timeout: opts.timeout,
        header: { 'content-type': 'application/json' },
        success: (res: any) => {
          resolve({ ok: res.statusCode >= 200 && res.statusCode < 300, statusCode: res.statusCode, data: res.data, error: '', ms: Date.now() - started });
        },
        fail: (err: any) => {
          resolve({ ok: false, statusCode: 0, data: null, error: describeAiError(err), ms: Date.now() - started });
        },
      });
    } catch (e) {
      resolve({ ok: false, statusCode: 0, data: null, error: String((e && (e as Error).message) || e), ms: Date.now() - started });
    }
  });
}

/**
 * 向 Ollama 发起一次补全。
 * 走 /api/generate 单段 prompt：实测本机 qwen3:8b 在 /api/chat 的 system 消息下
 * 经常无视指令（输出 Markdown、改写题干），单段 prompt 明显更听话。
 * think:false 关闭思考链，否则输出会被思考过程占满。
 */
export function askAi(prompt: string, overrides?: Partial<AiSettings>): Promise<AiResult> {
  const cfg = Object.assign(getAiSettings(), overrides || {}) as AiSettings;
  const maxTokens = Math.max(32, Math.min(1024, Math.round(cfg.maxTokens || DEFAULT_AI.maxTokens)));
  const url = `${normalizeBaseUrl(cfg.baseUrl)}/api/generate`;
  const body = {
    model: cfg.model || DEFAULT_AI.model,
    prompt,
    stream: false,
    think: false,
    options: {
      num_predict: maxTokens,
      temperature: typeof cfg.temperature === 'number' ? cfg.temperature : DEFAULT_AI.temperature,
      top_p: 0.9,
      repeat_penalty: 1.15,
    },
  };

  return request({ url, method: 'POST', data: body, timeout: cfg.timeoutMs || DEFAULT_AI.timeoutMs }).then((r) => {
    if (!r.ok) {
      const detail = r.data && (r.data.error || r.data.message);
      return { ok: false, text: '', error: r.error || `模型服务返回 ${r.statusCode}${detail ? `：${detail}` : ''}`, ms: r.ms, truncated: false };
    }
    const data = r.data || {};
    const text = typeof data.response === 'string' ? data.response : '';
    if (!text) return { ok: false, text: '', error: '模型没有返回内容', ms: r.ms, truncated: false };
    const done = data.done_reason || '';
    return { ok: true, text, error: '', ms: r.ms, truncated: done === 'length' };
  });
}

/** 读取服务端已安装的模型列表，同时作为连通性自检 */
export function listModels(overrides?: Partial<AiSettings>): Promise<{ ok: boolean; models: string[]; error: string; ms: number }> {
  const cfg = Object.assign(getAiSettings(), overrides || {}) as AiSettings;
  const url = `${normalizeBaseUrl(cfg.baseUrl)}/api/tags`;
  const timeout = Math.min(cfg.timeoutMs || DEFAULT_AI.timeoutMs, 15000);
  return request({ url, method: 'GET', timeout }).then((r) => {
    if (!r.ok) return { ok: false, models: [], error: r.error || `服务返回 ${r.statusCode}`, ms: r.ms };
    const list = (r.data && r.data.models) || [];
    const models: string[] = [];
    for (const m of list) {
      const name = m && (m.name || m.model);
      if (name) models.push(String(name));
    }
    return { ok: true, models, error: '', ms: r.ms };
  });
}

/** 连通性自检：先看模型列表，再真的生成两个字，确保整条链路可用 */
export function testAi(overrides?: Partial<AiSettings>): Promise<{ ok: boolean; message: string }> {
  return listModels(overrides).then((r) => {
    if (!r.ok) return { ok: false, message: r.error };
    if (!r.models.length) return { ok: false, message: '服务可访问，但还没有下载任何模型。请在电脑上执行 ollama pull qwen3:8b' };
    return askAi('只回复两个字：可用', Object.assign({}, overrides, { maxTokens: 24, timeoutMs: 60000 })).then((a) => {
      if (!a.ok) return { ok: false, message: a.error };
      const names = r.models.slice(0, 6).join('、');
      return { ok: true, message: `连接正常（${(a.ms / 1000).toFixed(1)} 秒）。服务端可用模型：${names}` };
    });
  });
}
