// title-features.js — the title traits we track. Used by fetch-stats.js (which traits earn views on this
// account) and score-title.js (rank candidate titles before posting).
const OCC = /看護師|准看護師|介護|薬剤師|理学療法士|保育士|エンジニア|営業|事務|公務員|コンサル|販売|経理|人事|マーケ|SE\b|SIer|SES|施工管理|ドライバー|工場|製造|教員|栄養士|歯科|医療|福祉|美容|飲食|不動産|銀行|保険/;
const FEATURES = {
  persona_age:  { re: /[0-9０-９]{2}\s*(歳|代)/, prior: 6, label: '年齢・年代が入っている（◯歳／◯代）' },
  persona_job:  { re: OCC, prior: 8, label: '職種・業界が入っている（看護師／営業 など）' },
  money:        { re: /[0-9０-９][0-9０-９,.]*\s*(万円|万|億円|円)/, prior: 6, label: '金額が入っている（◯万円）' },
  change:       { re: /[0-9０-９][^→]{0,12}→[^→]{0,12}[0-9０-９]/, prior: 5, label: '変化が入っている（A→B）' },
  two_numbers:  { fn: t => (t.match(/[0-9０-９][0-9０-９,.]*/g) || []).length >= 2, prior: 3, label: '数字が2つ以上' },
  promise:      { re: /全部|早見表|一覧|テンプレ|チェックリスト|給与明細|時間割|手順|比較|プロンプト付き|コピペ/, prior: 5, label: '得られるものを約束（早見表／全部書く など）' },
  label:        { re: /^【[^】]{2,14}】/, prior: 2, label: '先頭に【ラベル】' },
  question:     { re: /[?？]/, prior: 2, label: '問いかけ（？）' },
  contrast:     { re: /なのに|でも|のに|ただし|じゃない|ではない|一方/, prior: 3, label: '逆説・意外性（なのに／でも）' },
  source:       { re: /厚労省|総務省|公的データ|統計|調査|データ/, prior: 2, label: '出典・データを示す' },
  year:         { re: /20[0-9]{2}年(版)?/, prior: 1, label: '年・年版' },
  long:         { fn: t => [...t].length >= 40, prior: 0, label: '40字以上の長いタイトル' },
  two_part:     { re: /[。｜|]/, prior: 2, label: '2文・2部構成（。や｜）' },
};
const HYPE = /最強|完全攻略|必ず|絶対|ヤバい|オワコン|知らないと損|手遅れ|誰でも|リスクゼロ|99%が知らない|人生変わ/;
const zen = t => [...t].reduce((n, ch) => n + (/[ -~｡-ﾟ]/.test(ch) ? 0.5 : 1), 0);

function featuresOf(title) {
  const out = {};
  for (const [k, f] of Object.entries(FEATURES)) out[k] = f.re ? f.re.test(title) : f.fn(title);
  return out;
}
module.exports = { FEATURES, HYPE, featuresOf, zen };
