# 题库工具链

把 HCIA 的 txt 题库转成小程序可用的 JSON，并补上 AI 解析，最后内置进小程序。

## 一键流程（在项目根目录执行）

假设新题库文件是 `HCIA二号题库1-50.txt`，题库 id 取 `hcia-02`：

```bash
# 1) 解析 txt（会给出体检报告，错误为 0 才继续）
node tools/bank.mjs parse --src "HCIA二号题库1-50.txt" --id hcia-02 --name "HCIA 二号题库" --subject HCIA-AI

# 2) 切成批次，供 AI 生成解析
node tools/bank.mjs split --id hcia-02

# 3) 让 AI 读 tools/.work/hcia-02/slices/batch-*.json，
#    把解析写到 tools/.work/hcia-02/analysis/analysis-*.json
#    （这一步由我来做，会并行派多个 agent，并按批次自检）

# 4) 合并 + 严格校验
node tools/bank.mjs merge --id hcia-02

# 5) 内置进小程序（自动重建题库注册表）
node tools/bank.mjs install --id hcia-02
```

完成后重新编译小程序，新题库就会出现在「题库」页的列表里。

## 已有题库

| id | 名称 | 题数 | 解析 |
|---|---|---|---|
| `hcia-01` | HCIA 一号题库 | 100 | 100/100 |
| `hcia-02` | HCIA 二号题库 | 120 | 120/120 |
| `hcia-03` | HCIA 三号题库 | 80 | 80/80 |
| `hcia-04` | HCIA 四号题库 | 33 | 33/33 |

合计 333 题。

## 中间产物

全部在 `tools/.work/<题库id>/`，不会被打进小程序包：

```
tools/.work/hcia-02/
  parsed.json              结构化题库（解析为空）
  parse-report.md          txt 转换体检报告
  slices/batch-NN.json     分批输入
  analysis/analysis-NN.json AI 生成的解析
  full.json                含解析的成品
  analysis-report.md       解析合并校验报告
```

## txt 格式要求

解析器针对「刷题系统导出的 txt」编写，已覆盖这些写法差异：

- 题号 + `【单选】/【多选】/【判断】` 与题干同行
- 判断题题干另起一行（`61.【判断】` 换行后才是题干）
- 选项同行内联（`A 过采样 B 随机采样 C 随机欠采样 D 重编码`）或每行一个
- `答案：` 与 `参考答案：` 混用
- 判断题答案为 `对` / `错`
- 题干里内嵌多行代码块（以 `x = ...` 这类赋值语句开头，不会被误当成选项）
- 题号前带 Markdown 标题前缀（`### 101.【单选】`）—— 二号题库是这种写法
- 源文件题号乱序 —— 解析后统一按题号排序
- 同一道题重复出现（仅标点不同，如 `?` 与 `？`）—— 按归一化题干去重，并在报告里给警告
- 题号行**不带题型标记**（`### 221`）—— 按答案内容推断题型（对/错 → 判断，多字母 → 多选，否则单选），报告里给 ℹ️ 说明（三号题库 221-230 段）
- 题干与答案被加粗包裹（`**题目**：` / `**答案**：`）—— 自动剥离前缀
- 选项写成 Markdown 列表项（`- A Softmax`）—— 自动识别
- 题干首行误带选项标记（如 `A 企业在某个...`）—— 选项区取「以 A 开头、字母严格递增的最长连续行段」，误入的标记会剥离并在报告里告警（三号题库第 276 题）

若新版 txt 结构不同，`parse` 阶段会报错并给出具体题号与源文件行号，先看报告再决定是否调整解析器。

## 关于解析

- 解析、标签、章节、难度由 AI 生成，**标签词表固定为 11 个章节**（见 `miniprogram/core/schema.ts` 的 `CHAPTERS`），统计页按它分组。改词表要同步改这里和 `tools/bank.mjs` 里的 `CHAPTERS`。
- AI 被要求把官方答案当权威来解释。只有当题干和答案逻辑上确实不自洽时，才会在 `reviewNote` 里记一笔，小程序会在解析区显示「⚠️ 本题答案存疑」。
- `_debug` 溯源字段在 `install` 时自动剔除。

## 体检与辅助脚本

都在项目根目录执行，只读或只写 `tools/.work/`，不会污染小程序包：

| 脚本 | 作用 |
|---|---|
| `node tools/verify-banks.cjs` | **内置题库总检**：逐库核对题数、解析覆盖率、标签/章节/难度合法性、答案键是否越界、选项字母是否连续、是否有 `U+2028` 行分隔符 |
| `node tools/check-cross.cjs` | 跨题库重复题检查（按题干哈希比对，并核对正确答案内容是否冲突） |
| `node tools/list-notes.cjs` | 列出所有带 `reviewNote` 的存疑题目及原因 |
| `node tools/peek.cjs <parsed.json> [题号...]` | 抽样查看某题库的解析结果（题干、选项、答案） |
| `node tools/regress.cjs <旧.json> <新.json>` | 回归对比：改了 `bank.mjs` 解析器后，确认旧题库重解析结果**逐题不变** |
| `node tools/typecheck.cjs` | 用开发者工具自带的 TypeScript 4.1.2 对 `miniprogram/` 做**真实类型检查**（本机没有 node_modules） |
| `node tools/check-wxml.cjs` | **页面接线检查**：页面四件套是否齐全、`bindtap` 等绑定的方法是否真的存在、模板变量是否在 `data` 里声明、有无旧接口残留。这类错误小程序编译期不报，点了没反应，必须静态查出来 |
| `node tools/sim-srs.cjs` | **记忆调度模拟**：把 `core/*.ts` 转成 JS 在 Node 里直接跑，模拟一个会学习的考生连刷 60 场，验证防抖、本场再现、到期排序、复习配额、掌握收敛、出题覆盖、选项乱序安全性、AI 输出清洗等 24 项 |

### 提交前建议跑一遍

```bash
node tools/typecheck.cjs && node tools/check-wxml.cjs && node tools/verify-banks.cjs && node tools/sim-srs.cjs
```

## 代码结构约定

```
miniprogram/
  core/          纯逻辑，零 wx.* 调用，可以用 node tools/sim-srs.cjs 直接跑
    schema.ts      类型、默认设置、章节词表、掌握判定
    srs.ts         艾宾浩斯阶段表与到期计算
    queue.ts       练题队列（本场再现 + 跨会话到期 + 主干三队列）
    stats.ts       统计聚合、提升方向、给 AI 的事实清单
    display.ts     选项乱序与解析字母改写
    import.ts      JSON 题库导入校验
    ai-prompts.ts  AI 提示词与输出清洗
    more-banks.ts  「获取更多题库」页内容
  services/      唯一允许调 wx.* 的层
    db.ts          存储：题库注册表、进度、作答明细、AI 策略缓存、备份恢复
    ai.ts          Ollama 调用（/api/generate、/api/tags）
  pages/         home / practice / wrongbook / stats / bank / more
```

改 `core/` 里的东西务必跑 `tools/sim-srs.cjs`；改 `pages/` 的 wxml 或事件绑定务必跑 `tools/check-wxml.cjs`。

