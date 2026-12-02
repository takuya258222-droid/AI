"""ニュース型ショート(1080x1920)を台本JSONから生成する。公式イラストを使用。
usage: python3 make_news.py script.json out.mp4
"""
import json, math, os, subprocess, sys, wave
import numpy as np
from PIL import Image, ImageDraw, ImageEnhance, ImageFilter
import make_video as mv

W, H, FPS, SR = mv.W, mv.H, mv.FPS, mv.SR
HERE = os.path.dirname(os.path.abspath(__file__))
ART = os.path.join(HERE, "assets", "official")
YELLOW, WHITE, BLACK = (255, 230, 0), (255, 255, 255), (0, 0, 0)
NAVY = (10, 18, 48)
SPK = {"Z": dict(file="zunmon002.png", ratio=0.42, xfrac=0.74, cx=255, color=(120, 230, 90)),
       "T": dict(file="met004.png", ratio=0.40, cx=815, color=(255, 120, 190))}
CHAR_H = 500
font, cached = mv.font, mv.cached


# ---------- characters ----------
def bust(kind):
    c = SPK[kind]
    im = Image.open(os.path.join(ART, c["file"])).convert("RGBA")
    x0, y0, x1, y1 = im.getbbox()
    im = im.crop((x0, y0, x0 + int((x1 - x0) * c.get("xfrac", 1.0)), y0 + int((y1 - y0) * c["ratio"])))
    s = CHAR_H / im.height
    im = im.resize((int(im.width * s), CHAR_H), Image.LANCZOS)
    edge = im.split()[3].filter(ImageFilter.MaxFilter(9))
    out = Image.new("RGBA", im.size, (0, 0, 0, 0))
    out.paste(WHITE + (255,), (0, 0), edge)
    out.alpha_composite(im)
    return out

def sprite(kind, active):
    def make():
        b = bust(kind)
        if active:
            return b.resize((int(b.width * 1.06), int(b.height * 1.06)), Image.LANCZOS)
        r, g, bl, a = b.split()
        rgb = ImageEnhance.Brightness(Image.merge("RGB", (r, g, bl))).enhance(0.55)
        return Image.merge("RGBA", (*rgb.split(), a))
    return cached(("bust", kind, active), make)


# ---------- timeline ----------
def build(script):
    ev, sfx, t = [], [], 0.0
    for si, seg in enumerate(script["segments"]):
        sfx.append((t, mv.se_don() * 0.7 if si == 0 else mv.se_pop()))
        if seg["panel"]["type"] == "intro":
            for i in range(4):
                sfx.append((t + 0.05 + i * 0.16, mv.tone(990 if i % 2 == 0 else 740, 0.15, 6, 0.3, "square")))
        for li, l in enumerate(seg["lines"]):
            a = mv.tts(l.get("read") or l["text"].replace("『", "").replace("』", ""), l["spk"])
            d = len(a) / SR + 0.05
            ev.append(dict(t=t, d=d, seg=si, seg_start=(li == 0), spk=l["spk"], text=l["text"], audio=a,
                           reveal=l.get("reveal", 0)))
            if l.get("reveal"):
                sfx.append((t, mv.se_pop()))
            t += d
    return ev, sfx, t + 0.3


# ---------- drawing ----------
_bg = None
def background(t):
    global _bg
    if _bg is None:
        g = np.linspace(0, 1, H)[:, None, None]
        top, bot = np.array((16, 30, 78)), np.array((4, 6, 20))
        arr = np.repeat(top * (1 - g) + bot * g, W, axis=1)
        yy, xx = np.mgrid[0:H, 0:W]
        grid = ((xx % 90 < 2) | (yy % 90 < 2)) * 10
        _bg = Image.fromarray((arr + grid[:, :, None]).clip(0, 255).astype(np.uint8), "RGB")
    im = _bg.copy()
    d = ImageDraw.Draw(im, "RGBA")
    x = int((t * 260) % (W + 900)) - 450
    d.polygon([(x, 0), (x + 220, 0), (x - 380, H), (x - 600, H)], fill=(255, 255, 255, 10))
    return im

def top_band(d, script, t):
    d.rectangle([0, 0, W, 290], fill=(6, 10, 30))
    d.rectangle([0, 286, W, 290], fill=(255, 40, 60))
    d.rounded_rectangle([60, 120, 290, 210], 16, fill=(230, 20, 45))
    d.text((175, 165), script.get("label", "NEWS"), font=font(66 if len(script.get("label", "NEWS")) <= 4 else 54), fill=WHITE, anchor="mm")
    d.text((320, 140), script["title"], font=font(56), fill=WHITE, anchor="lm")
    d.text((322, 200), script.get("date", ""), font=font(34), fill=(170, 180, 210), anchor="lm")
    if (t * 2) % 2 < 1.4:
        d.ellipse([256, 124, 278, 146], fill=(255, 255, 255))
    for i, line in enumerate(script["credit"].split(" / ")):
        d.text((W - 60, 228 + i * 26 - 13 * (len(script["credit"].split(" / ")) - 1)), line, font=font(22), fill=(150, 160, 190), anchor="rm")

