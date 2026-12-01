"""Q&A形式の縦型ショート動画(1080x1920)を台本JSONから生成する。
usage: python3 make_video.py script.json out.mp4
"""
import io, json, math, os, random, subprocess, sys, urllib.request, wave
import numpy as np
import pyopenjtalk
import chars
from PIL import Image, ImageDraw, ImageFont

W, H, FPS, SR = 1080, 1920, 30, 48000
HERE = os.path.dirname(os.path.abspath(__file__))
FONT_PATH = os.path.join(HERE, "MPLUSRounded1c-Black.ttf")
FONT_URL = "https://raw.githubusercontent.com/google/fonts/main/ofl/mplusrounded1c/MPLUSRounded1c-Black.ttf"
if not os.path.exists(FONT_PATH):
    urllib.request.urlretrieve(FONT_URL, FONT_PATH)

_fonts = {}
def font(size):
    if size not in _fonts:
        _fonts[size] = ImageFont.truetype(FONT_PATH, size)
    return _fonts[size]

# ojt = OpenJTalk(簡易音声), vv = VOICEVOX(話者ID)
VOICE = {"R": ("ojt", dict(half_tone=5, speed=1.3)), "M": ("ojt", dict(half_tone=0, speed=1.3)),
         "Z": ("vv", 3), "T": ("vv", 2)}
VV_SPEED = 1.5
BPM = 174
STAMPS = ["えっ！？", "マジ！？", "うそ…！"]
VV_DIR = os.path.join(HERE, ".voicevox")
SPK_COLOR = {"R": (255, 90, 90), "M": (255, 210, 60), "Z": (150, 230, 100), "T": (255, 140, 190)}
CAST = ["R", "M"]
CREDIT = ""
YELLOW, RED, WHITE, BLACK = (255, 230, 0), (255, 60, 60), (255, 255, 255), (0, 0, 0)


# ---------- audio ----------
_vv = None
def vv_tts(text, sid):
    global _vv
    if _vv is None:
        from voicevox_core.blocking import Onnxruntime, OpenJtalk, Synthesizer, VoiceModelFile
        ort = Onnxruntime.load_once(filename=os.path.join(VV_DIR, "libvoicevox_onnxruntime.so"))
        dic = pyopenjtalk.OPEN_JTALK_DICT_DIR
        _vv = Synthesizer(ort, OpenJtalk(dic.decode() if isinstance(dic, bytes) else dic))
        with VoiceModelFile.open(os.path.join(VV_DIR, "0.vvm")) as m:
            _vv.load_voice_model(m)
    q = _vv.create_audio_query(text, sid)
    q.speed_scale, q.pre_phoneme_length, q.post_phoneme_length = VV_SPEED, 0.03, 0.03
    q.intonation_scale = 1.3
    with wave.open(io.BytesIO(_vv.synthesis(q, sid))) as w:
        sr = w.getframerate()
        x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32)
    n = int(len(x) * SR / sr)
    return np.interp(np.arange(n) * sr / SR, np.arange(len(x)), x).astype(np.float32)

def tts(text, spk):
    backend, arg = VOICE[spk]
    if backend == "vv":
        x = vv_tts(text, arg)
    else:
        x, sr = pyopenjtalk.tts(text, **arg)
        assert sr == SR
    x = x.astype(np.float32) / 32768.0
    return x / (np.abs(x).max() + 1e-6) * 0.85

def env(n, decay):
    return np.exp(-np.arange(n) / SR * decay)

def tone(freq, dur, decay=8.0, vol=0.5, shape="sine"):
    n = int(SR * dur)
    t = np.arange(n) / SR
    w = np.sin(2 * np.pi * freq * t)
    if shape == "square":
        w = np.sign(w) * 0.6
    return (w * env(n, decay) * vol).astype(np.float32)

def se_don():
    n = int(SR * 0.5)
    t = np.arange(n) / SR
    sweep = np.sin(2 * np.pi * (140 * t - 150 * t * t).clip(0))
    noise = np.random.uniform(-1, 1, n) * env(n, 40) * 0.5
    return ((sweep * env(n, 7) + noise) * 0.9).astype(np.float32)

