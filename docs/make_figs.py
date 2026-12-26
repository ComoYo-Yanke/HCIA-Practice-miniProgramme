# -*- coding: utf-8 -*-
"""生成《题库系统小程序开发实施报告》所需插图：
   - 7 张界面设计稿（按实际 wxml 结构绘制）
   - 2 张系统流程图
   仅依赖 Pillow，输出到 docs/img/。
"""
import math
import os
from PIL import Image, ImageDraw, ImageFont

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, 'img')
os.makedirs(OUT, exist_ok=True)

FONT_REG = r'C:\Windows\Fonts\msyh.ttc'
FONT_BOLD = r'C:\Windows\Fonts\msyhbd.ttc'
if not os.path.exists(FONT_BOLD):
    FONT_BOLD = FONT_REG

S = 2.0
W, H = 750, 1624

PRIMARY = (47, 111, 237)
PRIMARY_DARK = (31, 87, 201)
PRIMARY_SOFT = (232, 240, 255)
OK = (22, 163, 74)
OK_SOFT = (231, 247, 238)
BAD = (229, 72, 77)
BAD_SOFT = (253, 236, 236)
WARN = (245, 158, 11)
WARN_SOFT = (255, 245, 230)
PURPLE = (124, 92, 255)
PURPLE_SOFT = (243, 240, 255)
TEXT = (18, 22, 31)
TEXT2 = (91, 101, 119)
TEXT3 = (152, 162, 179)
LINE = (232, 236, 243)
BG = (245, 247, 251)
CARD = (255, 255, 255)

_fc = {}


def F(size, bold=False):
    key = (round(size * S), bold)
    if key not in _fc:
        _fc[key] = ImageFont.truetype(FONT_BOLD if bold else FONT_REG, key[0])
    return _fc[key]


def tw(s, size, bold=False):
    return F(size, bold).getlength(s) / S


def T(d, x, y, s, size=14, color=TEXT, bold=False, anchor='lt'):
    d.text((x * S, y * S), s, font=F(size, bold), fill=color, anchor=anchor)


def RR(d, x, y, w, h, r=10, fill=CARD, outline=None, width=1):
    d.rounded_rectangle([x * S, y * S, (x + w) * S, (y + h) * S], radius=r * S,
                        fill=fill, outline=outline, width=max(1, int(width * S)))


def wrap(s, size, maxw, bold=False):
    lines, cur = [], ''
    for ch in s:
        if ch == '\n':
            lines.append(cur)
            cur = ''
            continue
        if tw(cur + ch, size, bold) > maxw and cur:
            lines.append(cur)
            cur = ch
        else:
            cur += ch
    if cur:
        lines.append(cur)
    return lines


def para(d, x, y, s, size=14, color=TEXT2, maxw=339, bold=False, lh=1.62):
    for ln in wrap(s, size, maxw, bold):
        T(d, x, y, ln, size, color, bold)
        y += size * lh
    return y


def shadow_card(d, x, y, w, h, r=10):
    RR(d, x, y + 1.5, w, h, r, fill=(236, 239, 246))
    RR(d, x, y, w, h, r, fill=CARD)


# ---------------------------------------------------------------- 小图标
def ic_check(d, cx, cy, color, s=7):
    d.line([(cx - s) * S, cy * S, (cx - s * 0.25) * S, (cy + s * 0.7) * S], fill=color, width=int(1.8 * S))
    d.line([(cx - s * 0.25) * S, (cy + s * 0.7) * S, (cx + s) * S, (cy - s * 0.7) * S], fill=color, width=int(1.8 * S))


def ic_cross(d, cx, cy, color, s=6.5):
    d.line([(cx - s) * S, (cy - s) * S, (cx + s) * S, (cy + s) * S], fill=color, width=int(1.8 * S))
    d.line([(cx - s) * S, (cy + s) * S, (cx + s) * S, (cy - s) * S], fill=color, width=int(1.8 * S))


def ic_clock(d, cx, cy, color, r=6.5):
    d.ellipse([(cx - r) * S, (cy - r) * S, (cx + r) * S, (cy + r) * S], outline=color, width=int(1.7 * S))
    d.line([cx * S, cy * S, cx * S, (cy - r * 0.55) * S], fill=color, width=int(1.5 * S))
    d.line([cx * S, cy * S, (cx + r * 0.45) * S, cy * S], fill=color, width=int(1.5 * S))


def ic_trend(d, cx, cy, color, s=6.5):
    d.line([(cx - s) * S, (cy + s * 0.8) * S, (cx - s * 0.2) * S, cy * S,
            (cx + s * 0.35) * S, (cy + s * 0.35) * S, (cx + s) * S, (cy - s * 0.8) * S],
           fill=color, width=int(1.7 * S), joint='curve')
    d.line([(cx + s * 0.15) * S, (cy - s * 0.8) * S, (cx + s) * S, (cy - s * 0.8) * S], fill=color, width=int(1.7 * S))
    d.line([(cx + s) * S, (cy - s * 0.8) * S, (cx + s) * S, (cy - s * 0.1) * S], fill=color, width=int(1.7 * S))


NAV_H = 88
TAB_H = 55
TABS = ['首页', '刷题', '错题', '统计', '题库']