def badge(d, text):
    w = font(40).getlength(text) + 60
    d.rounded_rectangle([60, 305, 60 + w, 365], 12, fill=(255, 230, 0))
    d.text((90, 335), text, font=font(40), fill=(20, 20, 30), anchor="lm")

def slide(k, n=8):
    p = min(1.0, k / n)
    return int((1 - p) ** 3 * -900)

def count_text(v):
    return f"{v:,}"

def panel_number(im, d, p, k, dx):
    d.rounded_rectangle([60 + dx, 670, 880 + dx, 1070], 28, fill=(255, 255, 255, 235))
    d.text((100 + dx, 720), p["label"], font=font(38), fill=(40, 40, 70), anchor="lm")
    prog = min(1.0, k / 24)
    if "from" in p:
        a, b = p["from"], p["to"]
        cur = int(a + (b - a) * prog)
        fa, fb = 96, 120
        while 100 + font(fa).getlength(count_text(a)) + 110 + font(fb).getlength(count_text(max(a, b))) > 860:
            fa, fb = fa - 4, fb - 4
        d.text((100 + dx, 860), count_text(a), font=font(fa), fill=(40, 40, 70), anchor="lm")
        aw = font(fa).getlength(count_text(a))
        d.text((115 + dx + aw, 860), "→", font=font(80), fill=(230, 20, 45), anchor="lm")
        d.text((210 + dx + aw, 860), count_text(cur), font=font(fb), fill=(230, 20, 45), anchor="lm")
    else:
        d.text((470 + dx, 870), p["value"], font=font(130), fill=(230, 20, 45), anchor="mm")
    d.text((100 + dx, 1020), p.get("unit", ""), font=font(40), fill=(40, 40, 70), anchor="lm")
    d.text((860 + dx, 1040), p["source"], font=font(26), fill=(110, 110, 140), anchor="rm")

def panel_cards(im, d, p, shown, k, dx):
    boxes = [(p["bad_title"], p["bad"], (150, 10, 30), (255, 110, 120)),
             (p["good_title"], p["good"], (0, 95, 55), (110, 240, 150))]
    for i, (title, rows, fill, edge) in enumerate(boxes):
        if i >= shown:
            break
        y = 670 + i * 205
        ox = dx if i == shown - 1 else 0
        d.rounded_rectangle([60 + ox, y, 880 + ox, y + 190], 24, fill=fill + (240,), outline=edge, width=6)
        d.text((95 + ox, y + 42), title, font=font(44), fill=edge, anchor="lm")
        for j, row in enumerate(rows):
            lay = cached(("crow", row), lambda row=row: mv.fit_layer(row, 760, 70, (44, 40, 36), stroke=6))
            mv.paste_scaled(im, lay, 470 + ox, y + 98 + j * 52, 1.0)

def stamp(text):
    lay = mv.text_layer(text, 210, 860, color=YELLOW, stroke=16)
    x0, _, x1, _ = lay.getbbox()
    lay = lay.crop((max(0, x0 - 40), 0, min(lay.width, x1 + 40), lay.height))
    bg = Image.new("RGBA", (lay.width + 40, lay.height + 30), (0, 0, 0, 0))
    ImageDraw.Draw(bg).rounded_rectangle([0, 0, bg.width - 1, bg.height - 1], 40, fill=(220, 15, 40, 255), outline=WHITE, width=10)
    bg.alpha_composite(lay, (20, 15))
    return bg.rotate(-5, expand=True, resample=Image.BICUBIC)

def panel_intro(im, d, p, t, still):
    st = cached(("stamp", p["alarm"]), lambda: stamp(p["alarm"]))
    j = 0 if still else math.sin(t * 40) * 6
    s = 1.0 if still else 1 + 0.04 * abs(math.sin(t * 6))
    mv.paste_scaled(im, st, 470 + j, 870, s)

def panel_text(im, d, p, k, dx):
    d.rounded_rectangle([60 + dx, 670, 880 + dx, 1070], 28, fill=(230, 20, 45, 235), outline=YELLOW, width=8)
    lay = cached(("ptext", p["text"]), lambda: mv.fit_layer(p["text"], 760, 360, (84, 72, 64), stroke=10))
    mv.paste_scaled(im, lay, 470 + dx, 870, 1.0)

