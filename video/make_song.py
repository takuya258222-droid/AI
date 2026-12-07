"""ずんだもんが歌う「あるある」ショートを台本JSONから生成する。曲・効果音は全て自作。
usage: python3 make_song.py song.json out.mp4
"""
import io, json, math, os, random, subprocess, sys, wave
import numpy as np
from PIL import Image, ImageDraw
import make_video as mv
import make_news as mn

W, H, FPS, SR = mv.W, mv.H, mv.FPS, mv.SR
YELLOW, WHITE, BLACK, RED = (255, 230, 0), (255, 255, 255), (0, 0, 0), (230, 20, 45)
font, cached = mv.font, mv.cached

BPM = 120
BEAT = 60 / BPM
BAR = BEAT * 4
SIX = BEAT / 4
NOTE = {"A3": 220.0, "B3": 246.94, "C4": 261.63, "D4": 293.66, "E4": 329.63, "F4": 349.23, "G4": 392.0,
        "A4": 440.0, "B4": 493.88, "C5": 523.25, "D5": 587.33}
CHORDS = [("C", ["C4", "E4", "G4", "C5"], 130.81), ("G", ["D4", "G4", "B4", "D5"], 98.0),
          ("Am", ["C4", "E4", "A4", "C5"], 110.0), ("F", ["C4", "F4", "A4", "C5"], 87.31)]
CONTOUR = [1, 2, 3, 2, 1, 2, 3, 3, 2, 1, 0, 1, 2, 2, 1, 0]


# ---------- vocal ----------
FRAME_RATE = 93.75
PENTA = [60, 62, 64, 67, 69, 72]
MELODY = [2, 2, 3, 4, 3, 2, 1, 2, 3, 3, 2, 1, 2, 1, 0, 1, 2, 2, 3, 4, 3, 2, 1, 1]
_sing = None

def singer():
    global _sing
    if _sing is None:
        import pyopenjtalk
        from voicevox_core.blocking import Onnxruntime, OpenJtalk, Synthesizer, VoiceModelFile
        ort = Onnxruntime.load_once(filename=os.path.join(mv.VV_DIR, "libvoicevox_onnxruntime.so"))
        dic = pyopenjtalk.OPEN_JTALK_DICT_DIR
        _sing = Synthesizer(ort, OpenJtalk(dic.decode() if isinstance(dic, bytes) else dic))
        with VoiceModelFile.open(os.path.join(mv.VV_DIR, "s0.vvm")) as m:
            _sing.load_voice_model(m)
    return _sing

def moras_of(kana):
    mv.vv_tts("あ", 3)
    q = mv._vv.create_audio_query(kana.replace(" ", "").replace("？", "").replace("、", "").replace("！", ""), 3)
    return [m.text for ap in q.accent_phrases for m in ap.moras]

