"""自作キャラ2体の立ち絵スプライト生成 (R=赤リボン, M=黒帽子)。"""
import math
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance

S = 2                      # スーパーサンプリング倍率
DW, DH = 600, 720          # デザイン座標系
CX, CY = 300, 470          # 顔の中心
BLACK = (30, 20, 30, 255)

PAL = {
    "R": dict(hair=(92, 56, 44), hair_hi=(150, 98, 74), iris=(190, 60, 50), iris_lo=(240, 130, 90)),
    "M": dict(hair=(250, 208, 84), hair_hi=(255, 240, 170), iris=(214, 150, 20), iris_lo=(255, 215, 90), brow=(170, 120, 30)),
    "Z": dict(hair=(168, 214, 118), hair_hi=(226, 246, 180), iris=(226, 150, 40), iris_lo=(255, 214, 120), brow=(96, 146, 62)),
    "T": dict(hair=(244, 146, 186), hair_hi=(255, 206, 226), iris=(150, 76, 176), iris_lo=(220, 150, 232), brow=(196, 96, 136)),
}
SKIN_TOP, SKIN_BOT = (255, 242, 224), (250, 212, 184)


def sc(v):
    if isinstance(v, (int, float)):
        return v * S
    if v and isinstance(v[0], (tuple, list)):
        return [(x * S, y * S) for x, y in v]
    return [a * S for a in v]


def blob(draw_fn, fill, ow=7):
    """draw_fnが描いた形をまとめて塗り、外周にだけ輪郭線を付けたレイヤーを返す。"""
    mask = Image.new("L", (DW * S, DH * S), 0)
    draw_fn(ImageDraw.Draw(mask))
    grown = mask.filter(ImageFilter.GaussianBlur(ow * S * 0.6)).point(lambda v: 255 if v > 24 else 0)
    grown = grown.filter(ImageFilter.GaussianBlur(S * 0.8))
    layer = Image.new("RGBA", mask.size, (0, 0, 0, 0))
    layer.paste(BLACK, (0, 0), grown)
    layer.paste(tuple(fill) + (255,), (0, 0), mask)
    return layer


def gradient(top, bot):
    g = Image.linear_gradient("L").resize((DW * S, DH * S))
    return Image.composite(Image.new("RGB", g.size, bot), Image.new("RGB", g.size, top), g)


def star(cx, cy, r, rot=-90):
    pts = []
    for i in range(10):
        a = math.radians(rot + i * 36)
        rr = r if i % 2 == 0 else r * 0.45
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    return pts


BANGS = [[(92, 372), (178, 340), (132, 452)], [(168, 345), (256, 335), (222, 432)],
         [(246, 335), (336, 335), (300, 418)], [(326, 335), (420, 342), (384, 432)],
         [(410, 340), (508, 372), (470, 452)]]


