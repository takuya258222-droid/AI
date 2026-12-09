// pick-affiliates.js — choose affiliate programs for an article and write them into its JSON.
// Usage: node pick-affiliates.js <article.json>
// Reads article.stage (潜在 / 比較検討 / 行動直前), article.affiliateTags (from the topic), article.series.
// score = reward × approval (0.3 when unknown) × boost (series-config, default 1; set on programs to push) × match (tags overlap). Count per stage from affiliatePolicy.perStage
// (a hub/comparison article may take up to 5). Writes affiliateLinks [{text, url, key, fitFor, notFor}].
const fs = require('fs');
const path = require('path');
const artPath = process.argv[2];
if (!artPath) { console.error('Usage: node pick-affiliates.js <article.json>'); process.exit(1); }
const art = JSON.parse(fs.readFileSync(artPath, 'utf8'));
const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, 'series-config.json'), 'utf8'));
const DEFAULT_TAGS = {
  'career-stories': ['young-agent', 'general-agent'],
  'ai-career': ['coaching', 'it-agent'],
  'industry-news': ['general-agent', 'highclass-agent'],
  'shinsotsu-industry': ['shinsotsu', 'second-grad'],
  'shinsotsu-map': ['shinsotsu', 'second-grad'],
};
const tags = art.affiliateTags?.length ? art.affiliateTags : (DEFAULT_TAGS[art.series] || ['general-agent']);
const n = art.hub ? 5 : (cfg.affiliatePolicy?.perStage?.[art.stage] ?? 2);
const ranked = Object.entries(cfg.affiliateLinks)
  .filter(([, p]) => p.noteDomainAllowed !== false && p.url)
  .map(([key, p]) => ({ key, p, score: (p.reward || 0) * (p.approval ?? 0.3) * (p.boost ?? 1) * ((p.tags || []).some(t => tags.includes(t)) ? 1 : 0) }))
  .filter(x => x.score > 0)
  .sort((a, b) => b.score - a.score)
  .slice(0, n);
art.affiliateLinks = ranked.map(({ key, p }) => ({ text: `${p.name}｜${p.cta || '無料で相談する'}`, url: p.url, key, fitFor: p.fitFor, notFor: p.notFor }));
fs.writeFileSync(artPath, JSON.stringify(art, null, 2));
for (const r of ranked) console.log(`${r.key.padEnd(12)} score ${Math.round(r.score)}  向く: ${r.p.fitFor} / 向かない: ${r.p.notFor}`);
if (!ranked.length) console.log('(no matching program — publish without affiliate links)');
