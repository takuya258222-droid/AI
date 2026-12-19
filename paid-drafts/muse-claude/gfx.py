"""Muse×Claude 有料noteの図解画像（PIL）。build.py から呼ぶ。"""
from PIL import Image, ImageDraw, ImageFont
import os

FB = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
FR = '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
R = 4      # draw at 4x, then shrink with LANCZOS (anti-aliased edges and text)
OUT = 2    # saved images are 2x (2560px wide) so they stay sharp on phones
def font(s, bold=True): return ImageFont.truetype(FB if bold else FR, int(round(s * R)), index=0)


class SD:
    """ImageDraw proxy: callers use 1x coordinates, drawing happens at R x."""
    def __init__(self, d): self.d = d
    @staticmethod
    def _xy(xy): return [v * R for v in xy] if not isinstance(xy[0], (tuple, list)) else [(x * R, y * R) for x, y in xy]
    def textlength(self, t, font=None): return self.d.textlength(t, font=font) / R
    def text(self, xy, t, **k): self.d.text((xy[0] * R, xy[1] * R), t, **k)
    def rectangle(self, xy, **k): self._w(k); self.d.rectangle(self._xy(xy), **k)
    def rounded_rectangle(self, xy, radius=0, **k): self._w(k); self.d.rounded_rectangle(self._xy(xy), radius=radius * R, **k)
    def ellipse(self, xy, **k): self._w(k); self.d.ellipse(self._xy(xy), **k)
    def line(self, xy, **k): self._w(k); self.d.line(self._xy(xy), **k)
    def polygon(self, xy, **k): self.d.polygon(self._xy(xy), **k)
    @staticmethod
    def _w(k):
        if 'width' in k: k['width'] = int(k['width'] * R)


class SImg:
    def __init__(self, im, w, h): self.im, self.w, self.h = im, w, h
    @property
    def height(self): return self.h
    def paste(self, src, xy): self.im.paste(src.resize((src.width * R, src.height * R), Image.LANCZOS), (xy[0] * R, xy[1] * R))
    def save(self, path): self.im.resize((self.w * OUT, self.h * OUT), Image.LANCZOS).save(path, optimize=True)

NAVY = (40, 36, 64); CORAL = (232, 110, 84); GREEN = (34, 140, 90); BLUE = (46, 98, 200)
CREAM = (250, 245, 238); GREY = (110, 100, 110); LINE = (225, 215, 205); YEL = (253, 224, 71)
WHO = {'Muse': BLUE, 'Claude': CORAL, 'あなた': GREEN}


def wrap(d, text, fnt, width):
    lines = []
    for para in str(text).split('\n'):
        cur = ''
        for ch in para:
            if d.textlength(cur + ch, font=fnt) > width and cur:
                # keep a run of digits (2027, 1,480) and closing punctuation off the start of the next line
                import re as _re
                m = _re.search(r'[0-9０-９,，.]+$', cur) if ch.isdigit() or ch in ',，.' else None
                if m and m.start() > 0:
                    lines.append(cur[:m.start()]); cur = cur[m.start():] + ch
                elif ch in '、。」』）)' and len(cur) > 1:
                    lines.append(cur[:-1]); cur = cur[-1] + ch
                else:
                    lines.append(cur); cur = ch
            else:
                cur += ch
        lines.append(cur)
    return lines


def canvas(w, h, bg=CREAM):
    im = Image.new('RGB', (w * R, h * R), bg)
    return SImg(im, w, h), SD(ImageDraw.Draw(im))


def header(d, title, sub=None, w=1280):
    d.rectangle((0, 0, w, 8), fill=CORAL)
    d.text((56, 36), title, font=font(44), fill=NAVY)
    if sub:
        d.text((58, 100), sub, font=font(24, False), fill=GREY)