def base(kind):
    p = PAL[kind]
    im = Image.new("RGBA", (DW * S, DH * S), (0, 0, 0, 0))

    sh = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ImageDraw.Draw(sh).ellipse(sc([95, 655, 505, 705]), fill=(0, 0, 0, 110))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(6 * S)))

    def back(d):
        d.ellipse(sc([58, 268, 542, 672]), fill=255)
        if kind == "M":
            for x in range(80, 521, 55):
                d.ellipse(sc([x - 38, 610, x + 38, 690]), fill=255)
            for i, (y, r) in enumerate([(540, 40), (592, 34), (638, 27)]):
                d.ellipse(sc([56 - r + i * 4, y - 30, 56 + r + i * 4, y + 30]), fill=255)
        elif kind == "R":
            d.rounded_rectangle(sc([28, 440, 100, 660]), 30 * S, fill=255)
            d.rounded_rectangle(sc([500, 440, 572, 660]), 30 * S, fill=255)
        elif kind == "T":
            for sx in (-1, 1):
                for i, (y, r) in enumerate([(455, 62), (530, 54), (596, 44), (648, 32), (686, 20)]):
                    x = 300 + sx * (234 - i * 3)
                    d.ellipse(sc([x - r, y - 44, x + r, y + 44]), fill=255)
    im.alpha_composite(blob(back, p["hair"]))
    d = ImageDraw.Draw(im)
    if kind == "R":
        for x0 in (20, 492):
            d.rounded_rectangle(sc([x0, 470, x0 + 88, 560]), 14 * S, fill=(225, 40, 55), outline=BLACK, width=5 * S)
            for y in (488, 532):
                d.line(sc([(x0 + 6, y), (x0 + 82, y)]), fill=(255, 255, 255), width=7 * S)
    elif kind == "T":
        for sx in (-1, 1):
            for i, (y, r) in enumerate([(492, 58), (563, 49), (622, 38), (668, 26)]):
                x = 300 + sx * (233 - i * 3)
                d.arc(sc([x - r, y - 16, x + r, y + 16]), 0, 180, fill=p["hair_hi"], width=5 * S)
    elif kind == "Z":
        def pods(dd):
            for sx in (-1, 1):
                for i, (y, rx, ry) in enumerate([(430, 34, 40), (492, 44, 48), (566, 42, 46), (634, 34, 40)]):
                    x = 300 + sx * (244 + i * 2)
                    dd.ellipse(sc([x - rx, y - ry, x + rx, y + ry]), fill=255)
        im.alpha_composite(blob(pods, (140, 196, 92)))
        d = ImageDraw.Draw(im)
        for sx in (-1, 1):
            for y in (492, 566, 634):
                d.ellipse(sc([300 + sx * 254 - 16, y - 26, 300 + sx * 254 + 4, y - 6]), fill=(214, 240, 170))
    elif kind == "M":
        d.polygon(sc([(64, 668), (24, 650), (30, 700)]), fill=(225, 40, 55), outline=BLACK)
        d.polygon(sc([(64, 668), (104, 650), (98, 700)]), fill=(225, 40, 55), outline=BLACK)
        d.ellipse(sc([52, 656, 76, 680]), fill=(225, 40, 55), outline=BLACK, width=3 * S)

    face_mask = Image.new("L", im.size, 0)
    ImageDraw.Draw(face_mask).ellipse(sc([CX - 215, CY - 180, CX + 215, CY + 180]), fill=255)
    im.alpha_composite(blob(lambda dd: dd.ellipse(sc([CX - 215, CY - 180, CX + 215, CY + 180]), fill=255), (255, 255, 255)))
    im.paste(gradient(SKIN_TOP, SKIN_BOT), (0, 0), face_mask)

    cheeks = Image.new("RGBA", im.size, (0, 0, 0, 0))
    cd = ImageDraw.Draw(cheeks)
    for x in (148, 452):
        cd.ellipse(sc([x - 46, 532, x + 46, 584]), fill=(255, 120, 130, 190))
    cheeks = cheeks.filter(ImageFilter.GaussianBlur(9 * S))
    im.alpha_composite(Image.composite(cheeks, Image.new("RGBA", im.size, (0, 0, 0, 0)), face_mask))

    def bangs(d):
        d.chord(sc([84, 288, 516, 520]), 180, 360, fill=255)
        d.rectangle(sc([92, 370, 508, 404]), fill=0)
        d.pieslice(sc([84, 288, 516, 520]), 150, 390, fill=0)
        d.chord(sc([84, 288, 516, 500]), 183, 357, fill=255)
        for t in BANGS:
            d.polygon(sc(t), fill=255)
    im.alpha_composite(blob(bangs, p["hair"], ow=6))
    d = ImageDraw.Draw(im)
    d.arc(sc([150, 306, 450, 420]), 205, 335, fill=p["hair_hi"], width=9 * S)
    for t in BANGS:
        (x1, y1), _, (x3, y3) = t
        d.line(sc([(x1 + 30, y1 + 14), (x3 - 2, y3 - 26)]), fill=p["hair_hi"], width=4 * S)

    if kind == "R":
        red, dark = (228, 38, 52), (168, 20, 36)
        def lobes(dd):
            dd.polygon(sc([(300, 252), (120, 128), (62, 200), (86, 300), (150, 330)]), fill=255)
            dd.polygon(sc([(300, 252), (480, 128), (538, 200), (514, 300), (450, 330)]), fill=255)
            dd.ellipse(sc([58, 150, 150, 320]), fill=255)
            dd.ellipse(sc([450, 150, 542, 320]), fill=255)
        im.alpha_composite(blob(lobes, red))
        d = ImageDraw.Draw(im)
        for sx in (-1, 1):
            d.line(sc([(300 + sx * 30, 250), (300 + sx * 190, 190)]), fill=dark, width=6 * S)
            d.line(sc([(300 + sx * 30, 262), (300 + sx * 170, 286)]), fill=dark, width=6 * S)
            d.line(sc([(300 + sx * 222, 176), (300 + sx * 226, 300)]), fill=(255, 255, 255), width=9 * S)
        im.alpha_composite(blob(lambda dd: dd.ellipse(sc([256, 212, 344, 300]), fill=255), red))
        d = ImageDraw.Draw(im)
        d.ellipse(sc([274, 226, 300, 250]), fill=(255, 150, 150))
    elif kind == "M":
        hat, hat_hi = (52, 46, 74), (92, 84, 124)
        def cone(dd):
            dd.polygon(sc([(140, 320), (212, 150), (330, 40), (416, 26), (392, 96), (372, 150), (462, 320)]), fill=255)
        im.alpha_composite(blob(cone, hat))
        d = ImageDraw.Draw(im)
        d.line(sc([(232, 160), (330, 66)]), fill=hat_hi, width=10 * S)
        d.polygon(sc(star(378, 74, 26)), fill=(255, 220, 60), outline=BLACK)
        im.alpha_composite(blob(lambda dd: dd.polygon(sc([(166, 250), (440, 250), (462, 312), (140, 312)]), fill=255), (250, 250, 250), ow=5))
        im.alpha_composite(blob(lambda dd: dd.ellipse(sc([6, 262, 594, 372]), fill=255), hat))
        d = ImageDraw.Draw(im)
        d.arc(sc([40, 276, 560, 350]), 200, 340, fill=hat_hi, width=8 * S)
        def bow(dd):
            dd.polygon(sc([(430, 286), (376, 246), (372, 322)]), fill=255)
            dd.polygon(sc([(430, 286), (488, 246), (492, 322)]), fill=255)
            dd.ellipse(sc([414, 270, 448, 304]), fill=255)
        im.alpha_composite(blob(bow, (250, 250, 250), ow=5))
    if kind == "Z":
        def sprout(dd):
            dd.polygon(sc([(300, 300), (226, 226), (206, 262), (236, 300)]), fill=255)
            dd.polygon(sc([(300, 300), (374, 226), (394, 262), (364, 300)]), fill=255)
            dd.ellipse(sc([204, 222, 262, 284]), fill=255)
            dd.ellipse(sc([338, 222, 396, 284]), fill=255)
        im.alpha_composite(blob(sprout, (120, 190, 84), ow=6))
        d = ImageDraw.Draw(im)
        d.line(sc([(292, 292), (236, 246)]), fill=(200, 236, 150), width=5 * S)
        d.line(sc([(308, 292), (364, 246)]), fill=(200, 236, 150), width=5 * S)
    elif kind == "T":
        band = (64, 44, 84)
        im.alpha_composite(blob(lambda dd: dd.arc(sc([96, 280, 504, 600]), 212, 328, fill=255, width=26 * S), band, ow=5))
        def crown(dd):
            for x in (252, 300, 348):
                dd.polygon(sc([(x - 26, 300), (x, 240 if x == 300 else 256), (x + 26, 300)]), fill=255)
        im.alpha_composite(blob(crown, (252, 208, 76), ow=5))
        d = ImageDraw.Draw(im)
        d.ellipse(sc([290, 268, 310, 288]), fill=(230, 60, 90), outline=BLACK, width=2 * S)
    return im


