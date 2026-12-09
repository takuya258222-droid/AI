// icons.js — inline Lucide icons (lucide-static, ISC licence) for the image generator.
// icon(name, color, size) -> <svg> string; iconFor(text) picks an icon from keywords in the text.
const fs = require('fs');
const path = require('path');

const DIR = path.join(path.dirname(require.resolve('lucide-static/package.json')), 'icons');
const cache = {};

function svgOf(name) {
  if (!(name in cache)) {
    const f = path.join(DIR, `${name}.svg`);
    cache[name] = fs.existsSync(f) ? fs.readFileSync(f, 'utf8').replace(/<!--.*?-->/s, '').trim() : null;
  }
  return cache[name];
}

function has(name) { return !!svgOf(name); }

// size is a CSS length (default 1em so it scales with the surrounding text / fit()).
function icon(name, color = 'currentColor', size = '1em', stroke = 2.2) {
  const svg = svgOf(name) || svgOf('circle-dot');
  return svg
    .replace(/class="[^"]*"/, 'class="ic" aria-hidden="true"')
    .replace(/width="24"/, `width="${size}"`).replace(/height="24"/, `height="${size}"`)
    .replace(/stroke="currentColor"/, `stroke="${color}"`)
    .replace(/stroke-width="2"/, `stroke-width="${stroke}"`)
    .replace(/\s*\n\s*/g, ' ');
}

// First match wins: put specific words before generic ones.
const MAP = [
  [/AI|ＡＩ|生成|ChatGPT|Claude|Gemini|LLM|自動化|プロンプト/, 'bot'],
  [/プログラミング|エンジニア|開発|コード|IT|SES|システム/, 'code'],
  [/データ|分析|統計|調査/, 'chart-column'],
  [/年収|給与|給料|収入|報酬|賞与|ボーナス|手取り|万円|円/, 'banknote'],
  [/昇給|上昇|増加|伸び|アップ|成長|上がる|増え/, 'trending-up'],
  [/減少|下落|ダウン|下がる|減っ|低下/, 'trending-down'],
  [/副業|フリーランス|独立|個人/, 'laptop'],
  [/面接|対策|質問|聞かれ/, 'messages-square'],
  [/履歴書|職務経歴|書類|応募|エントリー/, 'file-text'],
  [/エージェント|担当者|相談|紹介/, 'handshake'],
  [/求人|転職サイト|サイト|検索|探す|調べ/, 'search'],
  [/内定|合格|成功|達成|決定/, 'badge-check'],
  [/失敗|後悔|注意|リスク|NG|危険|落とし穴|デメリット/, 'triangle-alert'],
  [/資格|学習|勉強|スキル|学び|研修|リスキ/, 'graduation-cap'],
  [/時間|残業|労働|働き方|週|勤務/, 'clock'],
  [/期間|月|スケジュール|いつ|時期|年度|カレンダー/, 'calendar-days'],
  [/会社|企業|業界|大手|中小|ベンチャー|メーカー/, 'building-2'],
  [/人材|採用|人手|チーム|組織|人数|人/, 'users'],
  [/キャリア|仕事|職種|転職/, 'briefcase'],
  [/目標|戦略|狙|ゴール|選び方/, 'target'],
  [/安定|守|保障|福利|安全/, 'shield-check'],
  [/コツ|ポイント|ヒント|アイデア|発想/, 'lightbulb'],
  [/比較|違い|vs|VS/, 'scale'],
  [/手順|ステップ|流れ|ロードマップ/, 'route'],
  [/チェック|確認|条件|基準/, 'list-checks'],
  [/未経験|はじめ|最初|スタート|挑戦/, 'rocket'],
  [/地方|都市|東京|地域|リモート|在宅/, 'map-pin'],
  [/女性|男性|年齢|歳|代/, 'user-round'],
  [/理由|なぜ|背景/, 'circle-help'],
  [/まとめ|結論/, 'flag'],
];

function iconFor(text, fallback = 'sparkles') {
  const s = String(text || '');
  for (const [re, name] of MAP) if (re.test(s) && has(name)) return name;
  return fallback;
}

const SERIES_ICON = { 'career-stories': 'route', 'ai-career': 'bot', 'industry-news': 'building-2', 'shinsotsu-industry': 'graduation-cap', 'shinsotsu-map': 'map' };

module.exports = { icon, iconFor, has, SERIES_ICON, MAP };
