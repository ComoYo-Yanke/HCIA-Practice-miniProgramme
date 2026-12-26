# -*- coding: utf-8 -*-
"""生成《题库系统小程序开发实施报告》.docx"""
import os
from docx import Document
from docx.enum.section import WD_SECTION
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH, WD_LINE_SPACING
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

HERE = os.path.dirname(os.path.abspath(__file__))
IMG = os.path.join(HERE, 'img')
OUT = os.path.join(HERE, '题库系统小程序开发实施报告.docx')

BODY_FONT = '宋体'
HEAD_FONT = '微软雅黑'
ACCENT = RGBColor(0x1F, 0x3A, 0x66)


def set_run_font(run, name=BODY_FONT, size=None, bold=None, color=None):
    run.font.name = name
    run._element.rPr.rFonts.set(qn('w:eastAsia'), name)
    if size is not None:
        run.font.size = Pt(size)
    if bold is not None:
        run.font.bold = bold
    if color is not None:
        run.font.color.rgb = color


def style_setup(doc):
    st = doc.styles['Normal']
    st.font.name = BODY_FONT
    st.font.size = Pt(10.5)
    st.element.rPr.rFonts.set(qn('w:eastAsia'), BODY_FONT)
    pf = st.paragraph_format
    pf.line_spacing_rule = WD_LINE_SPACING.MULTIPLE
    pf.line_spacing = 1.45
    pf.space_before = Pt(0)
    pf.space_after = Pt(4)

    for name, size in (('Heading 1', 16), ('Heading 2', 13), ('Heading 3', 11.5)):
        h = doc.styles[name]
        h.font.name = HEAD_FONT
        h.element.rPr.rFonts.set(qn('w:eastAsia'), HEAD_FONT)
        h.font.size = Pt(size)
        h.font.bold = True
        h.font.color.rgb = ACCENT
        h.paragraph_format.space_before = Pt(14 if name == 'Heading 1' else 10)
        h.paragraph_format.space_after = Pt(6)
        h.paragraph_format.line_spacing = 1.3


def page_setup(doc):
    s = doc.sections[0]
    s.page_width = Cm(21.0)
    s.page_height = Cm(29.7)
    s.top_margin = Cm(2.5)
    s.bottom_margin = Cm(2.4)
    s.left_margin = Cm(2.6)
    s.right_margin = Cm(2.6)
    # 页脚页码
    footer = s.footer.paragraphs[0]
    footer.alignment = WD_ALIGN_PARAGRAPH.CENTER
    set_run_font(footer.add_run('第 '), size=9)
    fld_run = footer.add_run()
    set_run_font(fld_run, size=9)
    fld_begin = OxmlElement('w:fldChar')
    fld_begin.set(qn('w:fldCharType'), 'begin')
    instr = OxmlElement('w:instrText')
    instr.set(qn('xml:space'), 'preserve')
    instr.text = ' PAGE '
    fld_end = OxmlElement('w:fldChar')
    fld_end.set(qn('w:fldCharType'), 'end')
    fld_run._r.append(fld_begin)
    fld_run._r.append(instr)
    fld_run._r.append(fld_end)
    set_run_font(footer.add_run(' 页'), size=9)


def no_borders(t):
    tblPr = t._tbl.tblPr
    for old in tblPr.findall(qn('w:tblBorders')):
        tblPr.remove(old)
    borders = OxmlElement('w:tblBorders')
    for edge in ('top', 'left', 'bottom', 'right', 'insideH', 'insideV'):
        e = OxmlElement('w:' + edge)
        e.set(qn('w:val'), 'nil')
        e.set(qn('w:sz'), '0')
        e.set(qn('w:space'), '0')
        borders.append(e)
    tblPr.append(borders)
    for row in t.rows:
        for cell in row.cells:
            tcPr = cell._tc.get_or_add_tcPr()
            tb = OxmlElement('w:tcBorders')
            for edge in ('top', 'left', 'bottom', 'right'):
                e = OxmlElement('w:' + edge)
                e.set(qn('w:val'), 'nil')
                tb.append(e)
            tcPr.append(tb)


def fixed_width(t, widths):
    """锁定列宽，避免 Word/LibreOffice 自动调整。"""
    t.autofit = False
    tblW = t._tbl.tblPr.find(qn('w:tblW'))
    if tblW is not None:
        tblW.set(qn('w:type'), 'dxa')
        tblW.set(qn('w:w'), str(int(round(sum(widths) * 567))))
    for i, w in enumerate(widths):
        t.columns[i].width = Cm(w)
    for row in t.rows:
        for i, w in enumerate(widths):
            row.cells[i].width = Cm(w)


TBLPR_ORDER = [
    'tblStyle', 'tblpPr', 'tblOverlap', 'bidiVisual', 'tblStyleRowBandSize',
    'tblStyleColBandSize', 'tblW', 'jc', 'tblCellSpacing', 'tblInd', 'tblBorders',
    'shd', 'tblLayout', 'tblCellMar', 'tblLook', 'tblCaption', 'tblDescription',
]

