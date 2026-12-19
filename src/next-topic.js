// next-topic.js — pick the next topic to write. Usage: node next-topic.js [--avoid-series <id>]
// Rule: pending topics whose `months` include the current month (JST), priority S → A → B → C, then queue order.
// `slot: "night"` topics are only picked by the night run (the one that passes --avoid-series).
// `notBefore: "YYYY-MM-DD"` (JST) keeps a topic back until that day.
// Prints the topic as JSON. Mark it published yourself after posting.
const fs = require('fs');
const path = require('path');
const q = JSON.parse(fs.readFileSync(path.join(__dirname, 'topic-queue.json'), 'utf8'));
const ai = process.argv.indexOf('--avoid-series');
const avoid = ai > 0 ? process.argv[ai + 1] : null;
const month = Number(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Tokyo', month: 'numeric' }).format(new Date()));
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const night = !!avoid;
const rank = { S: 0, A: 1, B: 2, C: 3 };
const cands = q.topics
  .map((t, i) => ({ t, i }))
  .filter(({ t }) => t.status === 'pending' && (!t.months || t.months.includes(month))
    && (!t.notBefore || t.notBefore <= today) && (t.slot !== 'night' || night))
  .sort((a, b) => (rank[a.t.priority] ?? 3) - (rank[b.t.priority] ?? 3) || a.i - b.i);
// Topics that lead to a paid note on sale may run in both slots (docs/note-posting-rules.md【指定 2026-12-18】):
// --avoid-series does not push them back.
let onSale = [];
try { onSale = require('./paid-products.json').products.filter(p => p.status === 'on_sale').map(p => p.id); } catch (e) {}
const pick = cands.find(c => c.t.series !== avoid || onSale.includes(c.t.paidUpsell)) || cands[0];
if (!pick) { console.error('no pending topic for this month'); process.exit(1); }
console.log(JSON.stringify(pick.t, null, 2));
