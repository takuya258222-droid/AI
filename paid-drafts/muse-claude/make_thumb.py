"""Muse×Claude 有料noteの見出し画像（キャラクター・ロゴなし版）。
python3 paid-drafts/muse-claude/make_thumb.py → images/thumb_v3.png
"""
from PIL import Image, ImageDraw, ImageFont
import os
base = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'images') + '/'
W, H = 1280, 670
F = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
R = '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
f = lambda s, b=True: ImageFont.truetype(F if b else R, s, index=0)
bg = Image.new('RGB', (W, H)); d = ImageDraw.Draw(bg)
for y in range(H):
    d.line([(0, y), (W, y)], fill=(252 - int(6 * y / H), 246 - int(4 * y / H), 238 + int(6 * y / H)))
navy = (40, 36, 64); coral = (232, 110, 84); green = (34, 140, 90); blue = (46, 98, 200)
d.rounded_rectangle((56, 46, 560, 96), radius=25, fill=navy)
d.text((78, 52), '980円 有料note｜2026年12月 日本版', font=f(26), fill='white')
d.text((52, 118), 'Muse × Claude', font=f(84), fill=navy)
d.text((52, 224), '副業の', font=f(110), fill=navy)
d.text((52, 350), '分担術', font=f(130), fill=coral)
d.rounded_rectangle((56, 540, 640, 610), radius=35, fill='white')
d.text((84, 553), '手を動かすのはMuse、仕上げはClaude', font=f(32), fill=navy)
cards = [('Muse', blue, '調べる・下書き・画像', '寝ている間に準備'),
         ('Claude', coral, '文章と構成を仕上げる', 'PR表記も確認'),
         ('あなた', green, '確認して承認タップ', '公開は1件ずつ承認')]
y = 90
for i, (who, c, what, sub) in enumerate(cards):
    x = 720
    d.rounded_rectangle((x + 6, y + 6, x + 506, y + 136), radius=24, fill=(225, 215, 205))
    d.rounded_rectangle((x, y, x + 500, y + 130), radius=24, fill='white')
    d.rounded_rectangle((x + 24, y + 30, x + 170, y + 100), radius=16, fill=c)
    tw = d.textlength(who, font=f(32)); d.text((x + 24 + (146 - tw) / 2, y + 42), who, font=f(32), fill='white')
    d.text((x + 192, y + 26), what, font=f(32), fill=navy)
    d.text((x + 192, y + 76), sub, font=f(26, False), fill=(110, 100, 110))
    if i < 2:
        ax = x + 250; d.polygon([(ax - 16, y + 148), (ax + 16, y + 148), (ax, y + 172)], fill=(200, 190, 180))
    y += 180
d.text((730, 626), 'Threads・アフィ・ココナラ・SEO', font=f(24), fill=navy)
bg.save(base + 'thumb_v3.png'); print('ok')