TCPR_ORDER = [
    'cnfStyle', 'tcW', 'gridSpan', 'hMerge', 'vMerge', 'tcBorders', 'shd',
    'noWrap', 'tcMar', 'textDirection', 'tcFitText', 'vAlign', 'hideMark',
    'headers', 'cellIns', 'cellDel', 'cellMerge', 'tcPrChange',
]


def _reorder(el, order):
    children = list(el)
    def key(e):
        tag = e.tag.split('}')[-1]
        return order.index(tag) if tag in order else 99
    for e in children:
        el.remove(e)
    for e in sorted(children, key=key):
        el.append(e)


def normalize_tblPr(t):
    """按 OOXML schema 顺序重排 tblPr / tcPr，否则 Word 与 LibreOffice 会忽略乱序的边框设置。"""
    _reorder(t._tbl.tblPr, TBLPR_ORDER)
    for row in t.rows:
        for cell in row.cells:
            _reorder(cell._tc.tcPr, TCPR_ORDER)


def no_split(t):
    for row in t.rows:
        trPr = row._tr.get_or_add_trPr()
        e = OxmlElement('w:cantSplit')
        trPr.append(e)
    normalize_tblPr(t)


def h1(doc, text):
    p = doc.add_heading(text, level=1)
    for r in p.runs:
        set_run_font(r, HEAD_FONT, 16, True, ACCENT)
    return p


def h2(doc, text):
    p = doc.add_heading(text, level=2)
    for r in p.runs:
        set_run_font(r, HEAD_FONT, 13, True, ACCENT)
    return p


def h3(doc, text):
    p = doc.add_heading(text, level=3)
    for r in p.runs:
        set_run_font(r, HEAD_FONT, 11.5, True, ACCENT)
    return p


def para(doc, text, indent=True, size=10.5, space_after=4, bold=False, align=None):
    p = doc.add_paragraph()
    p.paragraph_format.space_after = Pt(space_after)
    if indent:
        p.paragraph_format.first_line_indent = Pt(size * 2)
    if align is not None:
        p.alignment = align
    r = p.add_run(text)
    set_run_font(r, BODY_FONT, size, bold)
    return p


def bullets(doc, items, size=10.5):
    for it in items:
        p = doc.add_paragraph(style='List Bullet')
        p.paragraph_format.space_after = Pt(3)
        p.paragraph_format.left_indent = Cm(0.9)
        r = p.add_run(it)
        set_run_font(r, BODY_FONT, size)


def steps(doc, items, size=10.5):
    for i, it in enumerate(items, 1):
        p = doc.add_paragraph()
        p.paragraph_format.space_after = Pt(3)
        p.paragraph_format.left_indent = Cm(0.9)
        p.paragraph_format.first_line_indent = Cm(-0.5)
        r = p.add_run('（%d）' % i)
        set_run_font(r, BODY_FONT, size, True)
        r2 = p.add_run(it)
        set_run_font(r2, BODY_FONT, size)


def shade(cell, hexcolor):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement('w:shd')
    shd.set(qn('w:val'), 'clear')
    shd.set(qn('w:color'), 'auto')
    shd.set(qn('w:fill'), hexcolor)
    tcPr.append(shd)


def table(doc, headers, rows, widths=None, size=9.5, caption=None):
    if caption:
        cap = doc.add_paragraph()
        cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
        cap.paragraph_format.space_before = Pt(6)
        cap.paragraph_format.space_after = Pt(3)
        set_run_font(cap.add_run(caption), HEAD_FONT, 9, True, ACCENT)
        # 表注放在表上方时不再重复
    t = doc.add_table(rows=1, cols=len(headers))
    t.style = 'Table Grid'
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    hdr = t.rows[0].cells
    for i, htext in enumerate(headers):
        hdr[i].text = ''
        p = hdr[i].paragraphs[0]
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p.paragraph_format.space_after = Pt(2)
        p.paragraph_format.space_before = Pt(2)
        set_run_font(p.add_run(htext), HEAD_FONT, size, True)
        shade(hdr[i], 'E8EEF9')
    for row in rows:
        cells = t.add_row().cells
        for i, val in enumerate(row):
            cells[i].text = ''
            p = cells[i].paragraphs[0]
            p.paragraph_format.space_after = Pt(2)
            p.paragraph_format.space_before = Pt(2)
            if i > 0 and len(str(val)) <= 12:
                p.alignment = WD_ALIGN_PARAGRAPH.CENTER
            set_run_font(p.add_run(str(val)), BODY_FONT, size)
    if widths:
        fixed_width(t, widths)
    no_split(t)
    # 表头跨页重复
    trPr = t.rows[0]._tr.get_or_add_trPr()
    th = OxmlElement('w:tblHeader')
    trPr.append(th)
    doc.add_paragraph().paragraph_format.space_after = Pt(2)
    return t


def figure(doc, name, caption, width_cm=15.2):
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(2)
    p.add_run().add_picture(os.path.join(IMG, name), width=Cm(width_cm))
    cap = doc.add_paragraph()
    cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
    cap.paragraph_format.space_after = Pt(8)
    set_run_font(cap.add_run(caption), HEAD_FONT, 9, True, ACCENT)


