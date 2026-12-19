"""Muse×Claude 有料noteの見出し画像。
python3 paid-drafts/muse-claude/make_thumb.py → images/cover.png（本命）, images/thumb_v3.png（キャラなし予備）
"""
from PIL import Image, ImageDraw, ImageFont
import os
base = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'images') + '/'
W, H = 1280, 670
F = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
R = '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
f = lambda s, b=True: ImageFont.truetype(F if b else R, s, index=0)
navy = (40, 36, 64); coral = (232, 110, 84); green = (34, 140, 90); blue = (46, 98, 200); yel = (253, 224, 71)


def cover():
    bg = Image.new('RGB', (W, H)); d = ImageDraw.Draw(bg)
    for y in range(H):
        d.line([(0, y), (W, y)], fill=(252 - int(8 * y / H), 244 - int(4 * y / H), 232 + int(8 * y / H)))
    # small avatar, bottom-right
    av = Image.open(base + 'avatar_night.jpg').convert('RGB')
    S = 300
    av = av.resize((int(av.width * S / av.height * 1.0), S))
    cx = (av.width - 270) // 2 + 20
    av = av.crop((cx, 0, cx + 270, S))
    mask = Image.new('L', av.size, 0); ImageDraw.Draw(mask).rounded_rectangle((0, 0, 270, S), radius=30, fill=255)
    d.rounded_rectangle((966, 286, 1242, 592), radius=32, fill=(230, 218, 205))
    bg.paste(av, (962, 282), mask)
    d.text((930, 604), '画像：Museのアバター', font=f(18, False), fill=navy)
    d.text((930, 630), '非公式・個人の解説（Meta社とは無関係）', font=f(18, False), fill=navy)
    # copy
    d.rounded_rectangle((48, 40, 590, 92), radius=26, fill=navy)
    d.text((72, 46), 'AI副業、指示出しで止まってない？', font=f(28), fill='white')
    d.text((40, 116), '指示出し、', font=f(132), fill=navy)
    d.text((40, 270), 'もう迷わない。', font=f(132), fill=coral)
    d.rectangle((48, 428, 900, 440), fill=yel)
    d.text((50, 460), 'Muse×Claude 分担術', font=f(46), fill=blue)
    badges = [('7日間実装プラン', coral), ('判断表', blue), ('指示文40本', green)]
    x, y = 48, 540
    for t, c in badges:
        w = d.textlength(t, font=f(32)) + 40
        d.rounded_rectangle((x, y, x + w, y + 60), radius=14, fill=c)
        d.text((x + 20, y + 8), t, font=f(32), fill='white')
        x += w + 14
    bg.save(base + 'cover.png')


if __name__ == '__main__':
    cover(); print('ok')