def table(path, title, cols, rows, widths, sub=None, w=1280, colors=None, fs=24):
    """cols: header list. rows: list of lists. widths: px per column (sum ≈ w-112)."""
    tmp = Image.new('RGB', (10, 10)); td = SD(ImageDraw.Draw(tmp))
    f = font(fs, False); fh = font(fs)
    lh = int(fs * 1.5)
    heights = []
    for r in rows:
        mx = max(len(wrap(td, c, fh if i == 0 else f, widths[i] - 28)) for i, c in enumerate(r))
        heights.append(mx * lh + 28)
    top = 150 if sub else 120
    H = top + 64 + sum(heights) + 50
    im, d = canvas(w, H)
    header(d, title, sub, w)
    x0 = 56; y = top
    d.rounded_rectangle((x0, y, x0 + sum(widths), y + 64), radius=14, fill=NAVY)
    x = x0
    for i, c in enumerate(cols):
        col = (colors or {}).get(c)
        if col:
            d.rounded_rectangle((x + 8, y + 10, x + widths[i] - 8, y + 54), radius=10, fill=col)
        d.text((x + 16, y + 14), c, font=font(fs), fill='white')
        x += widths[i]
    y += 64
    for ri, r in enumerate(rows):
        h = heights[ri]
        d.rectangle((x0, y, x0 + sum(widths), y + h), fill='white' if ri % 2 == 0 else (253, 250, 246))
        x = x0
        for i, c in enumerate(r):
            fnt = fh if i == 0 else f
            for li, line in enumerate(wrap(d, c, fnt, widths[i] - 28)):
                d.text((x + 14, y + 14 + li * lh), line, font=fnt, fill=NAVY)
            x += widths[i]
        d.line((x0, y + h, x0 + sum(widths), y + h), fill=LINE, width=2)
        y += h
    im.save(path)


def flow(path, title, steps, sub=None, w=1280):
    """steps: [(who, what, sub)] vertical cards with arrows."""
    H = (150 if sub else 120) + len(steps) * 150 + 30
    im, d = canvas(w, H)
    header(d, title, sub, w)
    y = 150 if sub else 120
    for i, (who, what, s) in enumerate(steps):
        x = 56
        d.rounded_rectangle((x + 5, y + 5, w - 51, y + 115), radius=22, fill=LINE)
        d.rounded_rectangle((x, y, w - 56, y + 110), radius=22, fill='white')
        c = WHO.get(who, NAVY)
        d.rounded_rectangle((x + 22, y + 24, x + 182, y + 86), radius=14, fill=c)
        tw = d.textlength(who, font=font(30)); d.text((x + 22 + (160 - tw) / 2, y + 34), who, font=font(30), fill='white')
        d.text((x + 210, y + 18), what, font=font(32), fill=NAVY)
        d.text((x + 210, y + 66), s, font=font(24, False), fill=GREY)
        if i < len(steps) - 1:
            ax = w // 2; d.polygon([(ax - 18, y + 122), (ax + 18, y + 122), (ax, y + 144)], fill=(200, 190, 180))
        y += 150
    im.save(path)


def timeline(path, title, items, sub=None, w=1280):
    """items: [(time, who, text)]"""
    H = (150 if sub else 120) + len(items) * 96 + 40
    im, d = canvas(w, H)
    header(d, title, sub, w)
    y = 150 if sub else 120
    d.line((210, y, 210, y + len(items) * 96 - 20), fill=LINE, width=6)
    for t, who, text in items:
        d.text((56, y + 16), t, font=font(30), fill=NAVY)
        c = WHO.get(who, NAVY)
        d.ellipse((196, y + 22, 224, y + 50), fill=c)
        d.rounded_rectangle((250, y + 8, 410, y + 62), radius=12, fill=c)
        tw = d.textlength(who, font=font(26)); d.text((250 + (160 - tw) / 2, y + 16), who, font=font(26), fill='white')
        d.text((432, y + 14), text, font=font(28, False), fill=NAVY)
        y += 96
    im.save(path)


