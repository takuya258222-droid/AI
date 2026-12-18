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
    // 2点配置（docs/note-posting-rules.md「有料noteへの導線」）: 中盤の■（■2〜最後の1つ前）に記事テーマ直結の1文リンク、最後の■に案内。
    const tok = `[[NOTE:${p.key}|`, pos = []; for (let i = body.indexOf(tok); i >= 0; i = body.indexOf(tok, i + 1)) pos.push(i);
    const heads = []; for (let i = body.indexOf('\n■'); i >= 0; i = body.indexOf('\n■', i + 1)) heads.push(i);
    const last = heads[heads.length - 1] ?? -1, second = heads[1] ?? Infinity;
    if (!pos.length) fails.push(`有料note「${p.short}」への案内がない（${p.funnelRule}）`);
    else {
      if (!pos.some(i => i > last)) fails.push('有料noteへの案内を最後の■の中に置く');
      if (!pos.some(i => i > second && i < last)) fails.push('中盤の■（■2〜最後の1つ前）に、その記事の題材に直結した1文の有料noteリンクがない');
      if (pos.length > 2) fails.push(`有料noteへのリンクが ${pos.length} 個（中盤1＋最後1の2個まで）`);
      if (pos.some(i => i < second)) fails.push('リードと■1には有料noteのリンクを置かない（予告の1文だけ）');
    }
    const lead = body.slice(0, heads[0] ?? 0);
    if (!/最後に|記事の最後|最後の章/.test(lead)) warns.push('リードに「最後に〜も紹介します」の予告の1文がない');
    if (/【|】/.test(art.title || '')) fails.push('このシリーズのタイトルに【】を使わない（note公式の指針）');
    // SEO: 検索キーワード（topic-queue の seoKeyword の先頭語）をタイトル・リード・■見出しに入れる
    let kw = art.seoKeyword;
    if (!kw) try { const q = JSON.parse(fs.readFileSync(require('path').join(__dirname, 'topic-queue.json'), 'utf8')); kw = ((q.topics || q).find(t => t.id === art.id) || {}).seoKeyword; } catch (e) {}
    if (kw) {
      const main = kw.split(/\s+/)[0];
      if (!(art.title || '').includes(main)) fails.push(`タイトルに検索キーワード「${main}」がない`);
      else if ((art.title || '').indexOf(main) > 12) warns.push(`検索キーワード「${main}」をタイトルの前の方に置く`);
      if (!lead.slice(0, 120).includes(main)) fails.push(`リードの最初の120字に検索キーワード「${main}」がない`);
      const hs = body.match(/^■.*$/gm) || []; const hit = hs.filter(h => h.includes(main) || kw.split(/\s+/).slice(1).some(w => h.includes(w))).length;
      if (hit < 2) warns.push(`■見出しのうち検索キーワードを含むのが ${hit} 個（2個以上が目安）`);
    }
    if ((art.title || '').length > 32) warns.push(`タイトル ${art.title.length} 字（このシリーズは32字以内が目安）`);
  }
  const keys = new Set(notes.map(t => t.match(/NOTE:([^|]+)/)[1]));
  if (keys.size > 2) warns.push(`記事リンク先が ${keys.size} 本（2本まで）`);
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