def place(kana, bar0, bars):
    """モーラを16分音符の枠に割り付け、(開始秒, 長さ秒, 歌詞, MIDIキー) のリストを返す。"""
    ms = moras_of(kana)
    n = len(ms)
    total16 = bars * 16
    last = 3
    avail = total16 - last - 1
    base, rem = divmod(avail, n - 1)
    slots = [base + (1 if (i * rem) // (n - 1) != ((i + 1) * rem) // (n - 1) else 0) for i in range(n - 1)] + [last]
    end_key = 67 if (bar0 // 2) % 2 == 0 else 60
    notes, pos = [], 0
    for i, (m, sl) in enumerate(zip(ms, slots)):
        key = end_key if i == n - 1 else PENTA[MELODY[i % len(MELODY)]]
        notes.append((bar0 * BAR + pos * SIX, sl * SIX, m, key))
        pos += sl
    return notes

def sing_song(all_notes, total):
    from voicevox_core import Note, Score
    lead = 8
    score, cur = [Note(lead, "")], lead
    def fr(sec):
        return int(round(sec * FRAME_RATE)) + lead
    for st, du, lyr, key in all_notes:
        a, b = fr(st), fr(st + du)
        if a > cur:
            score.append(Note(a - cur, ""))
            cur = a
        if lyr == "ッ":
            score.append(Note(b - cur, ""))
        else:
            score.append(Note(b - cur, lyr, key=key))
        cur = b
    score.append(Note(max(8, fr(total) - cur), ""))
    syn = singer()
    faq = syn.create_sing_frame_audio_query(Score(score), 6000)
    data = syn.frame_synthesis(faq, 3003)
    with wave.open(io.BytesIO(data)) as w:
        sr = w.getframerate()
        x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768.0
    nn = int(len(x) * SR / sr)
    x = np.interp(np.arange(nn) * sr / SR, np.arange(len(x)), x).astype(np.float32)
    x = x[int(lead / FRAME_RATE * SR):]
    return x / (np.abs(x).max() + 1e-6) * 0.85


# ---------- instruments / sfx ----------
def env(n, decay):
    return np.exp(-np.arange(n) / SR * decay)

def osc(freq, dur, shape="saw"):
    t = np.arange(int(SR * dur)) / SR
    ph = (t * freq) % 1.0
    if shape == "saw":
        return 2 * ph - 1
    if shape == "square":
        return np.where(ph < 0.5, 1.0, -1.0)
    return np.sin(2 * np.pi * freq * t)

def add(buf, t0, s, vol=1.0):
    o = int(t0 * SR)
    if o >= len(buf) or o < 0:
        return
    s = s[: len(buf) - o]
    buf[o:o + len(s)] += s * vol

def kick():
    n = int(SR * 0.22)
    t = np.arange(n) / SR
    f = 50 + 90 * np.exp(-t * 30)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 12)

def noise(dur, decay, hp=True):
    n = int(SR * dur)
    x = np.random.uniform(-1, 1, n)
    if hp:
        x = np.diff(x, prepend=0)
    return x * env(n, decay)

def keyclick():
    n = int(SR * 0.035)
    x = np.diff(np.random.uniform(-1, 1, n), prepend=0) * env(n, 160)
    x += np.sin(2 * np.pi * random.uniform(1800, 2600) * np.arange(n) / SR) * env(n, 220) * 0.4
    return x * 0.8

def phone_ring(dur=1.6):
    t = np.arange(int(SR * dur)) / SR
    tone = 0.5 * (np.sin(2 * np.pi * 1300 * t) + np.sin(2 * np.pi * 1500 * t))
    gate = ((t * 16) % 1 < 0.5) & ((t % 0.8) < 0.5)
    return tone * gate * 0.35

def ping():
    a = osc(1568, 0.25, "sine") * env(int(SR * 0.25), 12)
    b = osc(2093, 0.3, "sine") * env(int(SR * 0.3), 10)
    out = np.zeros(int(SR * 0.4))
    out[: len(a)] += a
    out[int(SR * 0.08): int(SR * 0.08) + len(b)] += b
    return out * 0.4

def buzzer():
    return osc(110, 0.6, "square") * 0.25 * (1 - np.exp(-np.arange(int(SR * 0.6)) / SR * 200))

def sparkle():
    out = np.zeros(int(SR * 0.7))
    for i, f in enumerate([1319, 1568, 2093, 2637]):
        s = osc(f, 0.35, "sine") * env(int(SR * 0.35), 9)
        o = int(SR * 0.07 * i)
        out[o:o + len(s)] += s
    return out * 0.3

def backing(total, nbars):
    buf = np.zeros(int(SR * total), np.float32)
    for b in range(nbars):
        name, tones, root = CHORDS[b % 4]
        for q in range(4):
            t0 = b * BAR + q * BEAT
            add(buf, t0, kick(), 0.9)
            if q in (1, 3):
                add(buf, t0, noise(0.12, 30), 0.35)
            add(buf, t0 + BEAT / 2, noise(0.03, 120), 0.12)
            add(buf, t0 + BEAT / 2, sum(osc(NOTE[n] / 2, 0.18) for n in tones[:3]) * env(int(SR * 0.18), 14), 0.05)
        for e in range(8):
            s = osc(root, BEAT / 2 * 0.9, "square") * env(int(SR * BEAT / 2 * 0.9), 6)
            add(buf, b * BAR + e * BEAT / 2, s, 0.12)
    return buf


# ---------- visuals ----------
BG = [(255, 94, 140), (60, 170, 255), (255, 170, 40), (120, 200, 80), (170, 110, 255), (255, 90, 90), (40, 200, 190)]

def background(idx, t):
    c = BG[idx % len(BG)]
    im = Image.new("RGB", (W, H), c)
    d = ImageDraw.Draw(im, "RGBA")
    off = int(t * 120) % 160
    for x in range(-H, W + H, 160):
        d.polygon([(x + off, 0), (x + off + 70, 0), (x + off + 70 - H, H), (x + off - H, H)], fill=(255, 255, 255, 38))
    return im

def rr(d, box, r, fill, outline=BLACK, width=8):
    d.rounded_rectangle(box, r, fill=fill, outline=outline, width=width)

def big_text(im, text, cx, cy, maxw, sizes, color=WHITE, stroke=12, scale=1.0):
    lay = cached(("bt", text, maxw, color), lambda: mv.fit_layer(text, maxw, 600, sizes, color=color, stroke=stroke))
    mv.paste_scaled(im, lay, cx, cy, scale)

def stamp_img(text, color=RED):
    lay = mv.text_layer(text, 170, 3000, color=WHITE, stroke=12)
    x0, _, x1, _ = lay.getbbox()
    lay = lay.crop((max(0, x0 - 30), 0, min(lay.width, x1 + 30), lay.height))
    bg = Image.new("RGBA", (lay.width + 40, lay.height + 30), (0, 0, 0, 0))
    ImageDraw.Draw(bg).rounded_rectangle([0, 0, bg.width - 1, bg.height - 1], 30, fill=color + (255,), outline=WHITE, width=10)
    bg.alpha_composite(lay, (20, 15))
    return bg.rotate(-8, expand=True, resample=Image.BICUBIC)

def monitor(d, x0, y0, x1, y1):
    rr(d, (x0, y0, x1, y1), 26, (40, 44, 60))
    rr(d, (x0 + 20, y0 + 20, x1 - 20, y1 - 20), 14, (245, 248, 255), outline=(40, 44, 60), width=2)
    d.rectangle([(x0 + x1) / 2 - 40, y1, (x0 + x1) / 2 + 40, y1 + 50], fill=(40, 44, 60))
    d.rounded_rectangle([(x0 + x1) / 2 - 140, y1 + 45, (x0 + x1) / 2 + 140, y1 + 70], 10, fill=(40, 44, 60))

def scene_title(im, d, sc, p, t):
    big_text(im, sc["big"], 540, 640, 960, (170, 150, 130), color=YELLOW, scale=1 + 0.03 * math.sin(t * 2 * math.pi / BEAT))

def scene_phone(im, d, sc, p, t):
    sh = math.sin(t * 60) * 10 if (p % 0.8) < 0.5 and p < 2.4 else 0
    x0, y0 = 360 + sh, 400
    rr(d, (x0, y0, x0 + 360, y0 + 640), 50, (30, 30, 40))
    rr(d, (x0 + 22, y0 + 60, x0 + 338, y0 + 580), 20, (235, 245, 255), outline=(30, 30, 40), width=2)
    d.text((x0 + 180, y0 + 170), "候補者さん", font=font(46), fill=(30, 30, 40), anchor="mm")
    calling = p < 2.4
    d.text((x0 + 180, y0 + 250), "発信中…" if calling else "応答なし", font=font(52), fill=(40, 120, 220) if calling else RED, anchor="mm")
    d.ellipse([x0 + 125, y0 + 400, x0 + 235, y0 + 510], fill=(230, 50, 60))
    d.text((x0 + 180, y0 + 455), "✕", font=font(60), fill=WHITE, anchor="mm")
    if calling:
        for i in range(3):
            r = 60 + i * 50 + (t * 120) % 50
            d.arc([x0 + 360 - r, y0 + 60 - r, x0 + 360 + r, y0 + 60 + r], 300, 30, fill=(255, 255, 255, 200), width=10)
    else:
        rr(d, (140, 900, 940, 1040), 30, RED, outline=WHITE)
        d.text((540, 970), "不在着信 12件", font=font(70), fill=WHITE, anchor="mm")

def scene_search(im, d, sc, p, t):
    monitor(d, 110, 400, 970, 960)
    rr(d, (170, 460, 910, 540), 40, WHITE, outline=(120, 130, 160), width=4)
    q = "未経験 年収600万 フルリモート"
    n = min(len(q), int(p * 14))
    d.text((210, 500), q[:n], font=font(40), fill=(30, 30, 40), anchor="lm")
    if p > 2.0:
        d.text((540, 720), "該当求人", font=font(70), fill=(80, 80, 100), anchor="mm")
        s = mv.ease_pop(int((p - 2.0) * FPS))
        big_text(im, "0件", 540, 840, 600, (190,), color=RED, stroke=10, scale=s)

def scene_mail(im, d, sc, p, t):
    monitor(d, 110, 400, 970, 960)
    d.text((170, 470), "件名：選考結果のご連絡", font=font(40), fill=(30, 30, 40), anchor="lm")
    d.line([(170, 510), (910, 510)], fill=(180, 180, 200), width=3)
    body = "誠に残念ながら、今回は"
    cyc = p % 2.0
    n = int(cyc * 14) if cyc < 1.2 else max(0, int((2.0 - cyc) * 20))
    shown = body[:min(len(body), n)]
    d.text((170, 600), shown + ("｜" if int(t * 4) % 2 == 0 else ""), font=font(50), fill=(30, 30, 40), anchor="lm")
    d.text((910, 900), "下書き 37件", font=font(36), fill=(150, 150, 170), anchor="rm")

def scene_job(im, d, sc, p, t):
    glow = 0.5 + 0.5 * math.sin(t * 6)
    rr(d, (150, 400, 930, 1000), 40, (255, 250, 230), outline=(255, int(200 + 55 * glow), 0), width=14)
    d.text((540, 480), "神求人", font=font(90), fill=(220, 130, 0), anchor="mm")
    for i, row in enumerate(["年収 800万円〜", "残業 ほぼなし", "フルリモート OK", "年間休日 130日"]):
        d.text((230, 600 + i * 90), "◎ " + row, font=font(56), fill=(30, 30, 40), anchor="lm")
    if p > 1.9:
        st = cached(("st", "僕が応募"), lambda: stamp_img("僕が応募", (40, 140, 255)))
        mv.paste_scaled(im, st, 600, 930, mv.ease_pop(int((p - 1.9) * FPS)) * 0.8)

def scene_muri(im, d, sc, p, t):
    rr(d, (150, 420, 930, 820), 40, WHITE)
    d.text((540, 520), "求職者さんの希望年収", font=font(52), fill=(80, 80, 100), anchor="mm")
    d.text((540, 680), "700万円", font=font(150), fill=(30, 30, 40), anchor="mm")
    if p > 1.5:
        st = cached(("st", "無理無理"), lambda: stamp_img("無理無理"))
        mv.paste_scaled(im, st, 540, 860, mv.ease_pop(int((p - 1.5) * FPS)))

def scene_end(im, d, sc, p, t):
    big_text(im, sc["big"], 540, 620, 960, (130, 110, 96), color=WHITE, scale=1 + 0.03 * math.sin(t * 2 * math.pi / BEAT))
    rr(d, (290, 900, 790, 1020), 60, RED, outline=WHITE)
    d.text((540, 960), "わかる！", font=font(70), fill=WHITE, anchor="mm")

def bubble(d, box, text, fill, tcol, left=True):
    rr(d, box, 36, fill, outline=BLACK, width=5)
    x0, y0, x1, y1 = box
    tip = [(x0 + 40, y1 - 4), (x0 + 10, y1 + 34), (x0 + 90, y1 - 4)] if left else [(x1 - 40, y1 - 4), (x1 - 10, y1 + 34), (x1 - 90, y1 - 4)]
    d.polygon(tip, fill=fill, outline=BLACK)
    d.multiline_text(((x0 + x1) / 2, (y0 + y1) / 2), text, font=font(48), fill=tcol, anchor="mm", align="center", spacing=10)

def scene_chat(im, d, sc, p, t):
    rr(d, (110, 400, 970, 1060), 40, (235, 240, 250))
    d.text((540, 450), "求職者さんとのチャット", font=font(38), fill=(100, 100, 130), anchor="mm")
    bubble(d, (150, 500, 770, 680), "職場の人間関係って\nどうですか？", WHITE, (30, 30, 40), True)
    if p < 1.6:
        dots = "・" * (1 + int(t * 4) % 3)
        bubble(d, (560, 760, 930, 880), dots, (140, 230, 120), (30, 30, 40), False)
    else:
        bubble(d, (390, 740, 930, 900), "確認しますね…", (140, 230, 120), (30, 30, 40), False)
        st = cached(("st", "わからない"), lambda: stamp_img("わからない", (120, 120, 140)))
        mv.paste_scaled(im, st, 540, 990, mv.ease_pop(int((p - 1.6) * FPS)) * 0.55)

def scene_range(im, d, sc, p, t):
    rr(d, (130, 420, 950, 860), 40, WHITE)
    d.text((540, 500), "想定年収", font=font(56), fill=(80, 80, 100), anchor="mm")
    d.text((540, 650), "400万〜900万円", font=font(92), fill=(30, 30, 40), anchor="mm")
    d.text((540, 780), "※経験・能力を考慮の上決定", font=font(36), fill=(120, 120, 140), anchor="mm")
    if p > 1.8:
        st = cached(("st", "結局いくら？"), lambda: stamp_img("結局いくら？", (230, 120, 0)))
        mv.paste_scaled(im, st, 540, 930, mv.ease_pop(int((p - 1.8) * FPS)) * 0.55)

def scene_diff(im, d, sc, p, t):
    big_text(im, "思ってたのと\n違う…", 540, 500, 900, (92, 84), color=WHITE, stroke=10)
    rr(d, (90, 640, 520, 1060), 30, (235, 245, 255))
    d.text((305, 690), "採用担当", font=font(48), fill=(40, 100, 220), anchor="mm")
    d.multiline_text((305, 860), "残業\nほぼ\nないです！", font=font(56), fill=(30, 30, 40), anchor="mm", align="center", spacing=8)
    if p > 3.6:
        rr(d, (560, 640, 990, 1060), 30, (255, 235, 235))
        d.text((775, 690), "現場", font=font(48), fill=RED, anchor="mm")
        d.multiline_text((775, 860), "毎日\n終電\nだよ", font=font(56), fill=(30, 30, 40), anchor="mm", align="center", spacing=8)
        d.ellipse([480, 790, 600, 910], fill=YELLOW, outline=BLACK, width=6)
        d.text((540, 850), "VS", font=font(52), fill=RED, anchor="mm")

def scene_card(im, d, sc, p, t):
    glow = 0.5 + 0.5 * math.sin(t * 2 * math.pi / BEAT)
    rr(d, (130, 410, 950, 1050), 44, WHITE, outline=BLACK, width=8)
    r = 120 + int(8 * glow)
    d.ellipse([540 - r, 560 - r, 540 + r, 560 + r], fill=BG[(len(sc["icon"]) * 3 + ord(sc["icon"][0])) % len(BG)], outline=BLACK, width=8)
    d.text((540, 560), sc["icon"], font=font(140), fill=WHITE, anchor="mm", stroke_width=6, stroke_fill=BLACK)
    big_text(im, sc["big"], 540, 830, 760, (88, 78, 68, 60), color=(30, 30, 45), stroke=0)
    if sc.get("stamp") and p > 1.6:
        st = cached(("st", sc["stamp"]), lambda: stamp_img(sc["stamp"]))
        mv.paste_scaled(im, st, 640, 1000, mv.ease_pop(int((p - 1.6) * FPS)) * 0.55)

SCENES = {"card": scene_card, "chat": scene_chat, "range": scene_range, "diff": scene_diff, "title": scene_title, "phone": scene_phone, "search": scene_search, "mail": scene_mail,
          "job": scene_job, "muri": scene_muri, "end": scene_end}

def render(song, secs, t, total):
    idx = 0
    for i, s in enumerate(secs):
        if t >= s["t0"]:
            idx = i
    sc = secs[idx]
    p = t - sc["t0"]
    im = background(idx, t)
    d = ImageDraw.Draw(im, "RGBA")
    d.rectangle([0, 0, W, 290], fill=(15, 15, 30, 235))
    d.rounded_rectangle([60, 118, 330, 208], 16, fill=RED)
    d.text((195, 163), "あるある", font=font(60), fill=WHITE, anchor="mm")
    d.text((360, 140), song["title"], font=font(56), fill=WHITE, anchor="lm")
    d.text((362, 200), song["sub"], font=font(32), fill=(190, 195, 220), anchor="lm")
    d.text((W - 60, 262), song["credit"], font=font(22), fill=(160, 165, 190), anchor="rm")
    tw = font(46).getlength(song["target"]) + 60
    d.rounded_rectangle([60, 305, 60 + tw, 372], 14, fill=YELLOW, outline=BLACK, width=5)
    d.text((90, 339), song["target"], font=font(46), fill=(15, 15, 25), anchor="lm")

    SCENES[sc["scene"]](im, d, sc, p, t)

    # 歌詞（カラオケ）
    d.rounded_rectangle([40, 1090, W - 40, 1300], 28, fill=(0, 0, 0, 215), outline=(120, 230, 90), width=7)
    text = sc["text"]
    nch = sum(len(s) for s, _ in mv.seg_text(text))
    prog = min(1.0, max(0.0, (t - sc["v0"]) / max(0.1, sc["v1"] - sc["v0"])))
    lit = int(round(nch * prog))
    size = cached(("lsz", text), lambda: mv.fit_size(text, 940, 210, (72, 64, 56)))
    base = cached(("lyr", text), lambda: mv.text_layer(text, size, 940, color=WHITE, emph=WHITE, stroke=8))
    hi = cached(("lyrh", text, lit), lambda: mv.text_layer(text, size, 940, color=YELLOW, emph=YELLOW, stroke=8, nvis=lit))
    mv.paste_scaled(im, base, W / 2, 1195, 1.0)
    mv.paste_scaled(im, hi, W / 2, 1195, 1.0)

    sp = mn.sprite("Z", True)
    beat_p = (t % BEAT) / BEAT
    hop = int(math.sin(math.pi * min(1.0, beat_p * 2)) * 34)
    im.paste(sp, (540 - sp.width // 2, H - sp.height + 30 - hop), sp)
    return im


def main(path, out):
    song = json.load(open(path, encoding="utf-8"))
    random.seed(1)
    np.random.seed(1)
    secs, bar, all_notes = [], 0, []
    for s in song["sections"]:
        notes = place(s["kana"], bar, s["bars"])
        all_notes += notes
        secs.append(dict(s, t0=bar * BAR, v0=notes[0][0], v1=notes[-1][0] + notes[-1][1]))
        bar += s["bars"]
    total = bar * BAR + 1.0
    n = int(SR * total)
    voc = np.zeros(n, np.float32)
    add(voc, 0.0, sing_song(all_notes, total))
    echo = np.zeros_like(voc)
    dl = int(SR * BEAT * 0.75)
    echo[dl:] = voc[:-dl] * 0.18
    music = backing(total, bar)
    fx = np.zeros(n, np.float32)
    for s in secs:
        t0 = s["t0"]
        if s["scene"] == "phone":
            add(fx, t0, phone_ring(2.4))
        elif s["scene"] == "search":
            for k in range(28):
                add(fx, t0 + 0.05 + k * 0.07, keyclick(), 0.5)
            add(fx, t0 + 2.0, ping())
        elif s["scene"] == "mail":
            for c in range(2):
                for k in range(16):
                    add(fx, t0 + c * 2.0 + k * 0.075, keyclick(), 0.5)
                for k in range(8):
                    add(fx, t0 + c * 2.0 + 1.3 + k * 0.08, keyclick(), 0.35)
        elif s["scene"] == "job":
            add(fx, t0, sparkle())
            add(fx, t0 + 1.9, mv.se_don(), 0.5)
        elif s["scene"] == "muri":
            add(fx, t0 + 1.5, buzzer())
            add(fx, t0 + 1.5, mv.se_don(), 0.6)
        elif s["scene"] == "chat":
            add(fx, t0, ping(), 0.8)
            for k in range(10):
                add(fx, t0 + 0.6 + k * 0.08, keyclick(), 0.4)
            add(fx, t0 + 1.6, mv.se_don(), 0.4)
        elif s["scene"] == "range":
            add(fx, t0 + 1.8, buzzer(), 0.7)
        elif s["scene"] == "diff":
            add(fx, t0 + 3.6, mv.se_don(), 0.7)
            add(fx, t0 + 3.6, buzzer(), 0.5)
        elif s["scene"] == "card":
            add(fx, t0, ping(), 0.6)
            if s.get("stamp"):
                add(fx, t0 + 1.6, mv.se_don(), 0.5)
                add(fx, t0 + 1.6, buzzer() if s.get("bad", True) else sparkle(), 0.5)
        elif s["scene"] in ("title", "end"):
            add(fx, t0, sparkle(), 0.8)
    audio = np.clip(voc + echo + music * 0.55 + fx * 0.6, -1, 1)
    wav = out + ".wav"
    with wave.open(wav, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((audio * 32767).astype(np.int16).tobytes())
    ff = subprocess.Popen(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
         "-r", str(FPS), "-i", "-", "-i", wav, "-c:v", "libx264", "-preset", "medium", "-crf", "20",
         "-pix_fmt", "yuv420p", "-af", "loudnorm=I=-14:TP=-1:LRA=11", "-ar", "48000", "-c:a", "aac", "-b:a", "160k",
         "-shortest", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
    for f in range(int(total * FPS)):
        ff.stdin.write(render(song, secs, f / FPS, total).convert("RGB").tobytes())
    ff.stdin.close()
    ff.wait()
    os.remove(wav)
    print(f"{out}: {total:.1f}s")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
