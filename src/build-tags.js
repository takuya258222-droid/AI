// build-tags.js — fill art.hashtags up to MAX with tags that actually relate to the article.
// Order: tags written for the article → dictionary tags whose keyword appears in the title/body → the series pool.
// Usage: node src/build-tags.js <article.json> [max=30]
// 【指定】タグは多いほどよい（2026-12）→ noteの上限30個まで埋める。ただし本文に出てこない話題のタグは足さない（スパム判定を避ける）。
const fs = require('fs'), path = require('path');
const [, , artPath, maxArg] = process.argv;
if (!artPath) { console.error('Usage: node build-tags.js <article.json> [max]'); process.exit(1); }
const MAX = Math.min(+maxArg || 30, 30);   // note rejects a post with more than 30 tags (API 422, checked 2026-12)
const art = JSON.parse(fs.readFileSync(artPath, 'utf8'));
const cfg = JSON.parse(fs.readFileSync(path.join(__dirname, 'series-config.json'), 'utf8'));
const pool = (cfg.series.find(s => s.id === art.series) || {}).hashtagPool || [];
const text = (art.title || '') + (art.body || '');

// keyword (regex on title/body) → tags
const DICT = [
  [/転職/, ['転職', '転職活動', '転職したい', '転職準備', '転職ノウハウ', '中途採用', 'キャリアチェンジ']],
  [/年収|給与|給料|賃金/, ['年収', '年収アップ', '給料', '給与', 'お金', '収入']],
  [/賞与|ボーナス/, ['ボーナス', '賞与', '冬のボーナス']],
  [/賃上げ|春闘|昇給/, ['賃上げ', '春闘', '昇給']],
  [/退職|辞め/, ['退職', '退職準備', '仕事辞めたい', '会社辞めたい']],
  [/エージェント/, ['転職エージェント', '転職サービス', 'キャリア相談']],
  [/面接/, ['面接', '面接対策']],
  [/職務経歴書|履歴書|書類/, ['職務経歴書', '履歴書', '書類選考']],
  [/求人/, ['求人', '求人情報', '有効求人倍率']],
  [/20代|第二新卒/, ['20代', '20代転職', '第二新卒', '若手社員']],
  [/30代/, ['30代', '30代転職', 'アラサー']],
  [/40代/, ['40代', '40代転職', 'ミドル世代']],
  [/50代/, ['50代', 'ミドルシニア']],
  [/AI|ＡＩ|生成AI|ChatGPT|Claude/, ['AI', '生成AI', 'AI活用', 'ChatGPT', 'Claude', '業務効率化', 'DX', 'プロンプト']],
  [/リスキリング|学び直し|資格|スキル/, ['リスキリング', 'スキルアップ', '学び直し', '資格', '自己投資']],
  [/副業|フリーランス/, ['副業', 'フリーランス', '複業']],
  [/残業|労働時間|働き方|有給/, ['働き方', '残業', 'ワークライフバランス', '有給休暇', '働き方改革']],
  [/評価|昇進|キャリア/, ['キャリア', 'キャリア設計', 'キャリアアップ', 'キャリアプラン', '人事評価', '自己分析', '市場価値']],
  [/調査|統計|データ|厚生労働省|厚労省/, ['データ', '統計', '調査', 'データで見る']],
  [/業界|業種/, ['業界研究', '企業研究', '転職市場', '労働市場']],
  [/IT|情報通信|エンジニア/, ['IT業界', 'エンジニア', 'ITエンジニア']],
  [/看護/, ['看護師', '看護師転職']], [/介護/, ['介護', '介護職', '介護士']], [/薬剤師/, ['薬剤師', '薬剤師転職']],
  [/保育/, ['保育士', '保育士転職']], [/営業/, ['営業', '営業職']], [/公務員/, ['公務員', '公務員転職']],
  [/コンサル/, ['コンサル', 'コンサルタント']], [/スタートアップ|ベンチャー/, ['スタートアップ', 'ベンチャー']],
  [/正社員|会社員/, ['会社員', '正社員', 'サラリーマン', '社会人', '仕事', 'ビジネス', '仕事の悩み']],
  [/経済|市場|景気/, ['経済', '日本経済', 'ニュース解説']],
  [/20[0-9]{2}年/, [(text.match(/20[0-9]{2}年/) || [''])[0]]],
];
// noteは「&」「-」空白などを含むタグを保存しない（2026-12 実測：M&A, J-Startup, Sakana AI が落ちた）
const clean = t => String(t).replace(/^[#＃]/, '').trim();
const out = [];
const add = t => { t = clean(t); if (t && t.length <= 20 && !/[&＆\-\s.\/]/.test(t) && !out.includes(t) && out.length < MAX) out.push(t); };
(art.hashtags || []).forEach(add);
const prof = cfg.tagProfiles?.[art.tagProfile || (art.paidUpsell === 'P7' ? 'ai-app' : '')];
if (prof) {   // AI app articles: AI tags + pool tags that appear in the text; no career/salary dictionary tags
  prof.always.forEach(add);
  prof.pool.filter(t => text.includes(t)).forEach(add);
} else {
  for (const [re, tags] of DICT) if (re.test(text)) tags.forEach(add);
  pool.filter(t => text.includes(t) || ['転職', 'キャリア', '仕事', '会社員', '働き方'].includes(t)).forEach(add);
}
art.hashtags = out;
fs.writeFileSync(artPath, JSON.stringify(art, null, 2));
console.log(`hashtags: ${out.length}\n${out.join(' ')}`);