def se_tick():
    return tone(1200, 0.08, 40, 0.4, "square")

def se_correct():
    a = np.zeros(int(SR * 0.7), np.float32)
    for i, f in enumerate([1047, 1319, 1568, 2093]):
        s = tone(f, 0.4, 9, 0.35)
        o = int(SR * 0.07 * i)
        a[o:o + len(s)] += s[: len(a) - o]
    return a

def se_pop():
    n = int(SR * 0.12)
    t = np.arange(n) / SR
    return (np.sin(2 * np.pi * (500 + 3000 * t) * t) * env(n, 25) * 0.35).astype(np.float32)

def bgm(total):
    n = int(SR * total)
    out = np.zeros(n, np.float32)
    beat = 60 / BPM
    arp = [440, 523, 659, 523, 392, 494, 587, 494, 349, 440, 523, 440, 392, 494, 587, 784]
    bass = [110, 110, 131, 98]
    i = 0
    while i * beat < total:
        o = int(i * beat * SR)
        k = tone(60, 0.18, 22, 0.5)
        out[o:o + len(k)] += k[: n - o]
        b = tone(bass[(i // 4) % 4], beat * 0.9, 6, 0.18, "square")
        out[o:o + len(b)] += b[: n - o]
        for j in (0, 1):
            a_o = o + int(j * beat / 2 * SR)
            an = tone(arp[(i * 2 + j) % len(arp)], beat * 0.4, 14, 0.07, "square")
            if a_o < n:
                out[a_o:a_o + len(an)] += an[: n - a_o]
        h_o = o + int(beat / 2 * SR)
        if h_o < n:
            hh = (np.random.uniform(-1, 1, int(SR * 0.04)) * env(int(SR * 0.04), 90) * 0.12).astype(np.float32)
            out[h_o:h_o + len(hh)] += hh[: n - h_o]
        i += 1
    return out * 0.35


# ---------- timeline ----------
def build(script):
    """台本を時刻つきイベント列に展開する。"""
    ev, sfx, t = [], [], 0.0
    qn = 0
    nq = sum(1 for s in script["scenes"] if s["type"] == "quiz")

    def say(spk, text, read=None, **kw):
        nonlocal t
        a = tts(read or text.replace("『", "").replace("』", ""), spk)
        d = len(a) / SR + 0.03
        ev.append(dict(t=t, d=d, spk=spk, text=text, audio=a, **kw))
        t += d

    for sc in script["scenes"]:
        if sc["type"] == "talk":
            for i, l in enumerate(sc["lines"]):
                first = i == 0
                if first:
                    sfx.append((t, se_don()))
                say(l["spk"], l["text"], l.get("read"), head=sc["head"], q=None,
                    flash=RED if first else None, shake=first, bg=sc.get("bg", 0))
        elif sc["type"] == "advice":
            st = dict(label=sc["label"], judge=sc.get("judge", ""), bad=sc["bad"], good=sc["good"], show_good=False,
                      titles=sc.get("titles"), icons=sc.get("icons"), palette=sc.get("palette"))
            for i, l in enumerate(sc["lines"]):
                first = i == 0
                turn = l.get("show") == "good"
                if turn:
                    st["show_good"] = True
                    sfx.append((t + 0.05, se_correct()))
                if first or turn:
                    sfx.append((t, se_don()))
                say(l["spk"], l["text"], l.get("read"), head="", q=None, advice=dict(st, turn=turn), bg=sc.get("bg", 3),
                    flash=(RED if first else WHITE if turn else None), shake=first or turn,
                    stamp=l.get("stamp", "メモれ！" if turn else None))
        elif sc["type"] == "score":
            total = sum(v for _, v in sc["items"])
            st = dict(items=sc["items"], shown=0, total=None, rank=sc["rank"], label=sc["label"], sum=total,
                      max=sc.get("max", 20), judge=sc.get("judge", ""), future=None)
            if sc.get("fast"):
                st.update(shown=len(sc["items"]), total=total, future=sc.get("future"), fast=True)
                for i, l in enumerate(sc["lines"]):
                    first = i == 0
                    if first:
                        sfx.append((t, se_don()))
                        sfx.append((t + 0.05, se_correct()))
                    say(l["spk"], l["text"], l.get("read"), head="", q=None, score=dict(st, first=first, ffirst=first),
                        bg=sc.get("bg", 2), flash=None, shake=first,
                        stamp=l.get("stamp", "出た…！" if first else None))
                continue
            sfx.append((t, se_pop()))
            intro = sc["intro"]
            say(intro["spk"], intro["text"], intro.get("read"), head="", q=None, score=dict(st), bg=sc.get("bg", 2))
            for i in range(len(sc["items"])):
                sfx.append((t, tone(500 + i * 120, 0.25, 12, 0.4, "square")))
                ev.append(dict(t=t, d=0.3, spk=None, text="", audio=None, head="", q=None,
                               score=dict(st, shown=i + 1), bg=sc.get("bg", 2)))
                t += 0.3
            st.update(shown=len(sc["items"]), total=total)
            for i, l in enumerate(sc["lines"]):
                first = i == 0
                fut = l.get("show") == "future"
                if fut:
                    st["future"] = sc["future"]
                if first or fut:
                    sfx.append((t, se_don()))
                    sfx.append((t + 0.05, se_correct()))
                say(l["spk"], l["text"], l.get("read"), head="", q=None, score=dict(st, first=first, ffirst=fut),
                    bg=sc.get("bg", 2), flash=(RED if first else WHITE if fut else None), shake=first or fut,
                    stamp=l.get("stamp", "出た…！" if first else None))
        else:
            qn += 1
            q = dict(n=qn, total=nq, opts=sc["opts"], ans=sc["ans"], reveal=False, count=None, badge=sc.get("badge"))
            sfx.append((t, se_pop()))
            if sc.get("hook"):
                h = sc["hook"]
                say(h["spk"], h["text"], h.get("read"), head=sc["q"], q=dict(q, static=True), bg=qn)
            else:
                say(CAST[0], sc["q"], sc.get("q_read"), head=sc["q"], q=dict(q), bg=qn)
            for c in (3, 2, 1):
                sfx.append((t, se_tick()))
                ev.append(dict(t=t, d=0.34, spk=None, text="", audio=None, head=sc["q"],
                               q=dict(q, count=c), bg=qn, pop=True))
                t += 0.34
            q["reveal"] = True
            for i, l in enumerate(sc["lines"]):
                first = i == 0
                if first:
                    sfx.append((t, se_don()))
                    sfx.append((t + 0.05, se_correct()))
                say(l["spk"], l["text"], l.get("read"), head=sc["q"], q=dict(q), bg=qn,
                    flash=WHITE if first else None, shake=first, confetti=first,
                    stamp=l.get("stamp", STAMPS[qn % len(STAMPS)] if first else None))
    return ev, sfx, t + 0.4


# ---------- drawing ----------
def seg_text(text):
    """『』で囲まれた部分を強調セグメントに分ける。"""
    segs, emph, buf = [], False, ""
    for ch in text:
        if ch in "『』":
            if buf:
                segs.append((buf, emph))
            buf, emph = "", ch == "『"
        else:
            buf += ch
    if buf:
        segs.append((buf, emph))
    return segs

def layout(text, size, maxw):
    f = font(size)
    lines, cur, cw = [], [], 0
    for s, e in seg_text(text):
        for ch in s:
            if ch == "\n":
                lines.append((cur, cw))
                cur, cw = [], 0
                continue
            w = f.getlength(ch)
            if cw + w > maxw and cur and ch not in "、。！？」…":
                lines.append((cur, cw))
                cur, cw = [], 0
            cur.append((ch, e, w))
            cw += w
    if cur:
        lines.append((cur, cw))
    return lines

def text_layer(text, size, maxw, color=WHITE, emph=YELLOW, stroke=10, nvis=None):
    lines = layout(text, size, maxw)
    lh = int(size * 1.25)
    im = Image.new("RGBA", (maxw + stroke * 4, lh * len(lines) + stroke * 4), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    f = font(size)
    n = 0
    for i, (chars, lw) in enumerate(lines):
        x = (im.width - lw) / 2
        for ch, e, w in chars:
            if nvis is None or n < nvis:
                d.text((x, stroke + i * lh), ch, font=f, fill=emph if e else color,
                       stroke_width=stroke, stroke_fill=BLACK)
            x += w
            n += 1
    return im

def fit_size(text, maxw, maxh, sizes):
    for s in sizes:
        lines = layout(text, s, maxw)
        ok_lines = "\n" not in text or len(lines) == text.count("\n") + 1
        if int(s * 1.25) * len(lines) + 32 <= maxh and ok_lines:
            return s
    return sizes[-1]

def speed_lines(seed):
    rnd = random.Random(seed)
    im = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    cx, cy, far = W / 2, 760, 2600
    for _ in range(80):
        a, wd, r0 = rnd.uniform(0, 2 * math.pi), rnd.uniform(0.008, 0.03), rnd.uniform(430, 760)
        d.polygon([(cx + r0 * math.cos(a), cy + r0 * math.sin(a)),
                   (cx + far * math.cos(a - wd), cy + far * math.sin(a - wd)),
                   (cx + far * math.cos(a + wd), cy + far * math.sin(a + wd))], fill=(255, 255, 255, 120))
    return im

def stamp_layer(text):
    im = text_layer(text, 104, 620, color=YELLOW, stroke=14)
    x0, y0, x1, y1 = im.getbbox()
    im = im.crop((max(0, x0 - 34), 0, min(im.width, x1 + 34), im.height))
    bg = Image.new("RGBA", im.size, (0, 0, 0, 0))
    ImageDraw.Draw(bg).rounded_rectangle([0, 6, im.width - 1, im.height - 6], 36, fill=(220, 20, 40, 255), outline=WHITE, width=8)
    bg.alpha_composite(im)
    return bg.rotate(10, expand=True, resample=Image.BICUBIC)

def zoomed(im, s, cx=W / 2, cy=H * 0.42):
    if s <= 1.002:
        return im
    w, h = W / s, H / s
    x0 = min(max(cx - w / 2, 0), W - w)
    y0 = min(max(cy - h / 2, 0), H - h)
    return im.resize((W, H), Image.BILINEAR, box=(x0, y0, x0 + w, y0 + h))

PANEL_COLORS = {"red": ((110, 0, 14), (255, 90, 90)), "green": ((0, 84, 44), (90, 240, 140)),
                "blue": ((0, 40, 110), (120, 200, 255)), "orange": ((110, 50, 0), (255, 180, 60))}
CONFETTI = [(255, 80, 80), (255, 220, 60), (90, 220, 255), (120, 255, 140), (255, 140, 220), (255, 255, 255)]

def fit_layer(text, maxw, maxh, sizes, **kw):
    for s in sizes:
        im = text_layer(text, s, maxw, **kw)
        ok_lines = "\n" not in text or len(layout(text, s, maxw)) == text.count("\n") + 1
        if im.height <= maxh and ok_lines:
            return im
    return im

BG_COLORS = [((70, 0, 10), (10, 0, 30)), ((0, 30, 90), (10, 0, 40)),
             ((70, 0, 80), (10, 0, 30)), ((0, 70, 60), (0, 10, 40)), ((90, 40, 0), (30, 0, 10))]
_bg = {}
def background(idx):
    idx %= len(BG_COLORS)
    if idx not in _bg:
        top, bot = BG_COLORS[idx]
        g = np.linspace(0, 1, H)[:, None, None]
        arr = np.array(top)[None, None, :] * (1 - g) + np.array(bot)[None, None, :] * g
        arr = np.repeat(arr, W + 120, axis=1)
        yy, xx = np.mgrid[0:H, 0:W + 120]
        stripe = (((xx + yy) // 60) % 2) * 14
        _bg[idx] = Image.fromarray((arr + stripe[:, :, None]).clip(0, 255).astype(np.uint8), "RGB")
    return _bg[idx]

def ease_pop(k):
    """出現アニメの拡大率 (kはイベント開始からのフレーム数)。"""
    return [0.5, 0.85, 1.12, 1.05, 1.0][k] if k < 5 else 1.0

def paste_scaled(base, layer, cx, cy, s):
    if s != 1.0:
        layer = layer.resize((max(1, int(layer.width * s)), max(1, int(layer.height * s))), Image.BILINEAR)
    base.paste(layer, (int(cx - layer.width / 2), int(cy - layer.height / 2)), layer)

_cache = {}
def cached(key, fn):
    if key not in _cache:
        _cache[key] = fn()
    return _cache[key]

def render(e, t, total, title):
    k = int((t - e["t"]) * FPS)
    off = int(t * 170) % 120
    im = background(e.get("bg", 0)).crop((off, 0, off + W, H))
    q = e.get("q")
    if (e.get("shake") and k < 16) or (q and q["count"]):
        sv = (int(t * FPS) // 2) % 3
        sl = cached(("sl", sv), lambda: speed_lines(sv))
        im.paste(sl, (0, 0), sl)
    d = ImageDraw.Draw(im)
    wob = 1 + 0.018 * math.sin(t * 8)
    # 上部バー + 進行バー
    d.rectangle([0, 0, W, 120], fill=(0, 0, 0))
    d.text((W / 2, 60), title, font=font(54), fill=YELLOW, anchor="mm")
    d.rectangle([0, 120, W, 138], fill=(60, 60, 60))
    px = int(W * t / total)
    d.rectangle([0, 120, px, 138], fill=RED)
    d.ellipse([px - 16, 113, px + 16, 145], fill=YELLOW, outline=WHITE, width=4)
    if CREDIT:
        d.text((W - 20, 160), CREDIT, font=font(26), fill=(190, 190, 200), anchor="rm")

    head_pop = ease_pop(k) if (q is None or (not q["reveal"] and q["count"] is None)) else 1.0
    if q and q.get("static"):
        head_pop = 1.0
    if q:
        badge = q.get("badge") or f"Q{q['n']} / {q['total']}"
        bw = font(52).getlength(badge) / 2 + 50
        d.rounded_rectangle([W / 2 - bw, 170, W / 2 + bw, 260], 45, fill=RED, outline=WHITE, width=6)
        d.text((W / 2, 215), badge, font=font(52), fill=WHITE, anchor="mm")
        head = cached(("h", e["head"]), lambda: fit_layer(e["head"], 940, 300, (96, 84, 72)))
        paste_scaled(im, head, W / 2, 430, head_pop * wob)
        asking = not q["reveal"] and q["count"] is None
        for i, opt in enumerate(q["opts"]):
            y = 620 + i * 160
            is_ans = i == q["ans"]
            dx = 0
            if asking and not q.get("static"):
                p = min(1.0, max(0.0, (k - i * 3) / 6))
                dx = int((1 - p) ** 2 * W * (1 if i % 2 == 0 else -1))
            elif q["count"]:
                dx = int(math.sin(t * 26 + i * 2) * 7)
            elif e.get("shake") and not is_ans and k < 9:
                dx = int(random.uniform(-16, 16))
            if q["reveal"]:
                fill = (20, 170, 70) if is_ans else (45, 45, 55)
                tc = WHITE if is_ans else (120, 120, 130)
            else:
                fill, tc = (245, 245, 255), (20, 20, 40)
            grow = int(6 + 9 * abs(math.sin(t * 9))) if (q["reveal"] and is_ans) else 0
            d.rounded_rectangle([70 - grow + dx, y - grow, W - 70 + grow + dx, y + 130 + grow], 30, fill=fill,
                                outline=YELLOW if (q["reveal"] and is_ans) else BLACK, width=8)
            d.text((120 + dx, y + 65), "ABC"[i], font=font(80), fill=RED if not q["reveal"] else tc, anchor="lm")
            d.text((230 + dx, y + 65), opt, font=font(64), fill=tc, anchor="lm")
            if q["reveal"] and is_ans:
                d.text((W - 150 + dx, y + 65), "正解", font=font(56), fill=YELLOW, anchor="mm")
        if q["count"]:
            s = ease_pop(k) * (1.25 - 0.25 * min(1.0, k / 8))
            num = cached(("c", q["count"]), lambda: text_layer(str(q["count"]), 300, 400, color=YELLOW, stroke=16))
            paste_scaled(im, num, W / 2, 1230, s)
    elif e.get("score"):
        st = e["score"]
        ttl = cached(("st", st["label"]), lambda: text_layer(st["label"], 88, 980, color=YELLOW, stroke=12))
        paste_scaled(im, ttl, W / 2, 228, 1.0)
        if st["judge"]:
            d.rounded_rectangle([110, 290, W - 110, 344], 27, fill=WHITE)
            d.text((W / 2, 317), st["judge"], font=font(34), fill=(160, 0, 20), anchor="mm")
        n = len(st["items"])
        for i, (name, val) in enumerate(st["items"]):
            y = 362 + i * 102
            d.rounded_rectangle([50, y, W - 50, y + 88], 22, fill=(0, 0, 0), outline=(90, 90, 110), width=4)
            d.text((80, y + 44), name, font=font(46), fill=WHITE, anchor="lm")
            d.rounded_rectangle([470, y + 23, 880, y + 65], 21, fill=(60, 60, 75))
            if i < st["shown"]:
                if st.get("fast"):
                    grow = min(1.0, (k + 1) / 12) if st.get("first") else 1.0
                else:
                    grow = min(1.0, (k + 1) / 10) if (i == st["shown"] - 1 and st["total"] is None) else 1.0
                frac = val / st["max"] * grow
                col = (255, int(230 - 190 * val / st["max"]), 40)
                d.rounded_rectangle([470, y + 23, 470 + max(42, int(410 * frac)), y + 65], 21, fill=col)
                d.text((W - 80, y + 44), str(int(round(val * grow))), font=font(58), fill=col, anchor="rm")
        y0 = 362 + n * 102 + 6
        if st["total"] is not None:
            shown = int(st["total"] * min(1.0, (k + 1) / 14)) if st.get("first") else st["total"]
            d.rounded_rectangle([50, y0, W - 50, y0 + 170], 30, fill=(120, 0, 10), outline=YELLOW, width=8)
            d.text((84, y0 + 85), "地獄指数", font=font(50), fill=WHITE, anchor="lm")
            d.text((330, y0 + 80), f"{shown}", font=font(150), fill=YELLOW, anchor="lm", stroke_width=10, stroke_fill=BLACK)
            d.text((330 + font(150).getlength(str(st["total"])) + 14, y0 + 112), "点", font=font(60), fill=WHITE, anchor="lm")
            if not st.get("first") or k >= 14:
                d.text((W - 84, y0 + 85), st["rank"], font=font(72), fill=WHITE, anchor="rm", stroke_width=8, stroke_fill=BLACK)
        if st["future"] is not None:
            y1 = y0 + 184
            d.rounded_rectangle([50, y1, W - 50, y1 + 120], 30, fill=(0, 40, 110), outline=(120, 200, 255), width=8)
            d.text((84, y1 + 60), "将来性", font=font(54), fill=WHITE, anchor="lm")
            lit = st["future"] if not st.get("ffirst") else min(st["future"], k // 4 + 1)
            for j in range(5):
                pts = chars.star(420 + j * 118, y1 + 60, 50)
                d.polygon(pts, fill=YELLOW if j < lit else (70, 80, 110), outline=BLACK)
    elif e.get("advice"):
        st = e["advice"]
        ttl = cached(("st", st["label"]), lambda: text_layer(st["label"], 88, 980, color=YELLOW, stroke=12))
        paste_scaled(im, ttl, W / 2, 228, 1.0)
        if st["judge"]:
            d.rounded_rectangle([110, 290, W - 110, 344], 27, fill=WHITE)
            d.text((W / 2, 317), st["judge"], font=font(34), fill=(160, 0, 20), anchor="mm")
        titles = st.get("titles") or ["ここがダメ", "こうすればいい"]
        icons = st.get("icons") or ["x", "o"]
        cols = [PANEL_COLORS[c] for c in (st.get("palette") or ["red", "green"])]
        panels = [(titles[0], st["bad"], *cols[0], 366, icons[0] == "x", False)]
        if st["show_good"]:
            panels.append((titles[1], st["good"], *cols[1], 730, icons[1] == "x", st.get("turn")))
        for name, rows, fill, edge, y, bad, pop in panels:
            if pop and k < 5:
                continue_scale = ease_pop(k)
            else:
                continue_scale = 1.0
            hgt = int(346 * min(1.0, continue_scale))
            d.rounded_rectangle([50, y, W - 50, y + hgt], 30, fill=fill, outline=edge, width=8)
            if hgt < 346:
                continue
            cx, cy = 110, y + 58
            if bad:
                d.line([(cx - 26, cy - 26), (cx + 26, cy + 26)], fill=edge, width=14)
                d.line([(cx - 26, cy + 26), (cx + 26, cy - 26)], fill=edge, width=14)
            else:
                d.ellipse([cx - 30, cy - 30, cx + 30, cy + 30], outline=edge, width=12)
            d.text((165, cy), name, font=font(60), fill=edge, anchor="lm")
            for i, row in enumerate(rows):
                lay = cached(("adv", row), lambda: fit_layer(row, 900, 112, (50, 44, 40), stroke=6))
                paste_scaled(im, lay, W / 2, y + 160 + i * 118, 1.0)
    else:
        head = cached(("H", e["head"]), lambda: fit_layer(e["head"], 900, 800, (150, 130, 110, 96, 84)))
        paste_scaled(im, head, W / 2, 620, head_pop * wob)

    # セリフ帯
    if e["spk"]:
        csz = cached(("ssz", e["text"]), lambda: fit_size(e["text"], 960, 220, (64, 56, 48)))
        nch = sum(len(sg) for sg, _ in seg_text(e["text"]))
        nvis = min(nch, (int(nch * (t - e["t"]) / (e["d"] * 0.55)) // 2 + 1) * 2)
        if q and q.get("static"):
            nvis = nch
        cap = cached(("s", e["text"], nvis), lambda: text_layer(e["text"], csz, 960, stroke=8, nvis=nvis))
        d.rounded_rectangle([40, 1100, W - 40, 1340], 30, fill=(0, 0, 0), outline=SPK_COLOR[e["spk"]], width=8)
        paste_scaled(im, cap, W / 2, 1220, 1.0)

    # キャラ
    for kind, cx, phase in ((CAST[0], 275, 0.0), (CAST[1], 805, 1.3)):
        active = e["spk"] == kind
        lit = active or e["spk"] is None
        mouth = int(abs(math.sin(t * 24)) * 2.99) if active else 0
        blink = ((t + phase + 1.1) % 2.8) < 0.12
        if e.get("shake") and k < 25:
            expr = "smug" if active else "surprised"
        elif active and q and q["reveal"]:
            expr = "smug" if kind == CAST[1] else "normal"
        else:
            expr = "normal"
        scale = 0.82 if active else 0.68
        tilt = int(round(2 * math.sin(t * 9 + phase))) * 2 if active else 0
        sq = int(round(math.sin(t * 18))) if active else 0
        def make(kind=kind, mouth=mouth, expr=expr, blink=blink, lit=lit, scale=scale, tilt=tilt, sq=sq):
            b = chars.sprite(kind, mouth, expr, blink)
            if not lit:
                b = chars.dimmed(b)
            b = b.resize((int(b.width * scale * (1 - sq * 0.03)), int(b.height * scale * (1 + sq * 0.04))), Image.LANCZOS)
            return b.rotate(tilt, expand=True, resample=Image.BICUBIC) if tilt else b
        sp = cached(("sp", kind, mouth, expr, blink, lit, scale, tilt, sq), make)
        if active:
            hop = int(math.sin(math.pi * k / 7) * 80) if k < 7 else int(abs(math.sin(t * 10)) * 20)
        elif e.get("shake") and k < 10:
            hop = int(math.sin(math.pi * k / 10) * 110)
        else:
            hop = int(math.sin(t * 3 + phase) * 6)
        im.paste(sp, (cx - sp.width // 2, 1912 - sp.height - hop), sp)

    if e.get("stamp") and k < 28 and e["spk"]:
        st_im = cached(("stamp", e["stamp"]), lambda: stamp_layer(e["stamp"]))
        lx = 275 if e["spk"] == CAST[1] else 805
        hw = st_im.width * 0.56 + 10
        paste_scaled(im, st_im, min(max(lx, hw), W - hw), 1420, ease_pop(k) * (1 + 0.04 * math.sin(t * 30)))
    if e.get("confetti") and k < 45:
        rnd = random.Random(int(e["t"] * 1000))
        tt = k / FPS
        y0 = 620 + q["ans"] * 160 + 65
        for _ in range(90):
            ang, spd, sz = rnd.uniform(-math.pi, 0), rnd.uniform(400, 1700), rnd.randint(14, 30)
            col, x0 = rnd.choice(CONFETTI), rnd.uniform(200, W - 200)
            x = x0 + math.cos(ang) * spd * tt
            y = y0 + math.sin(ang) * spd * tt + 2200 * tt * tt
            if rnd.random() < 0.5:
                d.rectangle([x, y, x + sz, y + sz * 0.6], fill=col)
            else:
                d.ellipse([x, y, x + sz * 0.8, y + sz * 0.8], fill=col)

    if e.get("shake") and k < 5:
        im = zoomed(im, 1 + [0.13, 0.09, 0.055, 0.026, 0.01][k])
    if q and q["count"] and k < 3:
        im = Image.blend(im, Image.new("RGB", im.size, WHITE), 0.3 * (1 - k / 3))
    if e.get("shake") and k < 8:
        amp = 26 * (1 - k / 8)
        im = im.transform(im.size, Image.AFFINE, (1, 0, random.uniform(-amp, amp), 0, 1, random.uniform(-amp, amp)))
    if e.get("flash") and k < 6:
        ov = Image.new("RGB", im.size, e["flash"])
        im = Image.blend(im, ov, 0.7 * (1 - k / 6))
    return im


def main(script_path, out_path):
    script = json.load(open(script_path, encoding="utf-8"))
    global CREDIT
    CAST[:] = script.get("cast", CAST)
    CREDIT = script.get("credit", "")
    random.seed(0)
    np.random.seed(0)
    ev, sfx, total = build(script)

    audio = bgm(total)
    for e in ev:
        if e["audio"] is not None:
            o = int(e["t"] * SR)
            audio[o:o + len(e["audio"])] += e["audio"][: len(audio) - o]
    for t0, s in sfx:
        o = int(t0 * SR)
        audio[o:o + len(s)] += s[: len(audio) - o] * 0.6
    audio = np.clip(audio, -1, 1)
    wav_path = out_path + ".wav"
    with wave.open(wav_path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((audio * 32767).astype(np.int16).tobytes())

    ff = subprocess.Popen(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
         "-r", str(FPS), "-i", "-", "-i", wav_path, "-c:v", "libx264", "-preset", "medium", "-crf", "20",
         "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", out_path],
        stdin=subprocess.PIPE)
    idx = 0
    for f in range(int(total * FPS)):
        t = f / FPS
        while idx + 1 < len(ev) and t >= ev[idx + 1]["t"]:
            idx += 1
        ff.stdin.write(render(ev[idx], t, total, script["title"]).tobytes())
    ff.stdin.close()
    ff.wait()
    os.remove(wav_path)
    print(f"{out_path}: {total:.1f}s, {len(ev)} events")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