def figure_pair(doc, items):
    """两张竖屏设计稿并排，图注合并在下方一行（不用表格，避免 Word 自动补边框）。"""
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(6)
    p.paragraph_format.space_after = Pt(2)
    for i, (name, _cap) in enumerate(items):
        if i:
            p.add_run('      ')
        p.add_run().add_picture(os.path.join(IMG, name), width=Cm(5.2))
    cap = doc.add_paragraph()
    cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
    cap.paragraph_format.space_after = Pt(9)
    for i, (_name, caption) in enumerate(items):
        if i:
            cap.add_run('　　｜　　')
        set_run_font(cap.add_run(caption), HEAD_FONT, 9, True, ACCENT)


def code_block(doc, text):
    """等宽字体 + 浅底 + 细边框，用来放结构树或代码片段。"""
    p = doc.add_paragraph()
    p.paragraph_format.left_indent = Cm(0.15)
    p.paragraph_format.space_before = Pt(4)
    p.paragraph_format.space_after = Pt(9)
    p.paragraph_format.line_spacing = 1.15
    p.paragraph_format.keep_together = True
    pPr = p._p.get_or_add_pPr()
    bdr = OxmlElement('w:pBdr')
    for edge in ('top', 'left', 'bottom', 'right'):
        e = OxmlElement('w:' + edge)
        e.set(qn('w:val'), 'single')
        e.set(qn('w:sz'), '4')
        e.set(qn('w:space'), '6')
        e.set(qn('w:color'), 'E8ECF3')
        bdr.append(e)
    pPr.append(bdr)
    shd = OxmlElement('w:shd')
    shd.set(qn('w:val'), 'clear')
    shd.set(qn('w:fill'), 'F5F7FB')
    pPr.append(shd)
    run = p.add_run(text)
    run.font.size = Pt(8.5)
    run.font.name = 'Consolas'
    rPr = run._r.get_or_add_rPr()
    fonts = rPr.find(qn('w:rFonts'))
    if fonts is None:
        fonts = OxmlElement('w:rFonts')
        rPr.append(fonts)
    fonts.set(qn('w:ascii'), 'Consolas')
    fonts.set(qn('w:hAnsi'), 'Consolas')
    fonts.set(qn('w:eastAsia'), '微软雅黑')


def page_break(doc):
    doc.add_page_break()


# ------------------------------------------------------------------ 封面
def cover(doc):
    for _ in range(3):
        doc.add_paragraph()
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    set_run_font(p.add_run('《行业前沿技术》课程期末考核'), HEAD_FONT, 15, False, ACCENT)

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(18)
    set_run_font(p.add_run('题库系统小程序'), HEAD_FONT, 28, True, ACCENT)

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(6)
    set_run_font(p.add_run('开 发 实 施 报 告'), HEAD_FONT, 20, True, ACCENT)

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.paragraph_format.space_before = Pt(10)
    set_run_font(p.add_run('—— 一款按艾宾浩斯遗忘曲线调度的 HCIA 备考刷题小程序 ——'), BODY_FONT, 11)

    for _ in range(4):
        doc.add_paragraph()

    rows = [
        ('课程名称', '行业前沿技术'),
        ('选题类别', '教育培训类'),
        ('项目名称', '题库系统（HCIA-Practice-miniProgramme）'),
        ('姓名', '__________________'),
        ('学号', '__________________'),
        ('班级', '__________________'),
        ('指导教师', '__________________'),
        ('完成日期', '2026 年 11 月'),
    ]
    t = doc.add_table(rows=0, cols=2)
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    for k, v in rows:
        cells = t.add_row().cells
        cells[0].width = Cm(4.0)
        cells[1].width = Cm(8.6)
        p0 = cells[0].paragraphs[0]
        p0.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        p0.paragraph_format.space_after = Pt(6)
        set_run_font(p0.add_run(k + '：'), HEAD_FONT, 11.5, True)
        p1 = cells[1].paragraphs[0]
        p1.paragraph_format.space_after = Pt(6)
        set_run_font(p1.add_run(v), BODY_FONT, 11.5)
    fixed_width(t, [4.2, 8.4])
    no_split(t)
    page_break(doc)


