// fetch-stats.js — pull per-article views/likes from the note dashboard API and learn what earns views here.
// Writes data/note-stats/<date>.json (snapshot), latest.json, lifts.json (trait → lift, used by score-title.js)
// and reports/クリック分析.md (ranking, trait table, refresh candidates).
// note does not expose impressions, so a true click rate is not available; views, views/day and the
// like rate are the proxies. Usage: node src/fetch-stats.js
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { FEATURES, featuresOf } = require('./title-features');

const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'data/note-stats');
const AUTH = path.join(ROOT, 'config/note-auth.json');
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);   // JST
const readJ = (p, d) => fs.existsSync(p) ? JSON.parse(fs.readFileSync(p, 'utf8')) : d;

(async () => {
  fs.mkdirSync(DIR, { recursive: true });
  const b = await chromium.launch({ args: ['--no-sandbox'] });
  const c = await b.newContext({ storageState: AUTH });
  const rows = []; let totals = {};
  for (let p = 1; p < 50; p++) {
    const r = await c.request.get(`https://note.com/api/v1/stats/pv?filter=all&page=${p}&sort=pv`);
    if (!r.ok()) { console.error('stats API', r.status()); process.exit(1); }
    const d = (await r.json()).data;
    totals = { pv: d.total_pv, like: d.total_like, comment: d.total_comment };
    rows.push(...d.note_stats.filter(n => n.status === 'published'));
    if (d.last_page) break;
  }
  // publish dates (cached)
  const metaP = path.join(DIR, 'meta.json'), meta = readJ(metaP, {});
  for (const n of rows) if (!meta[n.key]) {
    const r = await c.request.get(`https://note.com/api/v3/notes/${n.key}`);
    if (r.ok()) { const d = (await r.json()).data; meta[n.key] = { publishAt: d.publish_at, eyecatch: d.eyecatch || null }; }
  }
  fs.writeFileSync(metaP, JSON.stringify(meta, null, 1));
  await b.close();

  const queue = readJ(path.join(ROOT, 'src/topic-queue.json'), { topics: [] });
  const topics = queue.topics || queue;
  const refreshLog = readJ(path.join(DIR, 'refresh-log.json'), []);
  const cfg = readJ(path.join(DIR, 'config.json'), { autoKeys: [], minDays: 3 });   // autoKeys: auto-posted notes that predate the url field in topic-queue
  const prev = fs.readdirSync(DIR).filter(f => /^\d{4}-\d\d-\d\d\.json$/.test(f) && f < `${today}.json`).sort();
  const weekAgo = prev.filter(f => f <= new Date(Date.now() + 9 * 3600e3 - 6 * 864e5).toISOString().slice(0, 10) + '.json').pop() || prev[0];
  const old = weekAgo ? Object.fromEntries(readJ(path.join(DIR, weekAgo), { notes: [] }).notes.map(n => [n.key, n])) : {};

  const notes = rows.map(n => {
    const t = topics.find(t => (t.url || '').includes(n.key) || t.publishedTitle === n.name);
    const days = meta[n.key]?.publishAt ? Math.max(1, (Date.now() - new Date(meta[n.key].publishAt)) / 864e5) : null;
    return { key: n.key, title: n.name, views: n.read_count, likes: n.like_count, comments: n.comment_count,
      days: days && +days.toFixed(1), perDay: days && +(n.read_count / days).toFixed(2), likeRate: n.read_count ? +(n.like_count / n.read_count * 100).toFixed(1) : 0,
      auto: !!t || cfg.autoKeys.includes(n.key), series: t?.series || null, topicId: t?.id ?? null, coverStyle: t?.coverStyle || null,
      gain7: old[n.key] ? n.read_count - old[n.key].views : null,
      lastRefresh: refreshLog.filter(r => r.key === n.key).map(r => r.date).sort().pop() || null, f: featuresOf(n.name) };
  });
  fs.writeFileSync(path.join(DIR, `${today}.json`), JSON.stringify({ date: today, totals, notes }, null, 1));
  fs.writeFileSync(path.join(DIR, 'latest.json'), JSON.stringify({ date: today, totals, notes }, null, 1));

  // trait lift: median views with the trait ÷ median views without (articles ≥ 3 days old)
  const med = a => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
  const base = notes.filter(n => (n.days ?? 99) >= 3);
  const lifts = {};
  for (const k of Object.keys(FEATURES)) {
    const w = base.filter(n => n.f[k]).map(n => n.views), wo = base.filter(n => !n.f[k]).map(n => n.views);
    lifts[k] = { with: w.length, without: wo.length, medWith: med(w), medWithout: med(wo), lift: w.length >= 4 && wo.length >= 4 && med(wo) > 0 ? +(med(w) / med(wo)).toFixed(2) : null };
  }
  fs.writeFileSync(path.join(DIR, 'lifts.json'), JSON.stringify({ date: today, n: base.length, lifts }, null, 1));

  // refresh candidates: auto-posted, ≥ cfg.minDays old, bottom views/day, not refreshed in the last 21 days
  const cand = notes.filter(n => n.auto && (n.days ?? 0) >= (cfg.minDays ?? 3) && (!n.lastRefresh || (new Date(today) - new Date(n.lastRefresh)) / 864e5 >= 21))
    .sort((a, b) => a.perDay - b.perDay).slice(0, 5);
  fs.writeFileSync(path.join(DIR, 'refresh-candidates.json'), JSON.stringify(cand, null, 1));

  // refresh results: views/day before vs after for refreshes ≥7 days old
  const results = refreshLog.filter(r => (new Date(today) - new Date(r.date)) / 864e5 >= 7).map(r => {
    const n = notes.find(x => x.key === r.key); if (!n) return null;
    const d = (new Date(today) - new Date(r.date)) / 864e5;
    return { ...r, afterPerDay: +((n.views - r.viewsBefore) / d).toFixed(2) };
  }).filter(Boolean);

  const row = n => `| ${n.views} | ${n.perDay ?? '-'} | ${n.likes} | ${n.auto ? '自動' : '手動'} | ${n.title.slice(0, 44)} |`;
  const sorted = [...notes].sort((a, b) => b.views - a.views);
  const autoN = notes.filter(n => n.auto), manN = notes.filter(n => !n.auto);
  const md = `# note クリック分析（${today}）

自動生成：\`node src/fetch-stats.js\`。noteは表示回数（インプレッション）を公開していないため、クリック率そのものは測れない。ビュー数・1日あたりビュー・スキ率で代用する。

- 全体：${notes.length}本、合計 ${totals.pv} ビュー、${totals.like} スキ
- 自動投稿 ${autoN.length}本：ビューの中央値 ${med(autoN.map(n => n.views))}　／　手動 ${manN.length}本：中央値 ${med(manN.map(n => n.views))}

## タイトルの特徴ごとのビュー（公開3日以上の${base.length}本、中央値）
| 特徴 | あり（本数） | なし（本数） | 倍率 |
|---|---|---|---|
${Object.entries(lifts).sort((a, b) => (b[1].lift ?? 0) - (a[1].lift ?? 0)).map(([k, v]) => `| ${FEATURES[k].label} | ${v.medWith}（${v.with}） | ${v.medWithout}（${v.without}） | ${v.lift ?? '本数不足'} |`).join('\n')}

倍率は「あり」の中央値÷「なし」の中央値。本数が少ないので目安として使う（どちらかが4本未満なら出さない）。

## 上位10本
| ビュー | /日 | スキ | 種別 | タイトル |
|---|---|---|---|---|
${sorted.slice(0, 10).map(row).join('\n')}

## 下位10本
| ビュー | /日 | スキ | 種別 | タイトル |
|---|---|---|---|---|
${sorted.slice(-10).map(row).join('\n')}

## 刷新の候補（自動投稿・公開${cfg.minDays ?? 3}日以上・1日あたりビューが少ない順）
${cand.length ? cand.map(n => `- ${n.key}｜${n.views}ビュー（${n.perDay}/日）｜${n.title}`).join('\n') : '- なし'}

## 刷新の結果（刷新から7日以上たったもの）
${results.length ? `| 日付 | 記事 | 刷新前 /日 | 刷新後 /日 | 旧タイトル → 新タイトル |\n|---|---|---|---|---|\n` + results.map(r => `| ${r.date} | ${r.key} | ${r.perDayBefore} | ${r.afterPerDay} | ${r.oldTitle.slice(0, 24)} → ${r.newTitle.slice(0, 24)} |`).join('\n') : '- まだなし'}
`;
  fs.writeFileSync(path.join(ROOT, 'reports/クリック分析.md'), md);
  console.log(`notes ${notes.length}, total pv ${totals.pv}. auto median ${med(autoN.map(n => n.views))}, manual median ${med(manN.map(n => n.views))}`);
  for (const [k, v] of Object.entries(lifts)) console.log(`  ${k.padEnd(12)} lift ${v.lift ?? '-'}  (with ${v.with}: ${v.medWith} / without ${v.without}: ${v.medWithout})`);
  console.log('refresh candidates:'); cand.forEach(n => console.log(`  ${n.key} ${n.views}v ${n.perDay}/d ${n.title.slice(0, 40)}`));
})();