def screen(title, back=False):
    img = Image.new('RGB', (W, H), BG)
    d = ImageDraw.Draw(img)
    d.rectangle([0, 0, W, NAV_H * S], fill=PRIMARY)
    T(d, 16, 11, '9:41', 12, (255, 255, 255), True)
    for i in range(4):
        hh = 3 + i * 1.6
        x0 = 300 + i * 5.5
        d.rectangle([x0 * S, (26 - hh) * S, (x0 + 3.4) * S, 26 * S], fill=(255, 255, 255))
    T(d, 326, 12, '5G', 10.5, (255, 255, 255))
    d.rounded_rectangle([(348) * S, 15 * S, (363) * S, 26 * S], radius=2 * S,
                        outline=(255, 255, 255), width=int(1.1 * S))
    d.rectangle([(350) * S, 17 * S, (359) * S, 24 * S], fill=(255, 255, 255))
    if back:
        d.line([21 * S, 55 * S, 28 * S, 47.5 * S], fill=(255, 255, 255), width=int(1.7 * S))
        d.line([21 * S, 55 * S, 28 * S, 62.5 * S], fill=(255, 255, 255), width=int(1.7 * S))
    T(d, 187.5, 45, title, 17, (255, 255, 255), True, 'mt')
    return img, d


def tabbar(d, active):
    y0 = 812 - TAB_H
    d.rectangle([0, int(y0 * S), W, H], fill=CARD)
    d.line([0, int(y0 * S), W, int(y0 * S)], fill=LINE, width=int(1 * S))
    for i, name in enumerate(TABS):
        cx = (i + 0.5) * 75
        col = PRIMARY if i == active else TEXT3
        cy = y0 + 16
        if i == 0:      # 首页
            d.line([(cx - 8) * S, (cy + 1) * S, cx * S, (cy - 8) * S], fill=col, width=int(1.8 * S))
            d.line([cx * S, (cy - 8) * S, (cx + 8) * S, (cy + 1) * S], fill=col, width=int(1.8 * S))
            d.rectangle([(cx - 6) * S, (cy + 1) * S, (cx + 6) * S, (cy + 8) * S],
                        outline=col, width=int(1.8 * S))
        elif i == 1:    # 刷题
            d.rounded_rectangle([(cx - 8) * S, (cy - 8) * S, (cx + 8) * S, (cy + 8) * S],
                                radius=3 * S, outline=col, width=int(1.6 * S))
            ic_check(d, cx, cy, col, 5.5)
        elif i == 2:    # 错题
            d.rounded_rectangle([(cx - 8) * S, (cy - 8) * S, (cx + 8) * S, (cy + 8) * S],
                                radius=3 * S, outline=col, width=int(1.6 * S))
            ic_cross(d, cx, cy, col, 4.5)
        elif i == 3:    # 统计
            d.rectangle([(cx - 8) * S, (cy + 1) * S, (cx - 4) * S, (cy + 8) * S], fill=col)
            d.rectangle([(cx - 2) * S, (cy - 4) * S, (cx + 2) * S, (cy + 8) * S], fill=col)
            d.rectangle([(cx + 4) * S, (cy - 8) * S, (cx + 8) * S, (cy + 8) * S], fill=col)
        else:           # 题库
            d.rectangle([(cx - 8) * S, (cy - 8) * S, (cx + 7) * S, (cy + 8) * S],
                        outline=col, width=int(1.6 * S))
            d.line([(cx - 3) * S, (cy - 8) * S, (cx - 3) * S, (cy + 8) * S], fill=col, width=int(1.4 * S))
        T(d, cx, y0 + 34, name, 10, col, i == active, 'mt')


def tag(d, x, y, s, fg=TEXT2, bg=(246, 248, 252), size=10.5):
    w = tw(s, size) + 14
    RR(d, x, y, w, 19, 5, fill=bg)
    T(d, x + 7, y + 4.5, s, size, fg)
    return w


def btn(d, x, y, w, h, s, kind='primary', size=15):
    if kind == 'primary':
        RR(d, x, y, w, h, 9, fill=PRIMARY)
        T(d, x + w / 2, y + h / 2, s, size, (255, 255, 255), True, 'mm')
    elif kind == 'ghost':
        RR(d, x, y, w, h, 9, fill=CARD, outline=PRIMARY, width=1)
        T(d, x + w / 2, y + h / 2, s, size, PRIMARY, False, 'mm')
    elif kind == 'danger':
        RR(d, x, y, w, h, 9, fill=CARD, outline=BAD, width=1)
        T(d, x + w / 2, y + h / 2, s, size, BAD, False, 'mm')


def bar(d, x, y, w, pct, h=6, color=PRIMARY, bgc=(237, 241, 248)):
    RR(d, x, y, w, h, h / 2, fill=bgc)
    if pct > 0:
        RR(d, x, y, max(h, w * pct / 100.0), h, h / 2, fill=color)


def toggle(d, x, y, on=True, w=44, h=26):
    RR(d, x, y, w, h, h / 2, fill=PRIMARY if on else (223, 227, 235))
    cxx = x + w - h / 2 if on else x + h / 2
    d.ellipse([(cxx - 9) * S, (y + 4) * S, (cxx + 9) * S, (y + h - 4) * S], fill=(255, 255, 255))


def hud_block(d, y, mode, hint, extra1, extra2, pct):
    wm = tw(mode, 15, True) + 20
    RR(d, 12, y, wm, 24, 5, fill=PRIMARY_SOFT)
    RR(d, 12, y, 3, 24, 1.5, fill=PRIMARY)
    T(d, 22, y + 4, mode, 15, PRIMARY, True)
    T(d, 12 + wm + 8, y + 5, hint, 11, TEXT3)
    y += 32
    T(d, 12, y, extra1, 11, TEXT3)
    bar(d, 12, y + 18, 351, pct, 6, PRIMARY)
    T(d, 12, y + 30, extra2, 10.5, TEXT3)
    return y + 50


