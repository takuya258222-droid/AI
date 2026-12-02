"""「主の一日」タイムライン型ショートを台本JSONから生成する。
usage: python3 make_day.py day.json out.mp4
"""
import json, math, os, random, subprocess, sys, wave
import numpy as np
from PIL import Image, ImageDraw
import make_video as mv
import make_news as mn
import make_song as ms

W, H, FPS, SR = mv.W, mv.H, mv.FPS, mv.SR
YELLOW, WHITE, BLACK, RED = (255, 230, 0), (255, 255, 255), (0, 0, 0), (230, 20, 45)
font, cached = mv.font, mv.cached
ICON_COLOR = {"good": (40, 170, 90), "bad": (220, 40, 60), "work": (40, 110, 220), "tired": (130, 80, 200)}


def build(day):
    ev, sfx, t = [], [], 0.0
    for si, s in enumerate(day["slots"]):
        sfx.append((t, ms.ping() * 0.8))
        if s.get("intro"):
            for i in range(4):
                sfx.append((t + 0.05 + i * 0.16, mv.tone(990 if i % 2 == 0 else 740, 0.15, 6, 0.3, "square")))
        for li, l in enumerate(s["lines"]):
            a = mv.tts(l.get("read") or l["text"].replace("『", "").replace("』", ""), l["spk"])
            d = len(a) / SR + 0.05
            ev.append(dict(t=t, d=d, slot=si, first=(li == 0), spk=l["spk"], text=l["text"], audio=a))
            t += d
        kind = s.get("sfx")
        t0 = ev[-len(s["lines"])]["t"]
        if kind == "phone":
            sfx.append((t0 + 0.2, ms.phone_ring(1.6)))
        elif kind == "type":
            for k in range(20):
                sfx.append((t0 + 0.2 + k * 0.08, ms.keyclick() * 0.5))
        elif kind == "bad":
            sfx.append((t0 + 0.4, ms.buzzer()))
        elif kind == "good":
            sfx.append((t0 + 0.2, ms.sparkle()))
        elif kind == "don":
            sfx.append((t0 + 0.2, mv.se_don() * 0.6))
    return ev, sfx, t + 0.3