# ------------------------------------------------------------------ 正文
def chapter1(doc):
    h1(doc, '一、项目概述')

    h2(doc, '1.1 项目名称与定位')
    para(doc, '项目名称：题库系统（HCIA-Practice-miniProgramme）。选题类别：教育培训类。'
              '这是一款面向 HCIA 认证备考的微信小程序，把「刷题 → 判分 → 复盘 → 再练」做成一个闭环，'
              '核心解决三件事：题库归自己所有、刷题顺序交给记忆曲线、复盘交给数据。')

    h2(doc, '1.2 开发目的')
    para(doc, '备考 HCIA 时使用官方刷题系统，遇到四个绕不过去的问题：')
    bullets(doc, [
        '没有错题整理：做错就过去了，不单独抽出，也不重新出现，错了还是错。',
        '没有数据分析：只知道错了，不知道错在哪一章、哪一类题、哪个干扰项一直在骗你。',
        '题库拿不出来：题目和答案锁在系统里，不能导进自己的工具，也不能离线练。',
        '刷题顺序不合理：要么从头到尾线性刷，学过的不复习；要么纯随机，没学的反复刷。',
    ])
    para(doc, '因此本项目的目标定为：做一个完全离线的个人题库工具。用户可以导入自己的题库，'
              '系统按艾宾浩斯遗忘曲线安排出题，把错题自动回流重练，并用统计图表指出最该补的地方。'
              '整个小程序零后端、零联网依赖，数据只存在手机本地。')

    h2(doc, '1.3 开发与运行环境')
    table(doc,
          ['类别', '名称与版本', '说明'],
          [['操作系统', 'Windows（64 位）', '开发机本地完成'],
           ['开发工具', '微信开发者工具 稳定版 2.01.2510290', '编译、调试、真机预览'],
           ['小程序框架', '微信原生小程序（WebView 渲染）', '不使用 Taro / uni-app 等跨端框架'],
           ['开发语言', 'TypeScript 4.1.2', '由开发者工具内置编译器编译'],
           ['样式语言', 'Sass（SCSS）', '开发者工具 sass 编译插件'],
           ['运行时环境', 'Node.js 24.x', '仅用于题库转换与校验脚本'],
           ['AI 服务', '局域网 Ollama 0.34.2，模型 qwen3:8b', '可选，用于生成题目解析与策略建议'],
           ['测试设备', 'Android / iOS 手机 + 微信客户端', '真机演示与验收']],
          widths=[3.2, 6.6, 6.2], size=9.5, caption='表 1-1  开发与运行环境')
    para(doc, '说明：小程序本身不依赖服务器，所有数据通过 wx.setStorageSync 保存在本地；'
              'AI 功能是可选项，指向局域网内自建的 Ollama 服务，不联网也能正常刷题。')


def chapter2(doc):
    h1(doc, '二、需求分析')

    h2(doc, '2.1 用户与使用场景')
    para(doc, '目标用户是正在备考 HCIA 的个人学习者，典型使用场景有三个：')
    table(doc,
          ['场景', '触发时机', '用户诉求'],
          [['碎片时间刷题', '通勤、课间', '打开就能做，题目难度和顺序不用自己挑'],
           ['集中复习', '考前一到两周', '把到期该复习的题优先过一遍，而不是从头再刷'],
           ['错后复盘', '做完一批题之后', '知道错在哪一章、哪一类题、哪个干扰项，并拿到下一步练法']],
          widths=[3.4, 4.0, 8.6], size=9.5, caption='表 2-1  典型使用场景')

    h2(doc, '2.2 功能需求')
    table(doc,
          ['编号', '功能需求', '优先级', '实现情况'],
          [['F1', '支持单选、多选、判断三种题型的作答与判分', '高', '已实现'],
           ['F2', '题库可导入、可启用停用，多库合并成一个练习池', '高', '已实现'],
           ['F3', '按艾宾浩斯遗忘曲线安排复习，答错的题自动回流', '高', '已实现'],
           ['F4', '错题本：单独抽出强化、可移出、可连续对后出列', '高', '已实现'],
           ['F5', '统计：分题型、分章节、分标签正确率与趋势', '高', '已实现'],
           ['F6', '给出可执行的提升方向，而不是只报数字', '中', '已实现'],
           ['F7', '每次出题打乱选项顺序，防止背 ABCD', '中', '已实现'],
           ['F8', '回看上一题（只读，不改成绩）', '中', '已实现'],
           ['F9', 'AI 生成题目解析与练习策略建议', '中', '已实现（局域网 Ollama）'],
           ['F10', '「获取更多题库」扩库指引与 JSON 模板', '低', '已实现（模板式，不调用模型）'],
           ['F11', '数据备份导出与恢复', '低', '已实现']],
          widths=[1.3, 8.4, 1.9, 4.4], size=9.5, caption='表 2-2  功能需求清单')

    h2(doc, '2.3 非功能需求')
    bullets(doc, [
        '离线可用：除可选的 AI 功能外，全部功能不依赖网络与服务器。',
        '数据安全：作答记录只存本地，可一键导出备份文件，也支持从备份恢复。',
        '稳定性：题库 id 由题型与题干哈希生成，重新导入或合并题库不会打乱已有进度。',
        '可维护性：算法与界面分层，核心逻辑不依赖小程序 API，可在 Node 环境直接跑测试。',
        '视觉一致性：全站使用同一套设计令牌（主色、圆角、间距、字号），页面风格统一。',
    ])

    h2(doc, '2.4 需求与实现的对应说明')
    para(doc, '按考核要求，需求分析中设定的功能均在界面中有对应入口。需要说明的两点：')
    bullets(doc, [
        '数据来源采用静态数据 + 本地模拟：题库以 JSON 形式内置在包里，作答记录写入本地存储，'
        '没有真实服务端，符合「只做前端、数据模拟或静态」的要求。',
        'AI 功能为可选增强：未配置模型地址时页面给出明确提示并可正常跳过，'
        '不影响其余功能的完整使用；配置后调用局域网自建服务，属于真实可用而非界面占位。',
    ])