# ---------------------------------------------------------------- 首页
def ui_home():
    img, d = screen('题库系统')
    y = 100
    shadow_card(d, 12, y, 351, 132)
    T(d, 24, y + 16, '78.4', 34, TEXT, True)
    T(d, 24 + tw('78.4', 34, True) + 2, y + 30, '%', 16, TEXT2)
    T(d, 24, y + 62, '总正确率 · 已练 62 / 333 题', 11.5, TEXT2)
    T(d, 296, y + 18, '掌握度', 11, TEXT3, False, 'mt')
    T(d, 296, y + 34, '36.1%', 19, OK, True, 'mt')
    bar(d, 24, y + 84, 327, 36.1, 7, OK)
    T(d, 24, y + 97, '「连续答对 3 次」记为掌握', 10.5, TEXT3)
    T(d, 24, y + 113, '今日新题 14 / 20 · 未达标，已掌握的题暂不出', 10.5, TEXT3)

    y += 144
    for i, (num, lab, col) in enumerate([('18', '今日已练', TEXT), ('83.3%', '今日正确率', TEXT),
                                        ('27', '错题待复习', BAD), ('12', '熟知题目', TEXT)]):
        gx = 12 + (i % 2) * 178.5
        gy = y + (i // 2) * 70
        shadow_card(d, gx, gy, 172.5, 62)
        T(d, gx + 86, gy + 12, num, 20, col, True, 'mt')
        T(d, gx + 86, gy + 40, lab, 11, TEXT2, False, 'mt')

    y += 152
    T(d, 12, y, '开始练习', 13, TEXT2, True)
    y += 26
    shadow_card(d, 12, y, 351, 66)
    ic_clock(d, 33, y + 22, WARN, 7.5)
    T(d, 48, y + 14, '有 18 道题到复习时间了', 14, TEXT, True)
    para(d, 48, y + 36, '按艾宾浩斯曲线排的，现在做记得最牢；答错的题会当场插回来重练。',
         10.5, TEXT2, maxw=300, lh=1.5)
    y += 78
    btn(d, 12, y, 351, 46, '开始复习并刷题', 'primary', 16)
    y += 56
    gw = (351 - 2 * 8) / 3.0
    for i, s in enumerate(['错题强化 27', '已掌握巩固 45', '看数据分析']):
        gx = 12 + i * (gw + 8)
        RR(d, gx, y, gw, 40, 9, fill=CARD, outline=LINE, width=1)
        T(d, gx + gw / 2, y + 20, s, 12, TEXT2, False, 'mm')

    y += 54
    T(d, 12, y, '今日建议', 13, TEXT2, True)
    y += 24
    shadow_card(d, 12, y, 351, 74)
    RR(d, 12, y, 4, 74, 2, fill=BAD)
    T(d, 26, y + 12, '最弱章节 · AI 芯片与算力', 13, BAD, True)
    para(d, 26, y + 34, '该章节 24 题只对了 10 题（41.7%），建议先把「昇腾」相关的 8 道单选题过一遍。',
         11, TEXT2, maxw=320, lh=1.5)
    tabbar(d, 0)
    return img


# ---------------------------------------------------------------- 刷题（作答前）
def ui_practice():
    img, d = screen('顺序刷题')
    y = hud_block(d, 98, '顺序刷题', '标准强度 · 选项乱序',
                  '本轮 12 题 · 正确率 83%',
                  '规划 46 · 已练 62 · 已掌握 36.1% · 待复习 18 · 未学 259', 36.1)
    y += 6
    shadow_card(d, 12, y, 351, 116)
    tx = 24
    for s, fg, bgc in [('多选题', PRIMARY, PRIMARY_SOFT), ('计算机视觉', TEXT2, (246, 248, 252)),
                       ('难度 4', WARN, WARN_SOFT)]:
        tx += tag(d, tx, y + 14, s, fg, bgc) + 6
    para(d, 24, y + 44,
         '下列关于卷积层感受野的说法，正确的有：',
         15.5, TEXT, maxw=327, lh=1.65)
    T(d, 24, y + 78, '多选题：全部选完后点「确认答案」', 10.5, TEXT3)

    y += 128
    opts = [('A', '空洞卷积可以增大感受野而不增加参数量', 'on'),
            ('B', '最大池化会缩小特征图尺寸', 'on'),
            ('C', '卷积核越大，感受野一定越大', 'idle'),
            ('D', '全连接层保留输入的空间结构', 'idle')]
    for k, txt, st in opts:
        h = 52
        if st == 'on':
            RR(d, 12, y, 351, h, 9, fill=PRIMARY_SOFT, outline=PRIMARY, width=1.4)
            RR(d, 22, y + 14, 24, 24, 6, fill=PRIMARY)
            T(d, 34, y + 26, k, 13, (255, 255, 255), True, 'mm')
            T(d, 58, y + 26, txt, 14, PRIMARY_DARK, False, 'lm')
        else:
            RR(d, 12, y, 351, h, 9, fill=CARD, outline=LINE, width=1)
            RR(d, 22, y + 14, 24, 24, 6, fill=(243, 246, 251))
            T(d, 34, y + 26, k, 13, TEXT2, True, 'mm')
            T(d, 58, y + 26, txt, 14, TEXT, False, 'lm')
        y += h + 10
    y += 4
    T(d, 12, y, '已选 2 项，点右上「确认答案」提交', 10.5, TEXT3)
    y += 20
    xb = 12
    for s in ['看上一题', '跳过']:
        wbtn = tw(s, 12.5) + 26
        RR(d, xb, y, wbtn, 34, 8, fill=CARD, outline=LINE, width=1)
        T(d, xb + wbtn / 2, y + 17, s, 12.5, TEXT2, False, 'mm')
        xb += wbtn + 8
    wbtn = tw('确认答案', 13) + 34
    RR(d, 363 - wbtn, y + 6, wbtn, 46, 9, fill=PRIMARY)
    T(d, 363 - wbtn / 2, y + 29, '确认答案', 13, (255, 255, 255), True, 'mm')
    tabbar(d, 1)
    return img


# ---------------------------------------------------------------- 刷题（判分与解析）
def ui_practice_fb():
    img, d = screen('顺序刷题')
    y = hud_block(d, 98, '顺序刷题', '标准强度 · 选项乱序',
                  '本轮 13 题 · 正确率 84.6%',
                  '规划 45 · 已练 63 · 已掌握 37.5% · 待复习 17 · 未学 259', 37.5)
    y += 8

    h = 812 - TAB_H - 16 - y
    shadow_card(d, 12, y, 351, h)
    cy = y + 14
    ic_cross(d, 26, cy + 7, BAD, 6)
    T(d, 38, cy, '答错了', 15.5, BAD, True)
    cy += 26
    T(d, 24, cy, '正确答案：', 12, TEXT2)
    xa = 24 + tw('正确答案：', 12)
    T(d, xa, cy, 'A、B', 12, TEXT, True)
    T(d, xa + tw('A、B', 12) + 20, cy, '你的选择：', 12, TEXT2)
    T(d, xa + tw('A、B', 12) + 20 + tw('你的选择：', 12), cy, 'A、D', 12, BAD, True)

    cy += 26
    ic_trend(d, 25, cy + 6, WARN, 5.5)
    T(d, 38, cy, '记忆阶段 2 → 0，1 天后重新复习', 11.5, TEXT2)

    cy += 34
    RR(d, 24, cy, 327, 1, 0, fill=LINE)
    cy += 12
    T(d, 24, cy + 4, '错因：', 11, TEXT3)
    cx0 = 24 + tw('错因：', 11)
    for i, (s, on) in enumerate([('粗心', False), ('不会', True), ('蒙的', False)]):
        wch = tw(s, 11) + 22
        RR(d, cx0, cy, wch, 24, 12, fill=(232, 240, 255) if on else (245, 247, 251),
           outline=PRIMARY if on else LINE, width=1)
        T(d, cx0 + wch / 2, cy + 12, s, 11, PRIMARY if on else TEXT2, on, 'mm')
        cx0 += wch + 8

    cy += 38
    RR(d, 24, cy, 327, 1, 0, fill=LINE)
    cy += 12
    T(d, 24, cy, '解析', 13, TEXT, True)
    cy += 24
    cy = para(d, 24, cy,
              '空洞卷积（Atrous Convolution）在卷积核元素之间插入空洞，用膨胀率 dilation 控制采样间距，'
              '因此不增加参数就能扩大感受野，选项 A 正确；最大池化会缩小特征图的空间尺寸，B 也正确；'
              '感受野还受网络深度影响，单看卷积核大小不足以下结论，C 错；全连接层会把特征图展平，D 错。',
              11.5, TEXT2, maxw=327, lh=1.62)

    cy += 8
    RR(d, 24, cy, 327, 1, 0, fill=LINE)
    cy += 12
    T(d, 24, cy, 'AI 解析', 13, TEXT, True)
    T(d, 339, cy + 3, '由本机模型生成 · 换题后清除', 10, TEXT3, False, 'rt')
    cy += 24
    body = ('把卷积核想成一张带洞的网：洞越大，一次能罩住的区域越大，但用的格子还是那么多，'
            '所以参数不变、视野变大。C 和 D 是常见陷阱。')
    lines = wrap(body, 11, 311)
    bh = len(lines) * 11 * 1.62 + 14
    RR(d, 24, cy, 327, bh, 8, fill=PURPLE_SOFT)
    RR(d, 24, cy, 3, bh, 1.5, fill=PURPLE)
    yy = cy + 7
    for ln in lines:
        T(d, 34, yy, ln, 11, TEXT2)
        yy += 11 * 1.62
    cy += bh + 8
    RR(d, 24, cy, 44, 24, 6, fill=CARD, outline=LINE, width=1)
    T(d, 46, cy + 12, '复制', 10, TEXT2, False, 'mm')

    cy += 40
    RR(d, 24, cy, 327, 1, 0, fill=LINE)
    cy += 12
    T(d, 24, cy, '知识点： ', 10.5, TEXT3)
    T(d, 24 + tw('知识点： ', 10.5), cy, '卷积神经网络 · 感受野 · 空洞卷积', 10.5, TEXT2)
    tabbar(d, 1)
    return img


# ---------------------------------------------------------------- 错题本
def ui_wrongbook():
    img, d = screen('错题本')
    y = 100
    shadow_card(d, 12, y, 351, 132)
    T(d, 24, y + 12, '27', 30, BAD, True)
    T(d, 24 + tw('27', 30, True) + 6, y + 28, '道错题待复习', 11.5, TEXT2)
    btn(d, 24, y + 54, 327, 42, '开始错题强化', 'primary', 15)
    T(d, 187.5, y + 106, '这些题会在刷题时按「回流强度」随机插回，也可以在这里单独刷', 10, TEXT3, False, 'mt')

    y += 144
    items = [
        ('第 52 题', '多选题', '深度学习与神经网络', '错 3 次',
         '下列关于 Batch Normalization 的说法，正确的有：'),
        ('第 118 题', '单选题', 'AI 芯片与算力', '错 2 次',
         '昇腾 910 主要面向的训练场景是：'),
    ]
    for no, tp, ch, wr, stem in items:
        h = 118
        shadow_card(d, 12, y, 351, h)
        tx = 24
        tx += tag(d, tx, y + 13, no, PRIMARY, PRIMARY_SOFT) + 6
        tx += tag(d, tx, y + 13, tp, TEXT2) + 6
        tag(d, tx, y + 13, ch, TEXT2)
        RR(d, 288, y + 13, 63, 19, 5, fill=BAD_SOFT)
        T(d, 319.5, y + 22.5, wr, 10.5, BAD, True, 'mm')
        para(d, 24, y + 42, stem, 14, TEXT, maxw=327, lh=1.6)
        T(d, 24, y + h - 20, '点击展开答案与解析', 10.5, TEXT3)
        y += h + 12

    shadow_card(d, 12, y, 351, 190)
    tx = 24
    tx += tag(d, tx, y + 13, '第 176 题', PRIMARY, PRIMARY_SOFT) + 6
    tx += tag(d, tx, y + 13, '判断题', TEXT2) + 6
    tag(d, tx, y + 13, '昇腾 AI 软硬件栈', TEXT2)
    RR(d, 300, y + 13, 51, 19, 5, fill=BAD_SOFT)
    T(d, 325.5, y + 22.5, '错 1 次', 10.5, BAD, True, 'mm')
    para(d, 24, y + 42, 'CANN 是昇腾计算语言，向上支撑 MindSpore 等框架。', 14, TEXT, maxw=327, lh=1.6)
    RR(d, 24, y + 74, 327, 1, 0, fill=LINE)
    T(d, 24, y + 84, '正确答案： ', 11.5, TEXT2)
    T(d, 24 + tw('正确答案： ', 11.5), y + 84, '正确', 11.5, TEXT, True)
    T(d, 24, y + 106, '解析', 12, TEXT, True)
    para(d, 24, y + 126, 'CANN 介于芯片与框架之间，属于异构计算架构层，上接 MindSpore / PyTorch，下接算子库与驱动。',
         11.5, TEXT2, maxw=327, lh=1.6)
    RR(d, 24, y + 158, 327, 1, 0, fill=LINE)
    tabbar(d, 2)
    return img


# ---------------------------------------------------------------- 统计
def ui_stats():
    img, d = screen('学习统计')
    y = 98
    vals = [('78.4%', '总正确率', TEXT), ('36.1%', '掌握度', OK),
            ('62', '已练题目', TEXT), ('64.5%', '首次作答正确率', TEXT)]
    for i, (v, lab, col) in enumerate(vals):
        gx = 12 + (i % 2) * 178.5
        gy = y + (i // 2) * 76
        shadow_card(d, gx, gy, 172.5, 68)
        T(d, gx + 86, gy + 14, v, 21, col, True, 'mt')
        T(d, gx + 86, gy + 44, lab, 10.5, TEXT2, False, 'mt')

    y += 164
    shadow_card(d, 12, y, 351, 40)
    ic_clock(d, 26, y + 20, PRIMARY, 7)
    T(d, 40, y + 12, '今天有 18 道题到期，先复习再做新题效果更好', 11.5, PRIMARY)

    y += 54
    T(d, 12, y, '提升方向', 13, TEXT2, True)
    y += 24
    adv = [('最弱章节 · AI 芯片与算力', '41.7%', BAD,
            '该章节 24 题对了 10 题。先把「昇腾 910 / 310」的定位差异弄清楚，这是本章最高频的考点。'),
           ('最慢题型 · 多选题', '32 秒/题', WARN,
            '多选题平均用时明显高于单选，建议先通读全部选项再逐个判断，避免反复推翻。')]
    for title, val, col, detail in adv:
        h = 92
        shadow_card(d, 12, y, 351, h)
        RR(d, 12, y, 4, h, 2, fill=col)
        T(d, 26, y + 12, title, 13, col, True)
        T(d, 351, y + 12, val, 13, col, True, 'rt')
        para(d, 26, y + 36, detail, 11, TEXT2, maxw=310, lh=1.55)
        y += h + 10

    T(d, 12, y + 4, 'AI 策略建议', 13, TEXT2, True)
    y += 28
    shadow_card(d, 12, y, 351, 108)
    T(d, 26, y + 12, '接下来三天的练法', 13, TEXT, True)
    T(d, 339, y + 14, '由本机模型生成', 10, TEXT3, False, 'rt')
    for i, s in enumerate(['1. 先清掉 18 道到期题，正确率低于 60% 的章节当天再补一轮。',
                           '2. 已掌握的 45 题放到最后，别占新题的位置。',
                           '3. 多选题先把四个选项看完再选，避免第一直觉。']):
        para(d, 26, y + 38 + i * 22, s, 10.8, TEXT2, maxw=310, lh=1.4)
    tabbar(d, 3)
    return img


# ---------------------------------------------------------------- 题库
def ui_bank():
    img, d = screen('题库与设置')
    y = 98
    shadow_card(d, 12, y, 351, 62)
    T(d, 24, y + 12, '当前练习池', 10.5, TEXT3)
    T(d, 24, y + 30, '4 个题库 · 333 题', 17, TEXT, True)
    RR(d, 300, y + 18, 51, 26, 13, fill=PRIMARY_SOFT)
    T(d, 325.5, y + 31, '启用中', 10, PRIMARY, True, 'mm')

    y += 76
    T(d, 12, y, '题库列表', 13, TEXT2, True)
    y += 24
    banks = [('HCIA 一号题库', '100 题 · 单选 40 / 多选 31 / 判断 29'),
             ('HCIA 二号题库', '120 题 · 单选 74 / 多选 23 / 判断 23'),
             ('HCIA 三号题库', '80 题 · 单选 11 / 多选 46 / 判断 23')]
    for name, meta in banks:
        shadow_card(d, 12, y, 351, 62)
        T(d, 24, y + 12, name, 14, TEXT, True)
        T(d, 24, y + 34, meta, 10.5, TEXT2)
        toggle(d, 306, y + 17, True)
        y += 70

    shadow_card(d, 12, y, 351, 40)
    T(d, 187.5, y + 20, '+ 获取更多题库（模板与扩库指南）', 11.5, PRIMARY, False, 'mm')

    y += 56
    T(d, 12, y, '练习设置', 13, TEXT2, True)
    y += 24
    card_h = 812 - TAB_H - 14 - y
    shadow_card(d, 12, y, 351, card_h)
    yy = y + 14
    for k, v in [('复习强度', '轻度 / 标准 / 高强度'), ('出题顺序', '顺序 / 乱序'), ('重复间隔', '8 题')]:
        T(d, 24, yy, k, 13, TEXT)
        T(d, 339, yy, v, 12, TEXT2, False, 'rt')
        RR(d, 24, yy + 27, 327, 1, 0, fill=LINE)
        yy += 41

    T(d, 24, yy, '每日新题目标', 13, TEXT)
    RR(d, 246, yy - 6, 26, 26, 7, fill=(243, 246, 251))
    T(d, 259, yy + 7, '−', 14, TEXT2, True, 'mm')
    T(d, 292, yy + 7, '20', 14, TEXT, True, 'mm')
    RR(d, 312, yy - 6, 26, 26, 7, fill=(243, 246, 251))
    T(d, 325, yy + 7, '+', 14, TEXT2, True, 'mm')
    T(d, 24, yy + 26, '学到目标前，已掌握的题不会插进来抢位置', 10, TEXT3)
    RR(d, 24, yy + 48, 327, 1, 0, fill=LINE)
    yy += 62

    T(d, 24, yy, '选项乱序', 13, TEXT)
    T(d, 24, yy + 22, '每次出题打乱并重新编号，防止背 ABCD', 10, TEXT3)
    toggle(d, 306, yy - 4, True)
    RR(d, 24, yy + 48, 327, 1, 0, fill=LINE)
    yy += 62

    T(d, 24, yy, '自动下一题', 13, TEXT)
    T(d, 24, yy + 22, '答对后自动跳到下一题', 10, TEXT3)
    toggle(d, 306, yy - 4, False)
    tabbar(d, 4)
    return img


# ---------------------------------------------------------------- 熟知列表
def ui_known():
    img, d = screen('熟知列表', back=True)
    y = 100
    shadow_card(d, 12, y, 351, 150)
    T(d, 24, y + 10, '12', 30, OK, True)
    T(d, 24 + tw('12', 30, True) + 6, y + 26, '道题已标为熟知 · 4 个题库', 11.5, TEXT2)
    para(d, 24, y + 52, '这些题不会再出现在练题里，只剩 321 / 333 题会出。标熟知的题同时算已掌握，想回头过一遍就去首页点「已掌握巩固」。',
         11, TEXT2, maxw=320, lh=1.55)
    btn(d, 24, y + 106, 327, 38, '全部移出熟知', 'ghost', 13)

    y += 164
    items = [('第 88 题', '单选题', '自然语言处理与大模型', '已熟知', 'B',
              'Transformer 中自注意力的时间复杂度主要取决于：'),
             ('第 203 题', '判断题', '机器学习基础', '已熟知', '正确',
              '过拟合可以通过增加训练数据来缓解。'),
             ('第 271 题', '单选题', '算法与数据结构', '已熟知', 'C',
              '下列排序算法中，平均时间复杂度为 O(n log n) 且稳定的是：')]
    for no, tp, ch, st, ans, stem in items:
        h = 118
        shadow_card(d, 12, y, 351, h)
        tx = 24
        tx += tag(d, tx, y + 13, no, PRIMARY, PRIMARY_SOFT) + 6
        tx += tag(d, tx, y + 13, tp, TEXT2) + 6
        tag(d, tx, y + 13, ch, TEXT2)
        RR(d, 300, y + 13, 51, 19, 5, fill=OK_SOFT)
        T(d, 325.5, y + 22.5, st, 10.5, OK, True, 'mm')
        para(d, 24, y + 42, stem, 13.5, TEXT, maxw=327, lh=1.6)
        T(d, 24, y + 92, '正确答案： ', 11.5, TEXT2)
        xa = 24 + tw('正确答案： ', 11.5)
        T(d, xa, y + 92, ans, 11.5, TEXT, True)
        T(d, xa + tw(ans, 11.5) + 14, y + 92, '做过 4 次 · 对 4 · 错 0', 10.5, TEXT3)
        T(d, 339, y + 92, '点击收起', 10.5, TEXT3, False, 'rt')
        y += h + 12
    tabbar(d, 0)
    return img


# ---------------------------------------------------------------- 更多题库
def ui_more():
    img, d = screen('更多题库', back=True)
    y = 100
    shadow_card(d, 12, y, 351, 76)
    T(d, 24, y + 12, '怎么把题库换成自己的？', 14, TEXT, True)
    para(d, 24, y + 36, '小程序不联网取题，题库以 JSON 形式内置。有两种办法：直接粘贴 JSON 导入，或用附带的转换脚本把 txt 转成内置题库。',
         11, TEXT2, maxw=320, lh=1.55)

    y += 90
    items = [('题库 JSON 模板', '复制这份模板，把题目按格式补进去即可'),
             ('批量导入 JSON', '题库页 → 导入题库 → 选择文件'),
             ('txt 题库转 JSON', '在电脑上运行转换脚本，自动切分与校验'),
             ('补全解析', '让本机模型为每道题生成简短解析'),
             ('导入后自检', '校验题目数量、答案格式、题型分布')]
    for idx, (title, desc) in enumerate(items):
        shadow_card(d, 12, y, 351, 60)
        RR(d, 24, y + 16, 28, 28, 8, fill=PRIMARY_SOFT)
        T(d, 38, y + 30, str(idx + 1), 12, PRIMARY, True, 'mm')
        T(d, 62, y + 12, title, 13.5, TEXT, True)
        T(d, 62, y + 33, desc, 10.5, TEXT2)
        T(d, 345, y + 30, '›', 16, TEXT3, False, 'mm')
        y += 68

    y += 4
    T(d, 12, y, '题库 JSON 结构', 13, TEXT2, True)
    y += 24
    card_h = 812 - TAB_H - 14 - y
    shadow_card(d, 12, y, 351, card_h)
    code = ['{',
            '  "id": "hcia-05",',
            '  "name": "HCIA 五号题库",',
            '  "questions": [',
            '    { "no": 1,',
            '      "type": "single",',
            '      "stem": "题目正文……",',
            '      "options": [',
            '        {"key":"A","text":"选项 A"},',
            '        {"key":"B","text":"选项 B"} ],',
            '      "answer": ["B"],',
            '      "analysis": "解析正文……",',
            '      "chapter": "机器学习基础",',
            '      "tags": ["监督学习"] }',
            '  ]',
            '}']
    ycode = y + 12
    for ln in code:
        T(d, 24, ycode, ln, 9.5, TEXT2)
        ycode += 9.5 * 1.62
    tabbar(d, 4)
    return img


# ---------------------------------------------------------------- 流程图
def draw_arrow(d, pts, color=(120, 132, 152), width=1.4):
    d.line([(x * S, y * S) for (x, y) in pts], fill=color, width=int(width * S), joint='curve')
    (x1, y1), (x2, y2) = pts[-2], pts[-1]
    ang = math.atan2(y2 - y1, x2 - x1)
    L = 7
    for s in (-1, 1):
        d.line([x2 * S, y2 * S,
                (x2 - L * math.cos(ang - s * 0.42)) * S,
                (y2 - L * math.sin(ang - s * 0.42)) * S], fill=color, width=int(width * S))


def draw_boxes(d, boxes):
    for (x, y, bw, bh, txt, kind) in boxes:
        fill, line_c, col = {
            'start': ((232, 240, 255), PRIMARY, PRIMARY_DARK),
            'proc': ((255, 255, 255), (206, 214, 228), TEXT),
            'dec': ((255, 245, 230), WARN, (150, 100, 12)),
            'end': ((231, 247, 238), OK, (12, 106, 50)),
            'note': ((246, 248, 252), (222, 228, 238), TEXT2),
        }[kind]
        RR(d, x, y, bw, bh, 8, fill=fill, outline=line_c, width=1)
        lines = wrap(txt, 11.5, bw - 16)
        total = len(lines) * 11.5 * 1.45
        yy = y + (bh - total) / 2 + 1
        for ln in lines:
            T(d, x + bw / 2, yy, ln, 11.5, col, kind in ('start', 'end'), 'mt')
            yy += 11.5 * 1.45


def label(d, x, y, s):
    wl = tw(s, 9.5) + 9
    RR(d, x - wl / 2, y - 8, wl, 16, 4, fill=(255, 255, 255))
    T(d, x, y, s, 9.5, TEXT2, False, 'mm')


def fig_flow():
    # ---------------- 系统总体流程
    cv_w, cv_h = 900, 700
    img = Image.new('RGB', (int(cv_w * S), int(cv_h * S)), (255, 255, 255))
    d = ImageDraw.Draw(img)
    T(d, cv_w / 2, 18, '图 3-1  系统总体运行流程', 14.5, TEXT, True, 'mt')

    cx = 400
    boxes = [
        (cx - 90, 52, 180, 38, '启动小程序', 'start'),
        (cx - 110, 112, 220, 44, '读取本地题库注册表与用户设置', 'proc'),
        (cx - 90, 178, 180, 40, '是否有可用题库？', 'dec'),
        (40, 178, 175, 40, '显示「去题库管理」空态', 'note'),
        (40, 244, 175, 40, '题库页导入 / 启用题库', 'proc'),
        (cx - 115, 244, 230, 48, '合并启用题库为练习池', 'proc'),
        (cx - 110, 316, 220, 40, '构建三条出题队列', 'proc'),
        (cx - 90, 380, 180, 40, '取下一题并渲染', 'proc'),
        (cx - 100, 444, 200, 40, '作答 → 判分 → 更新进度', 'proc'),
        (cx - 100, 508, 200, 40, '重排下一次复习时间', 'proc'),
        (cx - 90, 572, 180, 40, '本场还出题吗？', 'dec'),
        (30, 566, 190, 52, '显示本场总结\n可「再来一轮」', 'note'),
        (cx - 70, 646, 140, 38, '结束', 'end'),
    ]
    draw_boxes(d, boxes)
    draw_arrow(d, [(cx, 90), (cx, 110)])
    draw_arrow(d, [(cx, 156), (cx, 176)])
    draw_arrow(d, [(cx - 90, 198), (217, 198)])
    label(d, (cx - 90 + 217) / 2, 190, '否')
    draw_arrow(d, [(127, 218), (127, 242)])
    draw_arrow(d, [(215, 264), (cx - 115, 264)])
    label(d, (215 + cx - 115) / 2, 256, '导入完成')
    draw_arrow(d, [(cx, 218), (cx, 242)])
    label(d, cx + 12, 231, '是')
    draw_arrow(d, [(cx, 292), (cx, 314)])
    draw_arrow(d, [(cx, 356), (cx, 378)])
    draw_arrow(d, [(cx, 420), (cx, 442)])
    draw_arrow(d, [(cx, 484), (cx, 506)])
    draw_arrow(d, [(cx, 548), (cx, 570)])
    # 是 → 回到「取下一题」
    draw_arrow(d, [(cx + 90, 592), (760, 592), (760, 400), (cx + 90, 400)])
    label(d, 700, 592, '是')
    # 否 → 本场总结 → 结束
    draw_arrow(d, [(cx - 90, 592), (222, 592)])
    label(d, cx - 120, 584, '否')
    draw_arrow(d, [(125, 618), (125, 665), (cx - 70, 665)])
    img.save(os.path.join(OUT, 'fig_flow_system.png'))
    return

    # ---------------- 单题作答流程
    cv_w, cv_h = 900, 660
    img2 = Image.new('RGB', (int(cv_w * S), int(cv_h * S)), (255, 255, 255))
    d = ImageDraw.Draw(img2)
    T(d, cv_w / 2, 18, '图 3-2  单题作答与回炉调度流程', 14.5, TEXT, True, 'mt')

    cx = 380
    boxes2 = [
        (cx - 100, 52, 200, 38, '调用 next() 取下一题', 'start'),
        (cx - 100, 112, 200, 44, '这道题属于熟知 / 已掌握？', 'dec'),
        (60, 112, 160, 44, '跳过，继续取下一题', 'note'),
        (cx - 90, 178, 180, 40, '渲染题干与选项', 'proc'),
        (cx - 90, 242, 180, 40, '用户作答并提交', 'proc'),
        (cx - 100, 306, 200, 40, '按原始字母判定对错', 'proc'),
        (cx - 115, 370, 230, 52, '更新 streak / stage / dueAt\n与作答明细', 'proc'),
        (cx - 110, 446, 220, 44, '这道题还要在本场回炉吗？', 'dec'),
        (cx - 105, 516, 210, 40, '重新计算界面数字', 'proc'),
        (cx - 70, 584, 140, 38, '结束', 'end'),
        (620, 446, 170, 44, '排入本场回炉计划', 'proc'),
        (620, 516, 170, 40, '间隔 N 题后重现', 'proc'),
        (60, 446, 165, 44, '今天不再出这道题', 'note'),
    ]
    draw_boxes(d, boxes2)
    draw_arrow(d, [(cx, 90), (cx, 110)])
    draw_arrow(d, [(cx - 100, 134), (222, 134)])
    label(d, cx - 130, 126, '是')
    draw_arrow(d, [(cx, 134), (cx, 176)])
    label(d, cx + 12, 148, '否')
    draw_arrow(d, [(cx, 218), (cx, 240)])
    draw_arrow(d, [(cx, 282), (cx, 304)])
    draw_arrow(d, [(cx, 346), (cx, 368)])
    draw_arrow(d, [(cx, 422), (cx, 444)])
    draw_arrow(d, [(cx + 110, 468), (618, 468)])
    label(d, cx + 150, 460, '是')
    draw_arrow(d, [(705, 490), (705, 514)])
    draw_arrow(d, [(620, 536), (cx + 115, 536)])
    draw_arrow(d, [(cx - 110, 468), (227, 468)])
    label(d, cx - 150, 460, '否')
    draw_arrow(d, [(cx, 490), (cx, 514)])
    draw_arrow(d, [(cx, 556), (cx, 582)])
    img2.save(os.path.join(OUT, 'fig_flow_question.png'))


def main():
    for name, fn in [('ui_home', ui_home), ('ui_practice_fb', ui_practice_fb),
                     ('ui_stats', ui_stats), ('ui_bank', ui_bank)]:
        img = fn()
        mask = Image.new('L', (W, H), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, W - 1, H - 1], radius=28 * S, fill=255)
        out = Image.new('RGB', (W, H), (255, 255, 255))
        out.paste(img, (0, 0), mask)
        out.save(os.path.join(OUT, name + '.png'))
        print('saved', name)
    fig_flow()
    print('saved figs')


if __name__ == '__main__':
    main()