def render(e, t, day, slot_t0):
    s = day["slots"][e["slot"]]
    k = int((t - e["t"]) * FPS)
    ks = int((t - slot_t0[e["slot"]]) * FPS)
    still = e["slot"] == 0 and ks == 0
    im = mn.background(t)
    d = ImageDraw.Draw(im, "RGBA")
    mn.top_band(d, day, t)
    if s.get("intro"):
        tw = font(50).getlength(s["target"]) + 70
        d.rounded_rectangle([60, 300, 60 + tw, 375], 14, fill=YELLOW, outline=BLACK, width=5)
        d.text((95, 338), s["target"], font=font(50), fill=(15, 15, 25), anchor="lm")
        head = cached(("ihead", s["head"]), lambda: mv.fit_layer(s["head"], 900, 270, (110, 100, 90), stroke=12))
        mv.paste_scaled(im, head, 470, 520, 1.0)
        mn.panel_intro(im, d, {"alarm": s["alarm"]}, t, still)
        return finish(im, d, e, t, k, still)

    if ks < 12 and not still:
        sl = cached(("sl", (ks // 2) % 3), lambda: mv.speed_lines((ks // 2) % 3))
        im.paste(sl, (0, 0), sl)
        d = ImageDraw.Draw(im, "RGBA")

    # 未読・着信カウンター
    nm, nc = shown_counts(day, e["slot"], t - slot_t0[e["slot"]])
    for i, (lab, n, c) in enumerate((("未読", nm, (230, 20, 45)), ("着信", nc, (40, 110, 220)))):
        x0 = 60 + i * 250
        d.rounded_rectangle([x0, 300, x0 + 230, 375], 18, fill=c, outline=WHITE, width=4)
        d.text((x0 + 115, 338), f"{lab} {n}", font=font(44), fill=WHITE, anchor="mm")

    # 時計(早回し)と予定
    pop = 1.0 if still else (mv.ease_pop(ks) if ks < 5 else 1.0)
    tstr = s["time"]
    prev_t = prev_time(day, e["slot"])
    if prev_t is not None and ks < 12 and not still:
        a, b = minutes(prev_t), minutes(s["time"])
        m = int(a + (b - a) * (ks / 12) ** 0.6)
        tstr = f"{m // 60:02d}:{m % 60:02d}"
        pop = 1.0
    clock = cached(("clk", tstr), lambda: mv.text_layer(tstr, 150, 900, color=YELLOW, stroke=12))
    mv.paste_scaled(im, clock, 285, 500, pop)
    ev_lay = cached(("evt", s["event"]), lambda: mv.fit_layer(s["event"], 420, 250, (104, 90, 78, 66), stroke=10))
    mv.paste_scaled(im, ev_lay, 805, 500, pop)
    hm = minutes(s["time"])
    if hm > 18 * 60:
        ot = hm - 18 * 60
        lab = f"残業 +{ot // 60}:{ot % 60:02d}"
        tw = font(44).getlength(lab) + 50
        d.rounded_rectangle([300 - tw / 2, 588, 300 + tw / 2, 645], 28, fill=(230, 20, 45), outline=WHITE, width=4)
        d.text((300, 617), lab, font=font(44), fill=WHITE, anchor="mm")

    # 予定カード
    col = ICON_COLOR[s.get("mood", "work")]
    dx = 0 if still else mn.slide(ks)
    d.rounded_rectangle([60 + dx, 670, 880 + dx, 960], 28, fill=(255, 255, 255, 240))
    d.ellipse([90 + dx, 710, 290 + dx, 910], fill=col)
    d.text((190 + dx, 810), s["icon"], font=font(120), fill=WHITE, anchor="mm")
    note = cached(("note", s["note"]), lambda: mv.fit_layer(s["note"], 540, 230, (54, 48, 42, 38), color=(30, 30, 45), emph=RED, stroke=0))
    mv.paste_scaled(im, note, 585 + dx, 815, 1.0)

    # 主の体力ゲージ
    prev = day["slots"][e["slot"] - 1]["hp"] if e["slot"] > 0 else s["hp"]
    hp = s["hp"] if still else prev + (s["hp"] - prev) * min(1.0, ks / 18)
    d.rounded_rectangle([60, 985, 880, 1065], 22, fill=(0, 0, 0, 200))
    d.text((90, 1025), "主の体力", font=font(40), fill=WHITE, anchor="lm")
    bx0, bx1 = 290, 850
    d.rounded_rectangle([bx0, 1003, bx1, 1047], 22, fill=(60, 60, 80))
    hc = (90, 230, 120) if hp > 60 else (255, 200, 0) if hp > 30 else (255, 60, 60)
    d.rounded_rectangle([bx0, 1003, bx0 + max(44, int((bx1 - bx0) * hp / 100)), 1047], 22, fill=hc)

    # 通知が飛んでくる
    for i, (off, kind, text) in enumerate(visible_toasts(day, e["slot"], t - slot_t0[e["slot"]])):
        kk = int((t - slot_t0[e["slot"]] - off) * FPS)
        x0 = 540 + int(max(0, 1 - kk / 6) ** 2 * 540)
        y0 = 300 + i * 92
        x0 += 0
        c = (230, 20, 45) if kind == "mail" else (40, 110, 220)
        d.rounded_rectangle([x0, y0, x0 + 480, y0 + 80], 18, fill=(255, 255, 255, 250), outline=c, width=4)
        d.rectangle([x0 + 4, y0 + 4, x0 + 22, y0 + 76], fill=c)
        d.text((x0 + 40, y0 + 40), text, font=font(32), fill=(30, 30, 45), anchor="lm")

    if s.get("stamp") and ks >= 8 and not still:
        st = cached(("dst", s["stamp"]), lambda: mv.stamp_layer(s["stamp"]))
        mv.paste_scaled(im, st, 680, 985, mv.ease_pop(ks - 8) * (1 + 0.03 * math.sin(t * 30)))

    im = finish(im, d, e, t, k, still)
    d = ImageDraw.Draw(im, "RGBA")
    if hp < 50:
        for i in range(2):
            y = 1450 + ((t * 220 + i * 70) % 140)
            x = mn.SPK["Z"]["cx"] + 150 + i * 30
            d.ellipse([x - 14, y, x + 14, y + 34], fill=(120, 200, 255, 230), outline=(30, 60, 120), width=3)
    if hp < 35:
        a = int(70 + 60 * math.sin(t * 6))
        for j in range(5):
            d.rectangle([j * 12, j * 12, W - j * 12, H - j * 12], outline=(255, 0, 0, max(0, a - j * 12)), width=12)
    if s.get("mood") == "bad" and ks < 8 and not still:
        amp = 24 * (1 - ks / 8)
        im = im.transform(im.size, Image.AFFINE, (1, 0, random.uniform(-amp, amp), 0, 1, random.uniform(-amp, amp)))
    return im


def minutes(hm):
    h, m = hm.split(":")
    return int(h) * 60 + int(m)

def prev_time(day, i):
    for j in range(i - 1, -1, -1):
        if day["slots"][j].get("time"):
            return day["slots"][j]["time"]
    return "08:00" if day["slots"][i].get("time") else None

MAIL = ["企業：書類選考の結果", "候補者：日程変更のお願い", "上司：今月の数字どう？", "企業：追加の求人です",
        "候補者：質問があります", "スカウト返信 1件", "企業：面接の日程調整"]
CALL = ["着信：候補者さん", "着信：企業 人事部", "着信：上司"]

def plan_toasts(day, slot_len):
    rnd = random.Random(7)
    day["_toasts"] = []
    for i, s in enumerate(day["slots"]):
        if s.get("intro"):
            day["_toasts"].append([])
            continue
        n = {"good": 1, "work": 2, "tired": 2, "bad": 3}[s.get("mood", "work")]
        offs = [0.5 + j * max(0.5, (slot_len[i] - 1.0) / max(1, n)) for j in range(n)]
        day["_toasts"].append([(o, "call" if rnd.random() < 0.3 else "mail", None) for o in offs if o < slot_len[i]])
        day["_toasts"][-1] = [(o, k, rnd.choice(CALL if k == "call" else MAIL)) for o, k, _ in day["_toasts"][-1]]

def visible_toasts(day, i, p):
    return [x for x in day["_toasts"][i] if x[0] <= p < x[0] + 1.2][-1:]

def shown_counts(day, i, p):
    nm = 12 + sum(1 for j in range(i) for x in day["_toasts"][j] if x[1] == "mail") * 3
    nc = sum(1 for j in range(i) for x in day["_toasts"][j] if x[1] == "call")
    nm += sum(3 for x in day["_toasts"][i] if x[1] == "mail" and x[0] <= p)
    nc += sum(1 for x in day["_toasts"][i] if x[1] == "call" and x[0] <= p)
    return nm, nc


def finish(im, d, e, t, k, still):
    for kind in ("Z", "T"):
        active = e["spk"] == kind
        sp = mn.sprite(kind, active)
        bob = int(abs(math.sin(t * 9)) * 12) if active else 0
        if active and k < 6:
            bob += int(math.sin(math.pi * k / 6) * 30)
        cx = mn.SPK[kind]["cx"]
        im.paste(sp, (cx - sp.width // 2, H - sp.height + 20 - bob), sp)

    # 字幕
    nch = sum(len(x) for x, _ in mv.seg_text(e["text"]))
    nvis = nch if still else min(nch, (int(nch * (t - e["t"]) / (e["d"] * 0.5)) // 2 + 1) * 2)
    size = cached(("dcs", e["text"]), lambda: mv.fit_size(e["text"], 940, 210, (64, 58, 52, 46)))
    cap = cached(("dc", e["text"], nvis), lambda: mv.text_layer(e["text"], size, 940, stroke=8, nvis=nvis))
    d.rounded_rectangle([40, 1090, W - 40, 1300], 26, fill=(0, 0, 0, 205), outline=mn.SPK[e["spk"]]["color"], width=7)
    mv.paste_scaled(im, cap, W / 2, 1195, 1.0)
    return im


def main(path, out):
    day = json.load(open(path, encoding="utf-8"))
    random.seed(2)
    np.random.seed(2)
    ev, sfx, total = build(day)
    slot_t0 = {}
    for e in ev:
        slot_t0.setdefault(e["slot"], e["t"])
    ends = [slot_t0.get(i + 1, total) for i in range(len(day["slots"]))]
    plan_toasts(day, [ends[i] - slot_t0[i] for i in range(len(day["slots"]))])
    for i, s in enumerate(day["slots"]):
        if s.get("time") and not s.get("intro"):
            for q in range(10):
                sfx.append((slot_t0[i] + q * 0.035, ms.keyclick() * 0.35))
        for off, kind, _ in day["_toasts"][i]:
            sfx.append((slot_t0[i] + off, ms.ping() * 0.5 if kind == "mail" else ms.phone_ring(0.5)))
        if s.get("stamp"):
            sfx.append((slot_t0[i] + 8 / FPS, mv.se_don() * 0.5))
    n = int(SR * total)
    voice = np.zeros(n, np.float32)
    for e in ev:
        ms.add(voice, e["t"], e["audio"])
    env = np.convolve(np.abs(voice) > 0.02, np.ones(int(SR * 0.25)) / (SR * 0.25), mode="same")
    mv.BPM = 112
    music = mv.bgm(total) * 0.3 * (1 - 0.55 * np.clip(env * 3, 0, 1))
    fx = np.zeros(n, np.float32)
    for t0, x in sfx:
        ms.add(fx, t0, x, 0.4)
    audio = np.clip(voice + music + fx, -1, 1)
    wav = out + ".wav"
    with wave.open(wav, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((audio * 32767).astype(np.int16).tobytes())
    ff = subprocess.Popen(
        ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
         "-r", str(FPS), "-i", "-", "-i", wav, "-c:v", "libx264", "-preset", "medium", "-crf", "20",
         "-pix_fmt", "yuv420p", "-af", "loudnorm=I=-14:TP=-1:LRA=11", "-ar", "48000", "-c:a", "aac", "-b:a", "160k",
         "-shortest", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
    idx = 0
    for f in range(int(total * FPS)):
        t = f / FPS
        while idx + 1 < len(ev) and t >= ev[idx + 1]["t"]:
            idx += 1
        ff.stdin.write(render(ev[idx], t, day, slot_t0).convert("RGB").tobytes())
    ff.stdin.close()
    ff.wait()
    os.remove(wav)
    print(f"{out}: {total:.1f}s, {len(ev)} lines")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
