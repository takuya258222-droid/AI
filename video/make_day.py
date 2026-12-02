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
    mn.badge(d, day["badge"])

    # 時計と予定
    pop = 1.0 if still else (mv.ease_pop(ks) if ks < 5 else 1.0)
    clock = cached(("clk", s["time"]), lambda: mv.text_layer(s["time"], 170, 900, color=YELLOW, stroke=12))
    mv.paste_scaled(im, clock, 300, 500, pop)
    ev_lay = cached(("evt", s["event"]), lambda: mv.fit_layer(s["event"], 460, 250, (112, 96, 84, 72), stroke=10))
    mv.paste_scaled(im, ev_lay, 790, 500, pop)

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

    return finish(im, d, e, t, k, still)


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
