#!/usr/bin/env python3
"""Export anonymized D_KANSAI cases for the LINE recommended-jobs page.

Usage: python export_line_cases.py <docs/index.html> <out.json>

Only public-safe fields are written: anonymous id, prefecture, city
(municipality from the LP's own master list), town name (町名, without
block/lot numbers), coordinates coarsened to a ~500 m grid, 介護/看護, facility type,
shift labels, working hours and acquisition date. Facility (corporate)
name, street address, contact person, order text, wage, coordinates and
phone are never written.

The anonymous id is "BO" + FNV-1a 64-bit hash mod 36^8 (8 base36 chars) of
NFKC(facility name) + "|" + category. docs/index.html computes the same
id (lineCaseId) so sales staff can look an entry's case id up in the
案件検索 app search box.
"""
import json
import re
import os
import sys
import unicodedata

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from update_html import find_block  # noqa: E402

MASTER_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "line_city_master.json")
SHIFT_ORDER = ["早出", "日勤", "遅出", "夜勤"]


def case_id(name, cat):
    h = 0xCBF29CE484222325
    for b in (unicodedata.normalize("NFKC", name or "").strip() + "|" + (cat or "")).encode("utf-8"):
        h ^= b
        h = (h * 0x100000001B3) & 0xFFFFFFFFFFFFFFFF
    h %= 36 ** 8
    s = ""
    for _ in range(8):
        h, r = divmod(h, 36)
        s = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"[r] + s
    return "BO" + s


TOWN_STOP = re.compile(r"[0-9０-９〇一二三四五六七八九十百千]+(?:丁目|番|号|-|－|ー|‐|の|$)|[0-9]|[-－‐−（(、,・\s]")


def town_of(addr, pref, city):
    """Town (町名) right after the city, without block/lot numbers: e.g. 青山北."""
    a = unicodedata.normalize("NFKC", addr or "").replace(" ", "").replace("\u3000", "")
    if a.startswith(pref):
        a = a[len(pref):]
    i = a.find(city)
    if i < 0:
        return ""
    rest = a[i + len(city):]
    for p in ("大字", "字"):
        if rest.startswith(p):
            rest = rest[len(p):]
    # 住所に市区名が重複して書かれている場合（例: 京都市伏見区京都市羽束師…）は除く
    for seg in re.findall(r".+?[市区町村]", city):
        if rest.startswith(seg):
            rest = rest[len(seg):]
    m = TOWN_STOP.search(rest)
    town = rest[:m.start()] if m else rest
    town = re.sub(r"(大字|字)$", "", town)
    if not (1 <= len(town) <= 10) or re.search(r"[ぁ-ゖ]{3,}|ビル|マンション|ハイツ|階|号館", town):
        return ""
    return town


def coarse(v):
    """Round a coordinate to a 0.005 degree grid (about 500 m) so the
    facility itself cannot be pinpointed; enough for distance search."""
    try:
        v = float(v)
    except (TypeError, ValueError):
        return None
    return round(round(v / 0.005) * 0.005, 3)


def city_of(addr, pref, cities):
    a = unicodedata.normalize("NFKC", addr or "").replace(" ", "").replace("　", "")
    if a.startswith(pref):
        a = a[len(pref):]
    best = ""
    for c in cities:
        if len(c) > len(best) and a.startswith(c):
            best = c
    if best:
        return best
    i = a.find("郡")
    if 0 < i < 6:
        rest = a[i + 1:]
        for c in cities:
            if len(c) > len(best) and rest.startswith(c):
                best = c
    return best


def main():
    if len(sys.argv) < 3:
        print(__doc__)
        sys.exit(1)
    html = open(sys.argv[1], encoding="utf-8").read()
    span = find_block(html, "D_KANSAI")
    data = json.loads(html[span[0]:span[1]])
    master = json.load(open(MASTER_PATH, encoding="utf-8"))
    gspan = find_block(html, "GEO")
    geo = json.loads(html[gspan[0]:gspan[1]]) if gspan else {}

    rows, seen, no_city = [], {}, 0
    for r in sorted(data, key=lambda x: x.get("d", ""), reverse=True):
        pref, cat = r.get("p", ""), r.get("cat", "")
        if pref not in master or cat not in ("介護", "看護"):
            continue
        city = city_of(r.get("a", ""), pref, master[pref])
        if not city:
            no_city += 1
            continue
        cid = case_id(r.get("n", ""), cat)
        if cid in seen:
            continue
        seen[cid] = 1
        shifts = [s for s in SHIFT_ORDER if s in (r.get("s") or [])]
        ft = r.get("ft") or ""
        lat, lon, ap = coarse(r.get("lat")), coarse(r.get("lon")), 0
        if lat is None or lon is None:
            # 座標がない案件は市区町村の中心を使い、おおよその位置として印を付ける
            c = geo.get(city)
            lat, lon, ap = (coarse(c[0]), coarse(c[1]), 1) if c else (None, None, 0)
        rows.append([cid, pref, city, town_of(r.get("a", ""), pref, city), lat, lon, ap, cat, r.get("t") or "", "・".join(shifts),
                     "" if ft == "その他" else ft, r.get("d") or ""])

    out = {"v": 1, "fields": ["id", "pref", "city", "town", "lat", "lon", "ap", "job", "hours", "shift", "type", "date"],
           "rows": rows}
    with open(sys.argv[2], "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False, separators=(",", ":"))
    print(f"LINE cases: {len(rows)} exported / {no_city} without a matching city / {len(data)} total")


if __name__ == "__main__":
    main()
