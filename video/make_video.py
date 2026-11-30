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
VV_SPEED = 1.3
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
    beat = 60 / 140
    bass = [110, 110, 131, 98]
    i = 0
    while i * beat < total:
        o = int(i * beat * SR)
        k = tone(60, 0.18, 22, 0.5)
        out[o:o + len(k)] += k[: n - o]
        b = tone(bass[(i // 4) % 4], beat * 0.9, 6, 0.18, "square")
        out[o:o + len(b)] += b[: n - o]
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
        d = len(a) / SR + 0.12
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
            st = dict(label=sc["label"], judge=sc.get("judge", ""), bad=sc["bad"], good=sc["good"], show_good=False)
            for i, l in enumerate(sc["lines"]):
                first = i == 0
                turn = l.get("show") == "good"
                if turn:
                    st["show_good"] = True
                    sfx.append((t + 0.05, se_correct()))
                if first or turn:
                    sfx.append((t, se_don()))
                say(l["spk"], l["text"], l.get("read"), head="", q=None, advice=dict(st, turn=turn), bg=sc.get("bg", 3),
                    flash=(RED if first else WHITE if turn else None), shake=first or turn)
        elif sc["type"] == "score":
            total = sum(v for _, v in sc["items"])
            st = dict(items=sc["items"], shown=0, total=None, rank=sc["rank"], label=sc["label"], sum=total,
                      max=sc.get("max", 20), judge=sc.get("judge", ""), future=None)
            sfx.append((t, se_pop()))
            intro = sc["intro"]
            say(intro["spk"], intro["text"], intro.get("read"), head="", q=None, score=dict(st), bg=sc.get("bg", 2))
            for i in range(len(sc["items"])):
                sfx.append((t, tone(500 + i * 120, 0.25, 12, 0.4, "square")))
                ev.append(dict(t=t, d=0.5, spk=None, text="", audio=None, head="", q=None,
                               score=dict(st, shown=i + 1), bg=sc.get("bg", 2)))
                t += 0.5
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
                    bg=sc.get("bg", 2), flash=(RED if first else WHITE if fut else None), shake=first or fut)
        else:
            qn += 1
            q = dict(n=qn, total=nq, opts=sc["opts"], ans=sc["ans"], reveal=False, count=None)
            sfx.append((t, se_pop()))
            say(CAST[0], sc["q"], sc.get("q_read"), head=sc["q"], q=dict(q), bg=qn)
            for c in (3, 2, 1):
                sfx.append((t, se_tick()))
                ev.append(dict(t=t, d=0.5, spk=None, text="", audio=None, head=sc["q"],
                               q=dict(q, count=c), bg=qn, pop=True))
                t += 0.5
            q["reveal"] = True
            for i, l in enumerate(sc["lines"]):
                first = i == 0
                if first:
                    sfx.append((t, se_don()))
                    sfx.append((t + 0.05, se_correct()))
                say(l["spk"], l["text"], l.get("read"), head=sc["q"], q=dict(q), bg=qn,
                    flash=WHITE if first else None, shake=first)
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

def text_layer(text, size, maxw, color=WHITE, emph=YELLOW, stroke=10):
    lines = layout(text, size, maxw)
    lh = int(size * 1.25)
    im = Image.new("RGBA", (maxw + stroke * 4, lh * len(lines) + stroke * 4), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    f = font(size)
    for i, (chars, lw) in enumerate(lines):
        x = (im.width - lw) / 2
        for ch, e, w in chars:
            d.text((x, stroke + i * lh), ch, font=f, fill=emph if e else color,
                   stroke_width=stroke, stroke_fill=BLACK)
            x += w
    return im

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
        arr = np.repeat(arr, W, axis=1)
        yy, xx = np.mgrid[0:H, 0:W]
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
    im = background(e.get("bg", 0)).copy()
    d = ImageDraw.Draw(im)
    # 上部バー + 進行バー
    d.rectangle([0, 0, W, 120], fill=(0, 0, 0))
    d.text((W / 2, 60), title, font=font(54), fill=YELLOW, anchor="mm")
    d.rectangle([0, 120, W, 138], fill=(60, 60, 60))
    d.rectangle([0, 120, int(W * t / total), 138], fill=RED)
    if CREDIT:
        d.text((W - 20, 160), CREDIT, font=font(26), fill=(190, 190, 200), anchor="rm")

    q = e.get("q")
    head_pop = ease_pop(k) if (q is None or (not q["reveal"] and q["count"] is None)) else 1.0
    if q:
        badge = f"Q{q['n']} / {q['total']}"
        d.rounded_rectangle([W / 2 - 170, 170, W / 2 + 170, 260], 45, fill=RED, outline=WHITE, width=6)
        d.text((W / 2, 215), badge, font=font(60), fill=WHITE, anchor="mm")
        head = cached(("h", e["head"]), lambda: fit_layer(e["head"], 980, 300, (96, 84, 72)))
        paste_scaled(im, head, W / 2, 430, head_pop)
        for i, opt in enumerate(q["opts"]):
            y = 620 + i * 160
            is_ans = i == q["ans"]
            if q["reveal"]:
                fill = (20, 170, 70) if is_ans else (45, 45, 55)
                tc = WHITE if is_ans else (120, 120, 130)
            else:
                fill, tc = (245, 245, 255), (20, 20, 40)
            grow = 14 if (q["reveal"] and is_ans and k < 6) else 0
            d.rounded_rectangle([70 - grow, y - grow, W - 70 + grow, y + 130 + grow], 30, fill=fill,
                                outline=YELLOW if (q["reveal"] and is_ans) else BLACK, width=8)
            d.text((120, y + 65), "ABC"[i], font=font(80), fill=RED if not q["reveal"] else tc, anchor="lm")
            d.text((230, y + 65), opt, font=font(64), fill=tc, anchor="lm")
            if q["reveal"] and is_ans:
                d.text((W - 150, y + 65), "正解", font=font(56), fill=YELLOW, anchor="mm")
        if q["count"]:
            s = ease_pop(k)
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
        panels = [("ここがダメ", st["bad"], (110, 0, 14), (255, 90, 90), 366, True, False)]
        if st["show_good"]:
            panels.append(("こうすればいい", st["good"], (0, 84, 44), (90, 240, 140), 730, False, st.get("turn")))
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
        head = cached(("H", e["head"]), lambda: fit_layer(e["head"], 980, 800, (150, 130, 110, 96, 84)))
        paste_scaled(im, head, W / 2, 620, head_pop)

    # セリフ帯
    if e["spk"]:
        cap = cached(("s", e["text"]), lambda: fit_layer(e["text"], 960, 220, (64, 56, 48), stroke=8))
        d.rounded_rectangle([40, 1100, W - 40, 1340], 30, fill=(0, 0, 0), outline=SPK_COLOR[e["spk"]], width=8)
        paste_scaled(im, cap, W / 2, 1220, min(1.0, ease_pop(k)))

    # キャラ
    for kind, cx, phase in ((CAST[0], 275, 0.0), (CAST[1], 805, 1.3)):
        active = e["spk"] == kind
        lit = active or e["spk"] is None
        mouth = int(abs(math.sin(t * 20)) * 2.99) if active else 0
        blink = ((t + phase) % 2.8) < 0.12
        if e.get("shake") and k < 25:
            expr = "smug" if active else "surprised"
        elif active and q and q["reveal"]:
            expr = "smug" if kind == CAST[1] else "normal"
        else:
            expr = "normal"
        scale = 0.80 if active else 0.68
        sp = cached(("sp", kind, mouth, expr, blink, lit, scale), lambda: (lambda b: b.resize(
            (int(b.width * scale), int(b.height * scale)), Image.LANCZOS))(
            chars.sprite(kind, mouth, expr, blink) if lit else chars.dimmed(chars.sprite(kind, mouth, expr, blink))))
        bob = int(abs(math.sin(t * 9)) * 22) if active else 0
        im.paste(sp, (cx - sp.width // 2, 1912 - sp.height - bob), sp)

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