def chapter3(doc):
    h1(doc, '三、主要功能')

    h2(doc, '3.1 页面结构')
    para(doc, '小程序共 7 个页面：5 个常驻底部 tabBar 页面，2 个二级页面。'
              '页面只负责渲染与事件转发，业务逻辑全部下沉到 core/ 层。')
    table(doc,
          ['页面', '路径', '主要职责'],
          [['首页', 'pages/home/home', '学习仪表盘：总正确率、掌握度、今日进度、到期提醒、今日建议'],
           ['刷题', 'pages/practice/practice', '核心做题页：题干、选项、判分、解析、错因自评、AI 讲解、回看上一题'],
           ['错题', 'pages/wrongbook/wrongbook', '未掌握的错题清单，可展开看解析，可单独抽出强化'],
           ['统计', 'pages/stats/stats', '分题型 / 章节 / 标签正确率、7 天趋势、易混干扰项、AI 策略建议'],
           ['题库', 'pages/bank/bank', '题库启用开关、练习设置、AI 助手配置、备份与重置'],
           ['熟知列表', 'pages/known/known', '二级页：已标为熟知的题目，可逐条或全部移出'],
           ['更多题库', 'pages/more/more', '二级页：扩库指引与题库 JSON 模板']],
          widths=[2.4, 5.4, 8.2], size=9.5, caption='表 3-1  页面结构与职责')

    h2(doc, '3.2 核心功能说明')
    h3(doc, '3.2.1 刷题与判分')
    para(doc, '支持单选、多选、判断三种题型：单选与判断点击即判分，多选需点「确认答案」后统一判定。'
              '判分后立即给出对错、正确答案、你的选择、记忆阶段变化，并展开解析。'
              '答错时可以一键标注错因（粗心 / 不会 / 蒙的），为后续统计区分「该练手稳」还是「该补知识」。')

    h3(doc, '3.2.2 记忆曲线调度')
    para(doc, '每道题带一个记忆阶段，阶段越高说明记得越牢、下次复习间隔越长：'
              '1 天 → 2 天 → 3 天 → 5 天 → 10 天 → 30 天 → 60 天。答对升一档，答错直接打回阶段 0。'
              '出题时由三条队列竞争：本场回炉、跨会话到期、主干新题，并且复习题受比例上限约束，'
              '避免复习洪峰把新题全部挤掉。')

    h3(doc, '3.2.3 错题回流与掌握判定')
    para(doc, '错题在两个时间尺度上自动回来：本场内约 4 题后重新出现（趁热打铁），'
              '以及之后每一次到达复习点时优先于新题出现。连续答对 3 次记为「已掌握」，'
              '从错题本出列，但仍会按记忆曲线低频复习。')

    h3(doc, '3.2.4 统计与提升方向')
    bullets(doc, [
        '分题型、分章节、分标签的正确率，章节取自固定的 11 项词表，保证分组稳定。',
        '最近 7 天趋势：每天做了多少、对了多少。',
        '首次作答正确率：排除「刷第二遍刷熟了」的水分，反映真实掌握起点。',
        '易混干扰项：按选项内容而非字母统计，输出「正确答案是 X，你 40% 选了 Y」。',
        '规则式提升方向：不依赖 AI 也能给出可执行建议（最弱章节、最慢题型、最高频错误选项）。',
    ])

    h3(doc, '3.2.5 题库管理与 AI 辅助')
    para(doc, '题库页可以逐个启用或停用内置题库，多个库会合并成一个练习池，'
              '进度之间互不干扰，停用某个库不会丢数据。练习设置包括复习强度、出题顺序、重复间隔、'
              '每日新题目标、选项乱序、自动下一题。AI 助手区可填写模型服务地址与模型名并测试连接，'
              '用于生成题目解析与统计页的策略建议。')


def chapter4(doc):
    h1(doc, '四、系统流程')

    h2(doc, '4.1 系统总体流程')
    para(doc, '小程序启动后先读取本地题库注册表与用户设置，检查是否存在可用题库；'
              '没有则引导到题库页导入或启用，有则把启用的题库合并成一个练习池，'
              '按记忆曲线构建出题队列，然后进入「取题 → 作答 → 判分 → 更新进度 → 重排复习时间」的循环，'
              '直到本场题目出完。')
    figure(doc, 'fig_flow_system.png', '图 4-1  系统总体运行流程', 15.4)

    h2(doc, '4.2 单题作答与调度流程')
    steps(doc, [
        '调用队列的 next() 取下一题，取题过程中过滤掉已标为熟知、当天已经过关的题目。',
        '渲染题干、选项与题目标签（题型、章节、难度），判断题固定为「正确 / 错误」两项。',
        '用户作答并提交，系统把显示字母换算回原始字母后判定对错。',
        '更新该题的连续答对次数、记忆阶段与下次复习时间，同时写入作答明细。',
        '按回炉计划决定这道题今天是否还要再出现：需要则排入本场预约，不需要则标记为当天过关。',
        '重新计算界面上的本轮题数、正确率、规划剩余、掌握度等数字并刷新界面。',
    ])

    h2(doc, '4.3 数据结构与本地存储')
    para(doc, '数据分为四类：题库（只读静态数据）、题目进度、作答明细、用户设置，'
              '全部通过本地存储键分区保存，互不覆盖。')
    table(doc,
          ['存储键', '内容', '说明'],
          [['hcia:settings:v1', '用户设置', '启用题库、复习强度、顺序、每日新题目标、AI 配置'],
           ['hcia:progress:v1', '题目进度', '以「题库 id#题目 id」为键，记录连续答对、阶段、到期时间'],
           ['hcia:attempts:v1', '作答明细', '保留最近 2000 条，用于趋势、易混选项与错因统计'],
           ['hcia:ai-strategy:v1', 'AI 策略缓存', '按数据指纹缓存，数据没变就不重复请求'],
           ['题库内置包', '题库 JSON', '四个题库随小程序打包，不占用户存储']],
          widths=[4.6, 2.8, 8.6], size=9.5, caption='表 4-1  本地存储结构')
    para(doc, '题目 id 由「题型 + 规范化题干」的哈希值生成，因此题库重新排序、'
              '增删题目或合并题库时，已有进度不会错位到别的题目上，这是整个数据设计的一条底线。')


