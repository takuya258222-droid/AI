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
    # avatar photo on the right, rounded
    av = Image.open(base + 'avatar_night.jpg').convert('RGB')
    s = 610 / av.height; av = av.resize((int(av.width * s), 610))
    cx = (av.width - 520) // 2 + 40
    av = av.crop((cx, 0, cx + 520, 610))
    mask = Image.new('L', av.size, 0); ImageDraw.Draw(mask).rounded_rectangle((0, 0, 520, 610), radius=40, fill=255)
    d.rounded_rectangle((736, 36, 1264, 654), radius=44, fill=(230, 218, 205))
    bg.paste(av, (730, 30), mask)
    d.rounded_rectangle((748, 596, 1240, 636), radius=20, fill=(255, 255, 255))
    d.text((766, 602), '画像：Museのアバター／非公式・個人の解説', font=f(20, False), fill=navy)
    # copy
    d.rounded_rectangle((48, 40, 470, 92), radius=26, fill=navy)
    d.text((72, 46), '7つの副業運用をまるごと公開', font=f(28), fill='white')
    d.text((44, 112), 'Museが動く。', font=f(92), fill=blue)
    d.text((44, 226), 'Claudeが', font=f(92), fill=coral)
    d.text((44, 340), '仕上げる。', font=f(92), fill=coral)
    d.rectangle((48, 452, 520, 464), fill=yel)
    badges = [('指示文40本', coral), ('設定手順つき', blue), ('分担表・チェックリスト', green)]
    x, y = 48, 492
    for t, c in badges:
        w = d.textlength(t, font=f(30)) + 40
        if x + w > 720: x, y = 48, y + 70
        d.rounded_rectangle((x, y, x + w, y + 56), radius=14, fill=c)
        d.text((x + 20, y + 7), t, font=f(30), fill='white')
        x += w + 14
    d.text((50, 628), 'Threads・営業・ココナラ・アフィ・調査・定期実行・ブラウザ操作', font=f(20, False), fill=navy)
    bg.save(base + 'cover.png')


if __name__ == '__main__':
    cover(); print('ok')