def draw_eye(d, kind, ex, expr, blink, side):
    p = PAL[kind]
    ey = CY + 12
    if blink:
        d.arc(sc([ex - 40, ey - 30, ex + 40, ey + 26]), 20, 160, fill=BLACK, width=9 * S)
        return
    if expr == "surprised":
        d.ellipse(sc([ex - 44, ey - 56, ex + 44, ey + 52]), fill=(255, 255, 255), outline=BLACK, width=7 * S)
        d.ellipse(sc([ex - 14, ey - 18, ex + 14, ey + 14]), fill=BLACK)
        d.ellipse(sc([ex - 4, ey - 14, ex + 6, ey - 4]), fill=(255, 255, 255))
        return
    d.ellipse(sc([ex - 40, ey - 54, ex + 40, ey + 50]), fill=BLACK)
    d.ellipse(sc([ex - 32, ey - 44, ex + 32, ey + 44]), fill=p["iris"])
    d.chord(sc([ex - 32, ey - 44, ex + 32, ey + 44]), 20, 160, fill=p["iris_lo"])
    d.ellipse(sc([ex - 16, ey - 26, ex + 16, ey + 22]), fill=BLACK)
    d.ellipse(sc([ex - 26, ey - 40, ex + 2, ey - 12]), fill=(255, 255, 255))
    d.ellipse(sc([ex + 8, ey + 14, ex + 22, ey + 28]), fill=(255, 255, 255))
    if expr == "smug":
        d.rectangle(sc([ex - 46, ey - 60, ex + 46, ey - 16]), fill=(0, 0, 0, 0))
        d.line(sc([(ex - 46, ey - 16), (ex + 46, ey - 16)]), fill=BLACK, width=10 * S)
    else:
        d.arc(sc([ex - 46, ey - 60, ex + 46, ey + 40]), 195, 345, fill=BLACK, width=10 * S)
        d.line(sc([(ex + side * 40, ey - 34), (ex + side * 58, ey - 50)]), fill=BLACK, width=7 * S)


