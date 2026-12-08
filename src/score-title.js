// score-title.js — rank candidate titles before posting (higher = more likely to be opened on this account).
// Usage: node src/score-title.js "候補1" "候補2" ...   or   node src/score-title.js candidates.json  (array of strings)
// Score = Σ over traits present (prior + bonus learned from this account's own views, data/note-stats/lifts.json)
//         + basics (a number, length) ; hype words disqualify. It is a guide for choosing between drafts, not a forecast.
const fs = require('fs'), path = require('path');
const { FEATURES, HYPE, featuresOf, zen } = require('./title-features');
const liftsP = path.join(__dirname, '../data/note-stats/lifts.json');
const lifts = fs.existsSync(liftsP) ? JSON.parse(fs.readFileSync(liftsP, 'utf8')).lifts : {};
let cands = process.argv.slice(2);
if (cands.length === 1 && cands[0].endsWith('.json')) cands = JSON.parse(fs.readFileSync(cands[0], 'utf8'));
if (!cands.length) { console.error('Usage: node score-title.js "title" ...'); process.exit(1); }

function score(t) {
  const f = featuresOf(t), why = []; let s = 0;
  if (HYPE.test(t)) return { t, s: -99, why: ['NG: 煽り語'] };
  for (const [k, on] of Object.entries(f)) if (on) {
    const l = lifts[k]?.lift, learned = l == null ? 0 : Math.max(-6, Math.min(8, (l - 1) * 8));
    const pts = FEATURES[k].prior + learned; s += pts;
    if (Math.abs(pts) >= 2) why.push(`${pts > 0 ? '+' : ''}${pts.toFixed(0)} ${FEATURES[k].label.replace(/（.*/, '')}`);
  }
  if (!/[0-9０-９]/.test(t)) { s -= 8; why.push('-8 数字なし'); }
  const z = zen(t);
  if (z < 22) { s -= 4; why.push('-4 短い（22字未満）'); }
  if (z > 70) { s -= 4; why.push('-4 長すぎ（70字超）'); }
  if (!/[0-9０-９]|転職|年収|AI|副業|給料|仕事/.test(t.slice(0, 25))) { s -= 3; why.push('-3 先頭25字に検索語・数字なし'); }
  return { t, s: +s.toFixed(1), why };
}
const ranked = cands.map(score).sort((a, b) => b.s - a.s);
ranked.forEach((r, i) => console.log(`${String(i + 1).padStart(2)}. [${String(r.s).padStart(5)}] ${r.t}\n      ${r.why.join(' / ')}`));
if (require.main !== module) module.exports = { score };
