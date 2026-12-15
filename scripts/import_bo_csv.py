#!/usr/bin/env python3
"""Merge a back-order CSV export into the D_KANSAI base (cumulative).

CSV columns: テナント, 更新日時, 獲得日時, 担当者, 施設名, 都道府県, 市区町村,
町域・番地・建物名, サービス種別, 職種, 雇用形態, 勤務形態, シフト, 備考

- Base records are never removed.
- Records are matched on (facility name, 職種): 介護 and 看護 stay separate.
- A match is updated only when the CSV date is not older than the base date:
  the date moves up, new orders/shifts are appended to the existing ones,
  and address and lat/lon/tel of the base record are kept.

Usage: python import_bo_csv.py <export.csv> <base.json> <output.json>
"""
import csv
import json
import re
import sys
import unicodedata

from build_app_data import (
    TARGET_PREFS, classify_facility, classify_shifts, clean_address,
    clean_remarks, extract_contact_from_remarks, extract_times, normalize_name,
)

SERVICE_FT = [
    ("介護老人福祉施設", "特養"), ("介護老人保健施設", "老健"), ("介護医療院", "病院"),
    ("短期入所", "ショート"), ("認知症対応型共同生活介護", "GH"),
    ("サービス付き高齢者向け住宅", "サ高住"), ("有料老人ホーム", "有料"),
    ("小規模多機能", "小多機"), ("通所", "デイ"), ("訪問看護", "訪問看護"),
    ("訪問介護", "訪問介護"), ("居宅介護支援", "居宅"),
]
DATE_RE = re.compile(r"(\d{1,2})月\s*(\d{1,2}),\s*(\d{4})")
CONTACT_RE = re.compile(r"(?:施設担当者\s*[:：]\s*([^\s、,/]+)|担当\s*[:：]\s*([^\s、,/]+?(?:さん|様)))")


def key_of(name, cat):
    return (unicodedata.normalize("NFKC", str(name or "")).strip(), cat)


def parse_date(s):
    m = DATE_RE.search(s or "")
    return f"{m.group(3)}/{int(m.group(1)):02d}/{int(m.group(2)):02d}" if m else ""


ORDER_NUM_RE = re.compile(r"^\(\d+\)\s*")


def split_orders(o):
    return [ORDER_NUM_RE.sub("", x).strip() for x in (o or "").split("\n") if x.strip()]


def merge_orders(old, new):
    """Keep existing orders and append new ones not already listed."""
    items = split_orders(old)
    for x in split_orders(new):
        if x not in items:
            items.append(x)
    if len(items) <= 1:
        return items[0] if items else ""
    return "\n".join(f"({i+1}) {x}" for i, x in enumerate(items))


def facility_type(name, order, service):
    ft = classify_facility(name, order)
    if ft != "その他":
        return ft
    for kw, v in SERVICE_FT:
        if kw in (service or ""):
            return v
    return "その他"


def read_csv(path):
    groups = {}
    skipped = 0
    with open(path, encoding="utf-8-sig", newline="") as f:
        for rd in csv.DictReader(f):
            name = normalize_name(rd.get("施設名", ""))
            pref = (rd.get("都道府県") or "").strip()
            job = (rd.get("職種") or "").strip()
            if not name or pref not in TARGET_PREFS or not job:
                skipped += 1
                continue
            cat = "看護" if "看護" in job else "介護"
            addr = clean_address(
                pref + (rd.get("市区町村") or "").strip() + (rd.get("町域・番地・建物名") or "").strip(), name)
            remarks = rd.get("備考") or ""
            shift = (rd.get("シフト") or "").strip()
            parts = [job, (rd.get("雇用形態") or "").strip(), shift, clean_remarks(remarks)]
            order = " | ".join(p for p in parts if p)
            contact = extract_contact_from_remarks(remarks)
            if not contact:
                m = CONTACT_RE.search(remarks)
                contact = (m.group(1) or m.group(2)) if m else ""
            if "nemesys" in contact:
                contact = ""
            date = parse_date(rd.get("更新日時", ""))
            shifts = classify_shifts(shift) or classify_shifts(remarks)
            time_str = extract_times(remarks) or extract_times(shift)
            k = key_of(name, cat)
            g = groups.get(k)
            if g is None:
                groups[k] = {"n": name, "a": addr, "p": pref, "c": contact, "d": date,
                             "orders": [order] if order else [], "t": time_str,
                             "s": set(shifts), "cat": cat, "svc": rd.get("サービス種別") or ""}
            else:
                if order and order not in g["orders"]:
                    g["orders"].append(order)
                if date > g["d"]:
                    g["d"] = date
                g["s"].update(shifts)
                g["c"] = g["c"] or contact
                g["t"] = g["t"] or time_str
    out = []
    for g in groups.values():
        o = g["orders"]
        order = "\n".join(f"({i+1}) {x}" for i, x in enumerate(o)) if len(o) > 1 else (o[0] if o else "")
        out.append({"n": g["n"], "a": g["a"], "p": g["p"], "c": g["c"], "d": g["d"], "o": order,
                    "t": g["t"], "s": sorted(g["s"]), "cat": g["cat"],
                    "ft": facility_type(g["n"], order, g["svc"])})
    return out, skipped


def main():
    if len(sys.argv) < 4:
        print(__doc__)
        sys.exit(1)
    csv_path, base_path, out_path = sys.argv[1:4]
    with open(base_path, encoding="utf-8") as f:
        base = json.load(f)
    n_base = len(base)
    recs, skipped = read_csv(csv_path)
    print(f"Base: {n_base} records / CSV: {len(recs)} facilities (skipped rows: {skipped})")

    index = {}
    coords = {}
    for r in base:
        index.setdefault(key_of(r.get("n"), r.get("cat")), r)
        if r.get("lat") and r.get("lon"):
            coords.setdefault(key_of(r.get("n"), ""), (r["lat"], r["lon"]))

    updated = added = older = 0
    for rec in recs:
        ex = index.get(key_of(rec["n"], rec["cat"]))
        if ex is None:
            c = coords.get(key_of(rec["n"], ""))
            if c:
                rec["lat"], rec["lon"] = c
            base.append(rec)
            index[key_of(rec["n"], rec["cat"])] = rec
            added += 1
        elif rec["d"] >= (ex.get("d") or ""):
            ex["d"] = rec["d"] or ex.get("d", "")
            if rec.get("o"):
                ex["o"] = merge_orders(ex.get("o", ""), rec["o"])
            if rec.get("s"):
                ex["s"] = sorted(set(ex.get("s") or []) | set(rec["s"]))
            for k in ("t", "c"):
                if rec.get(k):
                    ex[k] = rec[k]
            if rec["ft"] != "その他":
                ex["ft"] = rec["ft"]
            updated += 1
        else:
            older += 1

    assert len(base) >= n_base
    base.sort(key=lambda x: x.get("d", ""), reverse=True)
    print(f"Updated: {updated} / Added: {added} / Kept (base newer): {older}")
    print(f"Merged total: {len(base)} records")
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(base, f, ensure_ascii=False, separators=(",", ":"))


if __name__ == "__main__":
    main()
