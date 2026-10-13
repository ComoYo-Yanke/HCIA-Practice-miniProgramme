/* 「获取更多题库」的本地内容：一份可以照着做的题库扩充实操指南 */

export interface MoreBankItem {
  icon: string;
  title: string;
  desc: string;
  steps: string[];
}

export const MORE_BANKS: MoreBankItem[] = [
  {
    icon: '📘',
    title: '照着官方大纲出题',
    desc: '考试大纲里每一条「掌握 / 熟练」要求，都能直接变成一道题。这是最可靠的扩库方式，而且出的题一定在考纲范围内。',
    steps: [
      '打开华为认证 HCIA-AI 的考试大纲页，把知识点列表复制出来',
      '对每条要求问自己一句可以判断对错的陈述，写成判断题；概念类写成单选',
      '把容易混的两三个概念凑成一道多选',
      '按下面的模板整理成 JSON 文件，用微信发给自己后导入',
    ],
  },
  {
    icon: '📄',
    title: '已有 txt / Word 题库转成 JSON',
    desc: '只要题目是「题号 + 题干 + 选项 + 答案」的规整格式，项目里的转换脚本可以批量处理，不用手工敲 JSON。',
    steps: [
      '把题库另存为 UTF-8 编码的 txt，题号用 1. / 1、 开头，选项用 A B C D',
      '在项目根目录执行：node tools/bank.mjs parse --src 文件名.txt --id my-01 --name 我的题库',
      '看一下 tools/.work/my-01/parse-report.md，确认题量与答案都对上',
      '执行 node tools/bank.mjs install --id my-01，重新编译后小程序里就能看到',
    ],
  },
  {
    icon: '🗂️',
    title: '按章节拆成多个小题库',
    desc: '把一整本大题库拆成若干个小库，只启用当前在学的那一章，练完再开下一章。错题统计也会更聚焦。',
    steps: [
      '在「题库」页用开关决定这一轮要练哪几个库',
      '每一章的题单独存一个 JSON，name 里写上章节名',
      '章节练到掌握度 80% 以上，再打开下一章',
    ],
  },
  {
    icon: '✍️',
    title: '给没有解析的题库补解析',
    desc: '自己整理的题往往没有解析。导入后在刷题页对着题点「AI 解析」，生成的解析会缓存下来，随备份一起导出，下次不用重新生成。',
    steps: [
      '在「题库」页把 AI 解析打开，填好本机模型服务地址',
      '刷到没有解析的题时，点「让本机 AI 讲一遍」',
      '确认讲得对就留着；讲偏了就重新生成一次',
    ],
  },
  {
    icon: '🎯',
    title: '用错题反推要补的知识点',
    desc: '统计页的「最弱章节」和「反复选错的干扰项」直接指出该回去翻教材的哪一段，比继续盲目刷题有效。',
    steps: [
      '每练完 50 题去看一次统计页',
      '正确率明显偏低的章节，回去读教材对应小节',
      '读完再用「错题强化」模式把那批题过一遍',
    ],
  },
];

/** 可以直接复制去改的题库 JSON 模板（覆盖单选、多选、判断三种题型） */
export const BANK_JSON_TEMPLATE = `{
  "bank": {
    "id": "my-bank-01",
    "name": "我的题库",
    "subject": "HCIA-AI"
  },
  "questions": [
    {
      "id": "q001",
      "type": "single",
      "stem": "题干写在这里",
      "options": [
        { "key": "A", "text": "选项 A 的内容" },
        { "key": "B", "text": "选项 B 的内容" },
        { "key": "C", "text": "选项 C 的内容" },
        { "key": "D", "text": "选项 D 的内容" }
      ],
      "answer": ["A"],
      "analysis": "解析可以留空，之后用 AI 补",
      "chapter": "机器学习基础",
      "tags": ["监督学习", "损失函数"],
      "difficulty": 3
    },
    {
      "id": "q002",
      "type": "multiple",
      "stem": "多选题的题干",
      "options": [
        { "key": "A", "text": "选项 A" },
        { "key": "B", "text": "选项 B" },
        { "key": "C", "text": "选项 C" }
      ],
      "answer": ["A", "C"],
      "difficulty": 4
    },
    {
      "id": "q003",
      "type": "judge",
      "stem": "判断题只需要题干和答案",
      "answer": ["T"]
    }
  ]
}`;

/** 字段填写要点，导入失败时最常踩的坑 */
export const TEMPLATE_TIPS: string[] = [
  'answer 永远写成数组：单选是 ["A"]，多选是 ["A","C"]，判断题用 ["T"] 或 ["F"]（也可以写 "对" / "错"）',
  'type 只能是 single / multiple / judge，中文的「单选、多选、判断」也能认',
  '判断题不用写 options，系统会自动补上「正确 / 错误」两个选项',
  'id 不写也行，会自动生成；但自己写的 id 在重排题目后更稳定',
  'chapter 建议从固定词表里挑（AI 概览与发展、机器学习基础、深度学习与神经网络、计算机视觉、自然语言处理与大模型、AI 开发框架、AI 芯片与算力、昇腾 AI 软硬件栈、数据工程与数据处理、算法与数据结构、AI 应用与行业场景），统计页的分组才完整',
  'difficulty 是 1 到 5 的整数，用于标记难度',
];