def chapter5(doc):
    h1(doc, '五、UI 设计')

    h2(doc, '5.1 设计原则与视觉规范')
    para(doc, '界面整体走「浅色卡片 + 单主色」的路线：背景是极浅的冷灰色，内容装在一张张白色圆角卡片里，'
              '用留白和层级区分信息，用颜色只表达语义（对、错、警告）。所有页面共用同一套设计令牌，'
              '避免出现风格割裂。')
    table(doc,
          ['令牌', '取值', '用途'],
          [['主色 primary', '#2F6FED', '导航栏、主按钮、选中态、进度条'],
           ['成功 ok', '#16A34A', '答对、已掌握、熟知'],
           ['危险 bad', '#E5484D', '答错、错题数、移出操作'],
           ['警告 warn', '#F59E0B', '复习提醒、高难度标签'],
           ['正文 / 次要 / 弱化', '#12161F / #5B6577 / #98A2B3', '三级文字层次'],
           ['分割线 / 背景 / 卡片', '#E8ECF3 / #F5F7FB / #FFFFFF', '容器与分隔'],
           ['圆角 radius', '20rpx（约 10px）', '卡片、按钮、标签统一圆角']],
          widths=[4.6, 6.2, 5.2], size=9.5, caption='表 5-1  全局设计令牌')
    bullets(doc, [
        '字号层级：标题 17px、题干 15px、正文 14px、说明 11px，正文行高 1.6 倍，保证长题干可读。',
        '触控尺寸：所有可点区域不小于 44px 高，选项卡片高 50px 以上，避免误触。',
        '状态可辨：选项在未选、已选、正确、错误四种状态下颜色与描边都不同，不只靠颜色区分。',
        '反馈及时：判分、加入熟知、移出已掌握等操作都有即时视觉反馈或二次确认，防止误操作。',
    ])

    h2(doc, '5.2 界面设计图')
    para(doc, '以下四张图按实际页面结构绘制，分别对应首页、刷题页（判分后）、统计页与题库页。')
    figure_pair(doc, [('ui_home.png', '图 5-1  首页 · 学习仪表盘'),
                      ('ui_practice_fb.png', '图 5-2  刷题页 · 判分与解析')])
    para(doc, '首页把「总正确率 + 掌握度」放在最上方作为主指标，下面是四个当日数字，'
              '再用一条醒目的到期提醒把用户推向「开始复习并刷题」。刷题页顶部固定显示当前模式'
              '（顺序刷题 / 错题强化 / 已掌握巩固），让用户随时知道自己在刷什么。', size=10)
    figure_pair(doc, [('ui_stats.png', '图 5-3  统计页 · 分析与建议'),
                      ('ui_bank.png', '图 5-4  题库页 · 管理与设置')])
    para(doc, '统计页先给结论（提升方向）再给明细（分题型、分章节、趋势），避免用户面对一堆数字。'
              '题库页把「启用哪些库」和「怎么练」放在一起，配置完直接回刷题页即可生效。', size=10)

    h2(doc, '5.3 项目结构总览（对应学习通答题框内容）')
    para(doc, '本项目没有独立部署的服务器，因此「后台」体现为小程序内的题库管理与练习设置页面，'
              '「后端」体现为本地存储层与局域网 AI 推理服务。学习通答题框中粘贴的即为下表结构。')
    code_block(doc, '题库系统（HCIA-Practice-miniProgramme）\n'
                    '├─ doc/            项目文档\n'
                    '│   ├─ README.md                        项目说明与八周开发计划\n'
                    '│   ├─ 题库系统小程序开发实施报告.docx   本报告\n'
                    '│   └─ docs/                            界面设计稿与生成脚本\n'
                    '├─ 前台            miniprogram/pages/\n'
                    '│   ├─ home/        首页 · 学习仪表盘\n'
                    '│   ├─ practice/    刷题页 · 答题、判分与解析\n'
                    '│   ├─ wrongbook/   错题本\n'
                    '│   ├─ stats/       学习统计与提升方向\n'
                    '│   ├─ known/       熟知列表\n'
                    '│   └─ more/        题库模板与扩库指南\n'
                    '├─ 后台            内嵌在小程序内的管理功能\n'
                    '│   ├─ pages/bank/  题库启用开关、复习强度、出题顺序\n'
                    '│   ├─ 参数管理     每日新题目标、选项乱序、自动下一题\n'
                    '│   └─ 数据管理     本地备份导出与恢复、进度重置\n'
                    '├─ 后端            无独立服务器\n'
                    '│   ├─ services/db.ts   本地存储读写（wx.storage）\n'
                    '│   └─ services/ai.ts   局域网 Ollama 推理请求\n'
                    '├─ core/           纯算法层，零 wx.* 调用\n'
                    '│   ├─ schema.ts    数据模型与默认设置\n'
                    '│   ├─ srs.ts       艾宾浩斯调度\n'
                    '│   ├─ queue.ts     三队列出题\n'
                    '│   ├─ stats.ts     统计聚合\n'
                    '│   ├─ display.ts   选项乱序与字母重映射\n'
                    '│   └─ ai-prompts.ts 提示词构造\n'
                    '├─ data/banks/     4 个内置题库，共 333 题\n'
                    '└─ tools/          题库解析、校验与回归脚本')