def sprite(kind, mouth=0, expr="normal", blink=False, _cache={}, _base={}):
    key = (kind, mouth, expr, blink)
    if key in _cache:
        return _cache[key]
    if kind not in _base:
        _base[kind] = base(kind)
    im = _base[kind].copy()
    feat = Image.new("RGBA", im.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(feat)
    for side in (-1, 1):
        ex = CX + side * 88
        draw_eye(d, kind, ex, expr, blink, side)
        by = CY - 62
        brow = PAL[kind].get("brow", PAL[kind]["hair"])
        if expr == "surprised":
            d.arc(sc([ex - 36, by - 34, ex + 36, by + 6]), 200, 340, fill=brow, width=8 * S)
        elif expr == "smug":
            d.line(sc([(ex - side * 36, by + 4), (ex + side * 34, by - 16)]), fill=brow, width=9 * S)
    my = CY + 96
    if expr == "smug" and mouth == 0:
        d.arc(sc([CX - 54, my - 46, CX + 54, my + 22]), 20, 160, fill=BLACK, width=8 * S)
    elif mouth == 0:
        d.arc(sc([CX - 34, my - 22, CX, my + 14]), 10, 170, fill=BLACK, width=7 * S)
        d.arc(sc([CX, my - 22, CX + 34, my + 14]), 10, 170, fill=BLACK, width=7 * S)
    else:
        rx, ry = (28, 18) if mouth == 1 else (40, 36)
        if expr == "surprised":
            rx, ry = 22, 30
        box = [CX - rx, my - ry + 6, CX + rx, my + ry + 6]
        d.ellipse(sc(box), fill=(150, 30, 45), outline=BLACK, width=7 * S)
        if mouth == 2 and expr != "surprised":
            d.chord(sc([CX - rx + 9, my + 4, CX + rx - 9, my + ry]), 0, 180, fill=(255, 130, 140))
    if expr == "surprised":
        d.polygon(sc([(486, 388), (468, 432), (504, 432)]), fill=(130, 200, 255), outline=BLACK)
        d.ellipse(sc([466, 414, 506, 454]), fill=(130, 200, 255), outline=BLACK, width=3 * S)
    im.alpha_composite(feat)
    out = im.resize((DW, DH), Image.LANCZOS)
    _cache[key] = out
    return out


def dimmed(im, factor=0.5):
    r, g, b, a = im.split()
    rgb = ImageEnhance.Brightness(Image.merge("RGB", (r, g, b))).enhance(factor)
    return Image.merge("RGBA", (*rgb.split(), a))


if __name__ == "__main__":
    import sys
    variants = [(0, "normal", False), (2, "normal", False), (0, "normal", True), (1, "surprised", False), (0, "smug", False), (2, "smug", False)]
    sheet = Image.new("RGB", (DW * len(variants), DH * 2), (40, 40, 90))
    for r, k in enumerate(sys.argv[2] if len(sys.argv) > 2 else "RM"):
        for c, v in enumerate(variants):
            sp = sprite(k, *v)
            sheet.paste(sp, (c * DW, r * DH), sp)
    sheet.resize((sheet.width // 2, sheet.height // 2), Image.LANCZOS).save(sys.argv[1])
