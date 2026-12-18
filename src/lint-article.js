// lint-article.js — NG-word and rule check for an article JSON before images/publishing.
// Usage: node lint-article.js <article.json>   exit 2 on failures (do not publish), warnings are printed.
// Lists: reports/note読者の関心とアフィリエイトと有料記事.md (b) NGワード, docs/note-posting-rules.md
const fs = require('fs');
const art = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const linkText = (art.affiliateLinks || []).map(l => l.text).join('\n');
const visualText = JSON.stringify([art.cover || {}, art.visuals || []]);
const all = [art.title, art.body, linkText, visualText].join('\n');
const FAIL = [
  [/(必ず|絶対(に)?|確実に|誰でも)[^。\n]{0,12}(上が|稼|受か|成功|内定|転職でき|増え|儲|通過|採用され)|100%(上が|稼|受か|成功|内定|転職)|リスクゼロ|(年収|内定|収入|成果)[^。\n]{0,6}保証|間違いない/, '断定・保証表現'],
  [/業界No\.?1|日本一|最強|最高の|唯一の/, '最上級表現（出典があっても避ける）'],
  [/(?<!LINE)公式(?!アカウント|サイト|発表|データ|統計|ページ|資料|ヘルプ)/, '「公式」を名乗る表現'],
  [/激安|今だけ/, '期限のない限定表現'],
  [/今すぐ登録しないと|手遅れ|知らないと損|ヤバい|オワコン/, '煽り表現'],
  [/ステマではない|案件ではない|本音レビュー/, '打ち消し表示'],
  [/(エージェント|サービス|サイト|会社)[^。\n]{0,10}(最悪|やめとけ|使うな)|(最悪|やめとけ|使うな)[^。\n]{0,10}(エージェント|サービス|サイト)/, '他社を貶める表現'],
  [/評判\s*悪い|マズい|怪しい/, 'ネガティブキーワード狙い'],
  [/年収\d+万円?(アップ|UP)(確定|保証|できる)/, '年収アップの断定'],
  [/稼げる|月\d+万円?稼ぐ/, '収益の約束'],
  [/暴露|闇|裏側を元/, '煽りタイトル'],
];
const WARN = [
  [/必ず|絶対|100%|最悪/, '強い言い切り（読者への断定になっていないか確認）'],
  [/私が(使った|登録した|相談した)|登録してみた/, '一人称の体験（実体験フラグがなければ不可）'],
  [/続きは(LINE|公式LINE|こちら)/, '記事が自己完結していない'],
];
const fails = [], warns = [];
for (const [re, why] of FAIL) { const m = all.match(re); if (m) fails.push(`${why}: 「${m[0]}」`); }
for (const [re, why] of WARN) { const m = all.match(re); if (m) warns.push(`${why}: 「${m[0]}」`); }
if (/おすすめ/.test(art.body || '') && !/向いている|向いていない|向く人|向かない人/.test(art.body || '')) warns.push('「おすすめ」があるのに向き不向きの併記がない');
if (!(art.sources || []).length) fails.push('sources が空');
const body = art.body || '';
const len = body.replace(/\[\[PR(:\d+)?\]\]/g, '').replace(/\[\[(?:LINK:\d+|NOTE:n[0-9a-f]{12})\|([^\]]+)\]\]/g, '$1').length;
const inlineLinks = (body.match(/\[\[LINK:\d+\|[^\]]+\]\]/g) || []);
for (const t of inlineLinks) { const n = +t.match(/LINK:(\d+)/)[1]; if (!(art.affiliateLinks || [])[n - 1]) fails.push(`テキストリンク ${t} の番号に対応する案件がない`); }
if (inlineLinks.length > 2 && !art.hub) warns.push(`文中テキストリンクが ${inlineLinks.length} 個（2個まで）`);
// Paid-note funnel: articles in a product's series must point to it once, near the end (src/paid-products.json).
{
  const prods = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, 'paid-products.json'), 'utf8')).products.filter(p => p.status === 'on_sale');
  const notes = body.match(/\[\[NOTE:([^|\]]+)\|[^\]]+\]\]/g) || [];
  for (const t of notes) if (!/^\[\[NOTE:n[0-9a-f]{12}\|/.test(t)) fails.push(`記事リンク ${t} のキーが不正`);
  for (const p of prods) if ((p.series || []).includes(art.series) || (p.topicIds || []).includes(art.id)) {
    const at = body.indexOf(`[[NOTE:${p.key}|`);
    if (at < 0) fails.push(`有料note「${p.short}」への案内がない（${p.funnelRule}）`);
    else if (at < body.lastIndexOf('\n■')) fails.push(`有料noteへの案内は最後の■の中に置く`);
  }
  if (notes.length > 2) warns.push(`記事リンクが ${notes.length} 個（2個まで）`);
}
if (len < 3500) fails.push(`本文 ${len} 字（3,500字以上）`);
const prMarks = (body.match(/^\[\[PR(:\d+)?\]\]$/gm) || []).length;
const firstHead = body.indexOf('\n■'), firstPr = [body.indexOf('[[PR'), body.indexOf('[[LINK')].filter(x => x >= 0).sort((a, b) => a - b)[0] ?? -1;
if (firstPr >= 0 && firstHead >= 0 && firstPr < body.indexOf('\n■', firstHead + 1)) fails.push('リードや■1にPRリンクがある（■3以降に置く）');
if ((art.affiliateLinks || []).length && prMarks > 2 && !art.hub) warns.push(`本文中のPRリンクが ${prMarks} 個（比較ハブ以外は2個まで）`);
const tags = new Set((art.hashtags || []).map(t => String(t).replace(/^#/, '')));
if (tags.size < 20) warns.push(`ハッシュタグが ${tags.size} 個（20〜30個が目安）`);
const charts = (art.visuals || []).filter(v => ['column', 'line', 'stack', 'waterfall', 'bars'].includes(v.type)).length;
if ((art.visuals || []).length && charts < 2) warns.push(`グラフが ${charts} 枚（2枚以上が目安）`);
for (const v of art.visuals || []) if (v.lead && !/[0-9０-９]|が|は/.test(v.lead)) warns.push(`図の大見出しが結論の文になっていない: 「${v.lead}」`);
warns.forEach(w => console.log('warn: ' + w));
fails.forEach(f => console.log('FAIL: ' + f));
if (fails.length) { console.log(`\nLINT FAILED (${fails.length}). 直してから次へ進む。`); process.exit(2); }
console.log('lint ok');