def render(e, t, total, script):
    seg = script["segments"][e["seg"]]
    k = int((t - e["t"]) * FPS)
    ks = int((t - seg_t0[e["seg"]]) * FPS)
    im = background(t)
    d = ImageDraw.Draw(im, "RGBA")
    top_band(d, script, t)
    if seg.get("target"):
        tw = font(50).getlength(seg["target"]) + 70
        d.rounded_rectangle([60, 300, 60 + tw, 375], 14, fill=YELLOW, outline=BLACK, width=5)
        d.text((95, 338), seg["target"], font=font(50), fill=(15, 15, 25), anchor="lm")
    else:
        badge(d, script["badge"])

    head = cached(("nh", seg["head"]), lambda: mv.fit_layer(seg["head"], 900, 270, (100, 92, 84), stroke=10))
    first = e["seg"] == 0
    mv.paste_scaled(im, head, 470, 510, mv.ease_pop(ks) if (ks < 5 and not first) else 1.0)

    p, dx = seg["panel"], (0 if first else slide(ks))
    if p["type"] == "number":
        panel_number(im, d, p, 99 if first else ks, dx)
    elif p["type"] == "intro":
        panel_intro(im, d, p, t, first and ks == 0)
    elif p["type"] == "cards":
        shown = max(1, e["reveal"] or panel_shown[e["seg"]])
        panel_shown[e["seg"]] = shown
        panel_cards(im, d, p, shown, k if e["reveal"] else 99, slide(k) if e["reveal"] else 0)
    else:
        panel_text(im, d, p, ks, dx)

    for kind in ("Z", "T"):
        active = e["spk"] == kind
        sp = sprite(kind, active)
        bob = int(abs(math.sin(t * 9)) * 12) if active else 0
        if active and k < 6:
            bob += int(math.sin(math.pi * k / 6) * 30)
        cx = SPK[kind]["cx"]
        im.paste(sp, (cx - sp.width // 2, H - sp.height + 20 - bob), sp)
        if active:
            for j in range(4):
                hgt = 14 + int(abs(math.sin(t * 18 + j * 1.3)) * 34)
                x = cx - 40 + j * 24
                d.rounded_rectangle([x, 1380 - hgt, x + 14, 1380], 7, fill=SPK[kind]["color"])

    nch = sum(len(s) for s, _ in mv.seg_text(e["text"]))
    nvis = min(nch, (int(nch * (t - e["t"]) / (e["d"] * 0.5)) // 2 + 1) * 2)
    if e["t"] == 0:
        nvis = nch
    size = cached(("ncs", e["text"]), lambda: mv.fit_size(e["text"], 940, 210, (66, 60, 54, 48)))
    cap = cached(("nc", e["text"], nvis), lambda: mv.text_layer(e["text"], size, 940, stroke=8, nvis=nvis))
    col = SPK[e["spk"]]["color"]
    d.rounded_rectangle([40, 1090, W - 40, 1300], 26, fill=(0, 0, 0, 200), outline=col, width=7)
    mv.paste_scaled(im, cap, W / 2, 1195, 1.0)

    if e["seg_start"] and k < 5 and not first:
        im = mv.zoomed(im, 1 + [0.07, 0.05, 0.03, 0.015, 0.005][k], cy=700)
    return im


seg_t0, panel_shown = {}, {}

def main(script_path, out_path):
    script = json.load(open(script_path, encoding="utf-8"))
    mv.CAST[:] = ["T", "Z"]
    mv.BPM = 118
    np.random.seed(0)
    ev, sfx, total = build(script)
    for e in ev:
        seg_t0.setdefault(e["seg"], e["t"])

    n = int(SR * total)
    voice = np.zeros(n, np.float32)
    for e in ev:
        o = int(e["t"] * SR)
        voice[o:o + len(e["audio"])] += e["audio"][: n - o]
    env = np.convolve(np.abs(voice) > 0.02, np.ones(int(SR * 0.25)) / (SR * 0.25), mode="same")
    duck = 1 - 0.55 * np.clip(env * 3, 0, 1)
    music = mv.bgm(total) * 0.35 * duck
    fx = np.zeros(n, np.float32)
    for t0, s in sfx:
        o = int(t0 * SR)
        fx[o:o + len(s)] += s[: n - o] * 0.35
    audio = np.clip(voice + music + fx, -1, 1)
    wav_path = out_path + ".wav"
    with wave.open(wav_path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((audio * 32767).astype(np.int16).tobytes())

    ff = subprocess.Popen(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
         "-r", str(FPS), "-i", "-", "-i", wav_path, "-c:v", "libx264", "-preset", "medium", "-crf", "20",
         "-pix_fmt", "yuv420p", "-af", "loudnorm=I=-14:TP=-1:LRA=11", "-ar", "48000", "-c:a", "aac", "-b:a", "160k",
         "-shortest", "-movflags", "+faststart", out_path], stdin=subprocess.PIPE)
    idx = 0
    for f in range(int(total * FPS)):
        t = f / FPS
        while idx + 1 < len(ev) and t >= ev[idx + 1]["t"]:
            idx += 1
        ff.stdin.write(render(ev[idx], t, total, script).convert("RGB").tobytes())
    ff.stdin.close()
    ff.wait()
    os.remove(wav_path)
    print(f"{out_path}: {total:.1f}s, {len(ev)} lines")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