def checklist(path, title, groups, sub=None, w=1280):
    """groups: [(group title, [items])]"""
    tmp = Image.new('RGB', (10, 10)); td = SD(ImageDraw.Draw(tmp)); f = font(26, False)
    H = 150 if sub else 120
    for g, items in groups:
        H += 70
        for it in items:
            H += len(wrap(td, it, f, w - 220)) * 40 + 14
        H += 20
    H += 30
    im, d = canvas(w, H)
    header(d, title, sub, w)
    y = 150 if sub else 120
    for g, items in groups:
        d.rounded_rectangle((56, y, w - 56, y + 56), radius=12, fill=NAVY)
        d.text((80, y + 9), g, font=font(28), fill='white')
        y += 70
        for it in items:
            d.rounded_rectangle((80, y + 4, 112, y + 36), radius=6, outline=GREEN, width=4)
            lines = wrap(d, it, f, w - 220)
            for li, line in enumerate(lines):
                d.text((134, y + li * 40), line, font=f, fill=NAVY)
            y += len(lines) * 40 + 14
        y += 20
    im.save(path)


def grid(path, title, cards, sub=None, w=1280, cols=2, card_h=190):
    """cards: [(label, title, desc, color)]"""
    rows = (len(cards) + cols - 1) // cols
    top = 150 if sub else 120
    H = top + rows * (card_h + 24) + 30
    im, d = canvas(w, H)
    header(d, title, sub, w)
    cw = (w - 112 - (cols - 1) * 24) // cols
    for i, (label, t, desc, c) in enumerate(cards):
        r, k = divmod(i, cols)
        x = 56 + k * (cw + 24); y = top + r * (card_h + 24)
        d.rounded_rectangle((x + 5, y + 5, x + cw + 5, y + card_h + 5), radius=20, fill=LINE)
        d.rounded_rectangle((x, y, x + cw, y + card_h), radius=20, fill='white')
        d.rectangle((x, y + 20, x + 10, y + card_h - 20), fill=c)
        d.rounded_rectangle((x + 30, y + 22, x + 30 + d.textlength(label, font=font(22)) + 28, y + 60), radius=19, fill=c)
        d.text((x + 44, y + 26), label, font=font(22), fill='white')
        d.text((x + 30, y + 72), t, font=font(32), fill=NAVY)
        for li, line in enumerate(wrap(d, desc, font(22, False), cw - 60)[:3]):
            d.text((x + 30, y + 120 + li * 32), line, font=font(22, False), fill=GREY)
    im.save(path)


def prompt_card(path, title, pairs, w=1280):
    """pairs: [(who, label, text)] shown as chat-like boxes."""
    tmp = Image.new('RGB', (10, 10)); td = SD(ImageDraw.Draw(tmp)); f = font(25, False)
    H = 120
    for who, label, text in pairs:
        H += 70 + len(wrap(td, text, f, w - 240)) * 38 + 50
    im, d = canvas(w, H)
    header(d, title, None, w)
    y = 120
    for who, label, text in pairs:
        c = WHO.get(who, NAVY)
        d.rounded_rectangle((56, y, 216, y + 50), radius=12, fill=c)
        tw = d.textlength(who, font=font(26)); d.text((56 + (160 - tw) / 2, y + 7), who, font=font(26), fill='white')
        d.text((236, y + 8), label, font=font(26), fill=NAVY)
        y += 64
        lines = wrap(d, text, f, w - 240)
        d.rounded_rectangle((56, y, w - 56, y + len(lines) * 38 + 36), radius=16, fill='white', outline=c, width=3)
        for li, line in enumerate(lines):
            d.text((90, y + 18 + li * 38), line, font=f, fill=NAVY)
        y += len(lines) * 38 + 56
    im.save(path)


def illust(path, src, caption, w=1280, h=None):
    """Owner-provided avatar picture fitted on a cream band with a credit line (photo kept at full resolution)."""
    im = Image.open(src).convert('RGB')
    tw = w - 112
    s = tw / im.width
    th = int(im.height * s)
    if h and th > h - 110:  # crop to aspect (in source pixels)
        keep = int((h - 110) / s); off = (im.height - keep) // 2
        im = im.crop((0, off, im.width, off + keep)); th = h - 110
    H = th + 110
    out, d = canvas(w, H)
    out.im.paste(im.resize((tw * R, th * R), Image.LANCZOS), (56 * R, 30 * R))
    d.text((56, th + 50), caption, font=font(22, False), fill=GREY)
    out.save(path)