def chapter6(doc):
    h1(doc, '六、关键技术与实现要点')

    h2(doc, '6.1 分层架构')
    para(doc, '整个小程序按三层划分，边界只有一条：只有 services 层允许调用小程序 API。')
    table(doc,
          ['目录', '职责', '约束'],
          [['miniprogram/core/', '题库模型、出题队列、记忆调度、统计聚合、选项乱序、AI 提示词', '零 wx.* 调用，可在 Node 中直接运行'],
           ['miniprogram/services/', '本地存储读写、AI 请求封装', '唯一允许调用 wx.* 的地方'],
           ['miniprogram/pages/', '页面渲染与事件转发', '不写业务算法'],
           ['miniprogram/data/banks/', '内置题库与题库注册表', '由转换脚本自动生成']],
          widths=[5.2, 6.6, 4.2], size=9.5, caption='表 6-1  分层结构')
    para(doc, '这条边界的直接好处是：出题队列、记忆调度、统计聚合这些最容易出错的部分，'
              '可以脱离小程序环境，用 Node 脚本跑成百上千场模拟来验证，而不是靠手点。')

    h2(doc, '6.2 记忆调度算法')
    para(doc, '每道题维护一个记忆阶段 stage（0–6），对应下次复习间隔 STAGE_MINUTES = '
              '[1, 2, 3, 5, 10, 30, 60] 天。答对时 stage 加一（封顶），答错时直接归零、'
              '第二天重新开始。此外每道题还维护本场的回炉计划：新题首次答对要再出现一次，'
              '新题首次答错要追两次，旧题答错只追一次，答对即当天过关。'
              '这套规则的目的是优先保证「能把题库刷完」，而不是让用户一整天都在回炉同一批题。')

    h2(doc, '6.3 选项乱序与解析改写')
    para(doc, '每次出题对单选、多选题做 Fisher–Yates 洗牌，然后重新编号 A/B/C/D 并算出新的正确答案，'
              '判断题不打乱。这里有一个隐蔽的问题：题库解析正文大量用字母指代选项'
              '（例如「选项 A 把它说成回归损失」），一旦乱序，解析就会指错。')
    para(doc, '解决办法是建立「原始字母 → 显示字母」的映射，解析文本按映射逐处改写。'
              '改写只使用前瞻断言、不使用后行断言，因为旧版 iOS 的 JavaScriptCore 遇到后行断言会直接解析失败。'
              '作答记录写库前会换算回原始字母，因此正确率、掌握度、错题回流在乱序前后口径完全一致。')

    h2(doc, '6.4 本地存储与数据迁移')
    para(doc, '所有读写收敛在 services/db.ts 一个文件里，页面与算法层都不直接碰存储。'
              '读取进度时会做一次字段补齐（normalizeProgress），老版本记录缺字段也能平滑升级，'
              '不会因为新增字段就丢掉历史数据。备份导出为 JSON 文件，可重新导入恢复。')

    h2(doc, '6.5 局域网 AI 接入')
    para(doc, 'AI 功能调用局域网自建的 Ollama 服务（默认 qwen3:8b），使用 /api/generate 接口与单段扁平提示词，'
              '关闭流式输出与思考过程，并限制最大输出长度。提示词里明确要求「只能用给定数据里出现过的数字，'
              '不要编造或推算新数字」，避免模型把掌握度 22% 改写成「48 题正确率 22%」这类不存在的信息。'
              '生成结果会做一次清洗（去掉 Markdown 标记、截断到规定字数）。')

    h2(doc, '6.6 题库工具链')
    para(doc, '题库来自四份 txt 文档，共 333 道题。项目配套了一组 Node 脚本，'
              '把「解析 → 切分 → 生成解析 → 合并校验 → 内置安装」做成可重复执行的流水线：')
    table(doc,
          ['步骤', '命令', '产出'],
          [['解析', 'node tools/bank.mjs parse --src xx.txt --id hcia-05', '结构化 JSON 与体检报告'],
           ['切分', 'node tools/bank.mjs split --id hcia-05', '供 AI 生成解析的批次文件'],
           ['合并', 'node tools/bank.mjs merge --id hcia-05', '带严格校验的整库文件'],
           ['内置', 'node tools/bank.mjs install --id hcia-05', '写入小程序并重建题库注册表']],
          widths=[2.0, 9.4, 4.6], size=9.5, caption='表 6-2  题库转换流水线')
    para(doc, '内置题库共 4 个：一号 100 题、二号 120 题、三号 80 题、四号 33 题，'
              '合计 333 题（单选 133、多选 110、判断 90），全部带解析、章节归类与难度评级。')


def chapter7(doc):
    h1(doc, '七、测试与验证')

    h2(doc, '7.1 测试方法')
    para(doc, '测试分四层，前两层是自动化的，后两层在开发者工具与真机上完成：')
    bullets(doc, [
        '类型检查：用开发者工具内置的 TypeScript 编译器对全部源文件做静态检查。',
        '逻辑模拟：把 core/ 层的算法转译到 Node 环境，用模拟考生连刷数十场，验证调度与统计。',
        '数据校验：检查内置题库的题数、答案格式、题型分布、章节取值是否合法。',
        '页面接线检查：静态扫描每个页面的 wxml 事件绑定是否在 ts 中定义，避免点了没反应。',
        '真机验证：在 Android 与 iOS 手机上完整走一遍主流程，检查跳转、渲染与手感。',
    ])

    h2(doc, '7.2 测试结果')
    table(doc,
          ['检查项', '范围', '结果'],
          [['类型检查', '23 个源文件', '0 错误'],
           ['页面接线检查', '7 个页面', '事件绑定完整，无旧接口残留'],
           ['题库数据校验', '4 个题库 / 333 题', '全部通过'],
           ['调度逻辑模拟', '13 组 / 数十项断言', '全部通过'],
           ['真机主流程', '首页 → 刷题 → 判分 → 统计 → 题库', '流程贯通，无阻断性问题']],
          widths=[4.6, 6.0, 5.4], size=9.5, caption='表 7-1  测试结果')
    para(doc, '调度逻辑模拟的重点结论：复习题在实际出题中的占比分别为 27% / 40% / 33%'
              '（对应的上限是 30% / 50% / 70%），说明配额生效且没有过度挤压新题；'
              '答错过的题平均出现次数明显高于全对题，符合「该淡出的淡出、该高频的高频」的预期。')

    h2(doc, '7.3 已知问题')
    bullets(doc, [
        '题库原始文档存在少量缺陷（如选项重复、多个选项都成立、题干与题型不匹配），'
        '项目只做标记、不改题干与答案，在刷题页以「本题答案存疑」的形式提示。',
        '少量题目在四个题库之间重复，目前按原样保留，未做去重。',
        'AI 解析不落盘，同一题连续生成两次会真的请求两次模型，这是「切换题目即清除」的取舍。',
    ])


def chapter8(doc):
    h1(doc, '八、设计总结')

    h2(doc, '8.1 完成情况')
    para(doc, '本项目完成了从题库解析、数据建模、算法设计到界面实现与测试验证的完整流程，'
              '交付一个可以在真机上独立运行的小程序：7 个页面、4 个内置题库共 333 道题，'
              '覆盖单选、多选、判断三种题型，具备记忆曲线调度、错题回流、统计分析、'
              '选项乱序防背题、AI 讲解与策略建议等能力，全部数据本地存储、可备份可恢复。')

    h2(doc, '8.2 主要收获')
    bullets(doc, [
        '学会了用分层约束控制复杂度：把算法关进 core/ 层、禁止调用小程序 API 之后，'
        '最难验证的部分反而变成了最容易验证的部分。',
        '理解了「能用脚本验证的就不要用手点」：调度、乱序、统计这些问题靠肉眼几乎发现不了，'
        '写成模拟断言之后，改动一次跑一遍，返工成本大幅下降。',
        '踩过并解决了几个真实的坑：模块顶层读 wx.env 导致真机白屏、选项乱序后解析字母指错、'
        '旧版 iOS 不支持正则后行断言、多题库合并后进度错位等，这些都是只看教程学不到的。',
        '体会到界面设计的克制：颜色只用来表达语义，信息按「结论在前、明细在后」排列，'
        '比堆视觉元素更有效。',
    ])

    h2(doc, '8.3 不足与改进方向')
    bullets(doc, [
        '暂不支持题目搜索与收藏夹，题量大时定位某道题不方便。',
        '统计维度还可以更细，例如按难度分层统计正确率、按时间段分析学习效率。',
        'AI 解析目前是一次性输出，后续可以做成流式，减少等待时的空窗感。',
        '数据只存在单台设备，换手机需要手动导出再导入，未来可考虑端到端加密的同步方案。',
    ])
    para(doc, '总体而言，这个小程序达到了最初设定的目标：把题库变成自己的，把刷题交给记忆曲线，'
              '把复盘交给数据。它解决的是真实存在的问题，而不是为了完成作业拼凑出来的功能。')


def main():
    doc = Document()
    style_setup(doc)
    page_setup(doc)
    cover(doc)
    chapter1(doc)
    chapter2(doc)
    chapter3(doc)
    chapter4(doc)
    chapter5(doc)
    chapter6(doc)
    chapter7(doc)
    chapter8(doc)
    doc.save(OUT)
    print('saved', OUT)


if __name__ == '__main__':
    main()
