/**
 * 反響管理（掘り起こし）— アンケート回答と案件サイトの申し込みを1つのカンバンで管理する Web アプリ
 *
 * 読むもの
 *  - LINE配信（アンケート）「回答者一覧」：ステータス・担当者・メモはこのシートに直接書き戻す（KPIダッシュボードと連動）
 *  - LINE配信「配信NGリスト」：人物NG・譲渡の判定
 *  - FS関西 おすすめ案件 エントリー（回答）：案件サイトからの申し込み
 *  - LINE案件登録「エントリー」・案件検索アプリの公開データ：申し込んだ案件の府県・市区町村
 * 書くもの
 *  - 案件サイトの申し込みのステータス・担当者・メモは、このプロジェクトが作る「反響管理データ」シートに保存
 */

const SURVEY_ID = '1sTuM5UVzj4gIs_5Nh2XxkUjXQD6EvbGVFuHZ-7rPxzk';
const SURVEY_TAB = '回答者一覧';
const NG_TAB = '配信NGリスト';
const ENTRY_ID = '1lO3Kp5b5caZ0iRuojdstjZQLugNFR1as77_-WEBm5h0';
const CASE_BOOK_ID = '1rX01IULA4p8gdECSDw-TzDxm4yhn1bVP_iRd7XygsVI';
const APP_CASES_URL = 'https://takuya258222-droid.github.io/AI/line_cases.json';
const STAFF_BASE = ['杉本', '菅沼', '石原', '横山', '鶴田', '馬場', '和田', '中村'];
const AGE_LIMIT = 65;

const MAIN_STATUSES = ['未接触', '接触済', 'アテンド', 'FIX', '実施', '内定', '入職'];
const OUT_STATUSES = ['対象外', 'アテンドNG', 'FIX NG', '実施キャンセル', '内定NG', '内定辞退', '入職キャンセル', '他社決定', '過去譲渡済み'];

const DOMAIN = 'kikari.co.jp';

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.action === 'stop') return stopPage_(p);
  if (p.action === 'bridge') return bridgePage_(p);
  if (p.action) return api_(p, null);
  if (!isStaff_()) {
    return HtmlService.createHtmlOutput('<p style="font-family:sans-serif;padding:24px">社内アカウント（@' + DOMAIN + '）でログインして、社内用のURLから開いてください。</p>');
  }
  // 最初のデータはページに埋め込む（Googleアカウントを複数ログインしていても表示できるように）
  let boot;
  try { boot = bootData_(p.fresh === '1'); boot.url = ScriptApp.getService().getUrl(); }
  catch (err) { boot = { error: String(err && err.message || err), url: ScriptApp.getService().getUrl() }; }
  const html = PAGE_HTML.replace('"__BOOT__"', function () { return JSON.stringify(boot).replace(/</g, '\\u003c'); });
  return HtmlService.createHtmlOutput(html)
    .setTitle('反響管理（掘り起こし）')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1, viewport-fit=cover')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function doPost(e) {
  const p = (e && e.parameter) || {};
  let body = null;
  try { body = JSON.parse((e.postData && e.postData.contents) || 'null'); } catch (err) { body = null; }
  if (p.action === 'stop') return stopPost_(p, body);
  if (p.action === 'sentform') {
    try { requireStaff_(); const r = recordSent_(JSON.parse(p.rows)); return HtmlService.createHtmlOutput('ok ' + r.saved); }
    catch (err) { return HtmlService.createHtmlOutput('ng: ' + String(err && err.message || err)); }
  }
  if (p.action === 'hide') {
    try { hideItem(p.key, p.name); return HtmlService.createHtmlOutput('ok'); }
    catch (err) { return HtmlService.createHtmlOutput('ng: ' + String(err && err.message || err)); }
  }
  if (p.action === 'save') {
    // 画面からの保存（フォーム送信の予備経路）
    try { saveItem(p.key, JSON.parse(p.patch)); return HtmlService.createHtmlOutput('ok'); }
    catch (err) { return HtmlService.createHtmlOutput('ng: ' + String(err && err.message || err)); }
  }
  return api_(p, body);
}

/* ---------- 表示を速くするための控え（前回の結果をすぐ出し、裏で最新に差し替える） ---------- */
const CACHE_SEC = 21600;
function cachePut_(obj) {
  try {
    const str = JSON.stringify(obj), c = CacheService.getScriptCache(), n = Math.ceil(str.length / 90000), m = { boot_n: String(n) };
    for (let i = 0; i < n; i++) m['boot_' + i] = str.substr(i * 90000, 90000);
    c.putAll(m, CACHE_SEC);
  } catch (e) { }
}
function cacheGet_() {
  try {
    const c = CacheService.getScriptCache(), n = Number(c.get('boot_n') || 0);
    if (!n) return null;
    const keys = []; for (let i = 0; i < n; i++) keys.push('boot_' + i);
    const got = c.getAll(keys); let str = '';
    for (let i = 0; i < n; i++) { if (got['boot_' + i] == null) return null; str += got['boot_' + i]; }
    return JSON.parse(str);
  } catch (e) { return null; }
}
function freshData_() { const d = { board: board_(), summary: summary_() }; cachePut_(d); return d; }
function bootData_(force) {
  if (!force) { const c = cacheGet_(); if (c) { c.cached = true; return c; } }
  return freshData_();
}
function getFresh() { requireStaff_(); return JSON.stringify(freshData_()); }
function cachePatch_(keys, patch, remove) {
  const c = cacheGet_(); if (!c || !c.board) return;
  const ks = Array.isArray(keys) ? keys : [keys];
  const hit = function (x) { return ks.indexOf(x.key) >= 0 || (x.keys || []).some(function (k) { return ks.indexOf(k) >= 0; }); };
  if (remove) c.board.items = c.board.items.filter(function (x) { return !hit(x); });
  else c.board.items.forEach(function (x) { if (hit(x)) { ['status', 'staff', 'memo', 'apo'].forEach(function (k) { if (patch[k] != null) x[k] = patch[k]; }); } });
  delete c.cached; cachePut_(c);
}

function isStaff_() {
  const m = String(Session.getActiveUser().getEmail() || '');
  return m.slice(-DOMAIN.length - 1) === '@' + DOMAIN;
}
function requireStaff_() { if (!isStaff_()) throw new Error('社内アカウントでログインしてください'); }

function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* ---------- 掘り起こしSMSボタン用の窓口 ---------- */
function api_(p, body) {
  try {
    if (p.action === 'ng') return json_(stopPhones_());
    if (p.action === 'entries') return json_(entriesSince_(p.since));
    if (p.action === 'sent') return json_(recordSent_(body));
    if (p.action === 'summary') return json_(summary_());
    return json_({ ok: false, error: 'unknown action' });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message || err) });
  }
}

function tab_(name, head) {
  const ss = store_().getParent();
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, head.length).setValues([head]);
    sh.setFrozenRows(1);
  }
  return sh;
}
function hiddenTab_() { return tab_('非表示', ['キー', '名前', '削除日時', '削除した人']); }
function stopTab_() { return tab_('配信停止', ['受付日時', '電話番号', 'src', '経路']); }
function sentTab_() { return tab_('送信記録', ['送信日', '電話番号', 'src', 'エリア', '層', '受信日時', '配信内容']); }

function phone11_(s) {
  let d = digits_(s);
  if (d.indexOf('81') === 0 && d.length === 12) d = '0' + d.slice(2);
  if (d && d[0] !== '0' && d.length === 10) d = '0' + d;
  return d;
}

/* 配信停止の一覧：[電話番号, src]。配信停止フォーム（社外の人が回答できるGoogleフォーム）の回答タブと「配信停止」タブの両方を読む */
function stopRows_() {
  const out = [];
  const seen = {};
  const add = function (tel, src) { const d = phone11_(tel); if (d.length >= 10 && d.length <= 11 && !seen[d]) { seen[d] = 1; out.push([d, String(src || '')]); } };
  const v = stopTab_().getDataRange().getValues();
  for (let i = 1; i < v.length; i++) add(v[i][1], v[i][2]);
  store_().getParent().getSheets().forEach(function (sh) {
    if (sh.getName().indexOf('フォームの回答') !== 0) return;
    const f = sh.getDataRange().getValues();
    if (!f.length) return;
    let c = -1;
    f[0].forEach(function (h, i) { if (/電話/.test(String(h))) c = i; });
    if (c < 0) return;
    for (let i = 1; i < f.length; i++) add(f[i][c], '');
  });
  return out;
}
function stopPhones_() { return stopRows_().map(function (r) { return r[0]; }); }

/* 1回だけ実行：配信停止フォームを仕上げて、回答をこのサイトの保存先シートにつなぐ */
function setupStopForm() {
  const props = PropertiesService.getScriptProperties();
  let form = null;
  const fid = props.getProperty('STOP_FORM_ID');
  if (fid) { try { form = FormApp.openById(fid); } catch (e) { form = null; } }
  if (!form) { form = FormApp.create('配信停止フォーム（反響管理）'); props.setProperty('STOP_FORM_ID', form.getId()); }
  form.setTitle('お仕事情報の配信停止｜ファーストスタッフィング');
  form.setDescription('今後、SMS・メールでのお仕事のご案内を停止します。ご登録の電話番号を入力して送信してください。\n※反映まで数日かかる場合があります。\n※お仕事のご相談は、これまで通りいつでも受け付けています。');
  form.getItems().forEach(function (it) { form.deleteItem(it); });
  const q = form.addTextItem().setTitle('電話番号（ハイフンなし）').setRequired(true);
  q.setValidation(FormApp.createTextValidation().requireTextMatchesPattern('^0[0-9]{9,10}$').setHelpText('数字だけで入力してください（例：09012345678）').build());
  form.setConfirmationMessage('配信停止を受け付けました。これまでご覧いただきありがとうございました。');
  form.setCollectEmail(false);
  try { form.setRequireLogin(false); } catch (e) { Logger.log('ログイン不要の設定: ' + e.message); }
  try { form.setLimitOneResponsePerUser(false); } catch (e) { }
  try { form.setShowLinkToRespondAgain(false); } catch (e) { }
  try { form.setDestination(FormApp.DestinationType.SPREADSHEET, store_().getParent().getId()); } catch (e) { Logger.log('回答先の設定: ' + e.message); }
  try { if (form.setPublished) form.setPublished(true); } catch (e) { Logger.log('公開の設定: ' + e.message); }
  try { form.setAcceptingResponses(true); } catch (e) { }
  const url = form.getPublishedUrl();
  let shortUrl = '';
  try { shortUrl = form.shortenFormUrl(url); } catch (e) { }
  props.setProperty('STOP_FORM_URL', shortUrl || url);
  Logger.log('編集URL: ' + form.getEditUrl());
  Logger.log('配信停止フォーム: ' + url);
  Logger.log('短縮URL: ' + shortUrl);
}

function entriesSince_(since) {
  const from = since ? new Date(String(since) + 'T00:00:00+09:00') : new Date(Date.now() - 90 * 864e5);
  const v = SpreadsheetApp.openById(ENTRY_ID).getSheets()[0].getDataRange().getValues();
  const h = v[0].map(String);
  const ix = function (re) { for (let i = 0; i < h.length; i++) if (re.test(h[i])) return i; return -1; };
  const iAt = ix(/タイムスタンプ/), iN = ix(/名前/), iT = ix(/電話/), iS = ix(/流入/);
  const out = [];
  for (let i = 1; i < v.length; i++) {
    const at = v[i][iAt];
    if (!(at instanceof Date) || at < from) continue;
    if (/テスト/.test(String(v[i][iN] || '')) || /TEST|テスト/i.test(iS >= 0 ? String(v[i][iS] || '') : '')) continue;
    out.push({ date: Utilities.formatDate(at, 'Asia/Tokyo', 'yyyy-MM-dd HH:mm'), phone: phone11_(v[i][iT]), name: String(v[i][iN] || ''), src: iS >= 0 ? String(v[i][iS] || '') : '' });
  }
  return out;
}

function recordSent_(list) {
  if (!Array.isArray(list)) throw new Error('送信記録は配列で送ってください');
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const now = Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy/MM/dd HH:mm:ss');
    const rows = list.slice(0, 5000).map(function (r) {
      return [String(r.date || '').slice(0, 10), phone11_(r.phone), String(r.src || ''), String(r.area || ''), String(r.seg || ''), now, String(r.note || '').slice(0, 80)];
    }).filter(function (r) { return r[1].length >= 10; });
    if (rows.length) {
      const sh = sentTab_();
      if (!String(sh.getRange(1, 7).getValue() || '')) sh.getRange(1, 7).setValue('配信内容');
      sh.getRange(sh.getLastRow() + 1, 1, rows.length, 7).setNumberFormat('@').setValues(rows);
    }
    return { ok: true, saved: rows.length };
  } finally { lock.releaseLock(); }
}

/* src＝d＋エリア(k/o/h)＋層(1〜6、0は全員に一斉送信)＋A/B（一斉送信は x。集計ではA側に入れる） */
const AREA_ = { k: '京都・奈良', o: '大阪', h: '兵庫' };
const SEG_ = { 0: '一斉送信', 1: '就業経験', 2: '選考経験', 3: '面談済み', 4: '接触済み', 5: '未接触', 6: '休眠' };
function parseSrc_(src) {
  const m = /^d([koh])([0-6])([abx])$/i.exec(String(src || '').trim());
  if (!m) return null;
  return { area: AREA_[m[1].toLowerCase()], seg: m[2] + ' ' + SEG_[m[2]], ab: m[3].toLowerCase() === 'x' ? 'A' : m[3].toUpperCase() };
}

function summary_() {
  const by = {};
  const get = function (src) {
    const k = String(src || '').trim().toLowerCase();
    if (!by[k]) by[k] = { src: k, sent: 0, entries: 0, entryPeople: {}, stops: 0, info: parseSrc_(k) };
    return by[k];
  };
  const sv = sentTab_().getDataRange().getValues();
  const sentPhones = {};
  for (let i = 1; i < sv.length; i++) { if (!sv[i][2]) continue; get(sv[i][2]).sent++; sentPhones[phone11_(sv[i][1])] = String(sv[i][2]).toLowerCase(); }
  entriesSince_('2000-01-01').forEach(function (e) {
    if (!parseSrc_(e.src)) return;
    const o = get(e.src);
    if (!o.entryPeople[e.phone]) { o.entryPeople[e.phone] = 1; o.entries++; }
  });
  stopRows_().forEach(function (r) {
    const src = r[1] || sentPhones[r[0]] || '';
    if (parseSrc_(src)) get(src).stops++;
  });
  return Object.keys(by).map(function (k) { const o = by[k]; delete o.entryPeople; return o; })
    .filter(function (o) { return o.info; })
    .sort(function (a, b) { return a.src < b.src ? -1 : 1; });
}

function getSummary() { requireStaff_(); return JSON.stringify(summary_()); }

/* ---------- Duoの掘り起こしSMSボタンとの橋渡し（社内ログインのまま、別ウィンドウ経由で受け渡す） ---------- */
const DUO_ORIGIN = 'https://first-staffing.duo.arrove.jp';
function bridgePage_(p) {
  if (!isStaff_()) return HtmlService.createHtmlOutput('<p style="font-family:sans-serif;padding:24px">社内アカウント（@' + DOMAIN + '）でログインしてから、もう一度ボタンを押してください。</p>');
  const data = {
    origin: DUO_ORIGIN,
    url: ScriptApp.getService().getUrl(),
    ng: stopPhones_(),
    entries: entriesSince_(/^\d{4}-\d{2}-\d{2}$/.test(String(p.since || '')) ? p.since : ''),
    at: Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy-MM-dd HH:mm'),
  };
  const html = BRIDGE_HTML.replace('"__DATA__"', function () { return JSON.stringify(data).replace(/</g, '\\u003c'); });
  return HtmlService.createHtmlOutput(html).setTitle('反響管理 ⇄ 掘り起こしSMSボタン')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}
function bridgeSent(rows) { requireStaff_(); return recordSent_(rows); }

/* ---------- 配信停止ページ ---------- */
function stopPage_(p) {
  const url = ScriptApp.getService().getUrl();
  const html = STOP_HTML.replace('__URL__', JSON.stringify(url)).replace('__SRC__', JSON.stringify(String(p.src || '').slice(0, 20)));
  return HtmlService.createHtmlOutput(html).setTitle('配信停止の手続き｜ファーストスタッフィング')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}
function stopPost_(p, body) {
  const tel = phone11_((body && body.tel) || p.tel);
  if (tel.length < 10 || tel.length > 11) return json_({ ok: false, error: '電話番号を確認してください' });
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    stopTab_().appendRow([Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy/MM/dd HH:mm:ss'), "'" + tel, String((body && body.src) || p.src || '').slice(0, 20), '停止ページ']);
  } finally { lock.releaseLock(); }
  return json_({ ok: true });
}

function submitStop(tel, src) {
  const r = stopPost_({}, { tel: tel, src: src });
  return JSON.parse(r.getContent());
}

/* 初回だけ実行：保存先のシートを作る */
function setup() {
  store_(); stopTab_(); sentTab_();
  Logger.log('保存先シート: ' + store_().getParent().getUrl());
}

/* ---------- 保存用シート ---------- */
function store_() {
  const props = PropertiesService.getScriptProperties();
  let id = props.getProperty('STORE_ID');
  let ss = null;
  if (id) { try { ss = SpreadsheetApp.openById(id); } catch (e) { ss = null; } }
  if (!ss) {
    ss = SpreadsheetApp.create('反響管理データ（案件サイト）');
    const sh = ss.getSheets()[0];
    sh.setName('状態');
    sh.getRange(1, 1, 1, 6).setValues([['キー', 'ステータス', '担当者', 'メモ', '更新日時', '更新者']]);
    sh.setFrozenRows(1);
    props.setProperty('STORE_ID', ss.getId());
  }
  return ss.getSheetByName('状態');
}

/* ---------- 共通 ---------- */
function norm_(s) { return String(s == null ? '' : s).normalize('NFKC').replace(/[\s　]/g, ''); }
function digits_(s) { return String(s == null ? '' : s).replace(/[^0-9]/g, ''); }
function telFmt_(s) {
  let d = digits_(s);
  if (d && d[0] !== '0' && d.length === 10) d = '0' + d;
  if (d.length === 11) return d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
  if (d.length === 10) return d.slice(0, 2) + '-' + d.slice(2, 6) + '-' + d.slice(6);
  return d;
}
function fmtDate_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, 'Asia/Tokyo', 'yyyy/MM/dd HH:mm');
  return String(v || '');
}
function ageFrom_(dob) {
  if (!dob) return '';
  let d = dob instanceof Date ? dob : new Date(String(dob).replace(/\./g, '-').replace(/\//g, '-'));
  if (isNaN(d)) return '';
  const now = new Date();
  let a = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) a--;
  return (a > 0 && a < 110) ? a : '';
}

/* 住所の文字から支店を決める（京都＝京都・奈良・滋賀など／兵庫／大阪北／大阪南） */
const SOUTH_ = ['大正区', '天王寺区', '浪速区', '東成区', '生野区', '阿倍野区', '住吉区', '東住吉区', '西成区', '住之江区', '平野区',
  '堺', '富田林', '河内長野', '松原', '羽曳野', '大阪狭山', '八尾', '柏原', '藤井寺', '東大阪', '四條畷', '四条畷', '高石',
  '太子町', '河南町', '千早赤阪', '岸和田', '泉大津', '貝塚', '泉佐野', '和泉', '泉南', '阪南', '忠岡', '熊取', '田尻', '岬町', '南河内'];
const NORTH_ = ['福島区', '此花区', '西区', '港区', '旭区', '城東区', '鶴見区', '北区', '中央区', '東淀川', '西淀川', '淀川区', '都島',
  '吹田', '高槻', '茨木', '摂津', '守口', '枚方', '寝屋川', '大東', '門真', '豊中', '池田', '箕面', '交野', '島本', '豊能', '能勢', '梅田', '新大阪', '江坂', '千里'];
const HYOGO_ = ['兵庫', '神戸', '尼崎', '西宮', '芦屋', '伊丹', '宝塚', '川西', '明石', '姫路', '加古川', '三田', '猪名川', '高砂'];
const KYOTO_ = ['京都', '奈良', '滋賀', '和歌山', '宇治', '長岡京', '向日', '亀岡', '城陽', '八幡', '京田辺', '木津', '生駒', '橿原', '大和', '天理', '香芝', '大津', '草津'];

function branch_(text) {
  const t = norm_(text);
  if (!t) return '不明';
  const posOf = function (list) {
    let p = Infinity;
    list.forEach(function (w) { const i = t.indexOf(w); if (i >= 0 && i < p) p = i; });
    return p;
  };
  // 一番先に出てくる地域を採用（「兵庫県・中央区」は兵庫、「大阪府, 兵庫県…」は先頭側）
  const cands = [['兵庫', posOf(HYOGO_)], ['京都', posOf(KYOTO_)], ['大阪南', posOf(SOUTH_)], ['大阪北', posOf(NORTH_)]];
  const osakaPos = t.indexOf('大阪');
  cands.sort(function (a, b) { return a[1] - b[1]; });
  const top = cands[0];
  if (top[1] === Infinity) return osakaPos >= 0 ? '大阪北' : '不明';
  // 「大阪府」が地域名より先に書かれていて、先頭が兵庫・京都なら大阪側を見直す
  if (osakaPos >= 0 && osakaPos < top[1] && (top[0] === '兵庫' || top[0] === '京都')) {
    const s = posOf(SOUTH_), n = posOf(NORTH_);
    if (s < Infinity || n < Infinity) return s < n ? '大阪南' : '大阪北';
    return '大阪北';
  }
  return top[0];
}

/* ---------- 読み込み ---------- */
function readNg_() {
  const sh = SpreadsheetApp.openById(SURVEY_ID).getSheetByName(NG_TAB);
  const v = sh.getDataRange().getValues();
  const map = {};
  for (let i = 1; i < v.length; i++) {
    const k = norm_(v[i][0]);
    if (k) map[k] = { kind: String(v[i][2] || '').normalize('NFKC'), why: String(v[i][3] || '') };
  }
  return map;
}

function ngKind_(kind) {
  if (/譲渡/.test(kind)) return '譲渡';
  return '人物NG';
}

function readSurvey_(ng) {
  const sh = SpreadsheetApp.openById(SURVEY_ID).getSheetByName(SURVEY_TAB);
  const v = sh.getDataRange().getValues();
  const out = [];
  const staff = {};
  for (let i = 1; i < v.length; i++) {
    const r = v[i];
    if (r[15]) staff[String(r[15]).trim()] = 1;
    if (!r[1] && !r[8]) continue;
    const name = String(r[1] || '');
    if (/テスト/.test(name) || name === '杉本' || name === '杉本卓也') continue;
    const reasonRaw = String(r[12] || '').normalize('NFKC');
    const reasons = [];
    if (/人物/.test(reasonRaw)) reasons.push('人物NG');
    if (/譲渡/.test(reasonRaw)) reasons.push('譲渡');
    if (/年齢/.test(reasonRaw)) reasons.push('年齢NG');
    if (/週/.test(reasonRaw)) reasons.push('週2以下');
    const ngHit = ng[norm_(name)];
    if (ngHit && reasons.indexOf(ngKind_(ngHit.kind)) < 0) reasons.unshift(ngKind_(ngHit.kind));
    if (reasonRaw && !reasons.length) reasons.push(reasonRaw);
    const area = String(r[3] || '');
    out.push({
      key: 'S|' + fmtDate_(r[0]) + '|' + digits_(r[8]),
      src: 'アンケート',
      from: 'アンケートフォーム（LINE配信）への回答',
      at: fmtDate_(r[0]),
      name: name,
      tel: telFmt_(r[8]),
      job: String(r[2] || ''),
      area: area,
      branch: branch_(area),
      days: String(r[4] || ''),
      age: r[9] || ageFrom_(r[13]),
      wish: String(r[11] || ''),
      status: String(r[5] || '未接触'),
      staff: String(r[6] || ''),
      memo: String(r[7] || ''),
      reasons: reasons,
      ngWhy: ngHit ? ngHit.why : '',
      detail: [
        ['希望施設', r[10]], ['電話対応可能時刻', r[11]], ['経験年数', r[14]], ['生年月日', fmtDate_(r[13]).slice(0, 10)],
      ].filter(function (p) { return p[1]; }).map(function (p) { return [p[0], String(p[1])]; }),
    });
  }
  return { rows: out, staff: Object.keys(staff) };
}

function appCaseMap_(ids) {
  const found = {};
  if (!ids.length) return found;
  const cache = CacheService.getScriptCache();
  const need = [];
  ids.forEach(function (id) {
    const c = cache.get('case_' + id);
    if (c) found[id] = JSON.parse(c); else need.push(id);
  });
  if (!need.length) return found;
  try {
    const j = JSON.parse(UrlFetchApp.fetch(APP_CASES_URL, { muteHttpExceptions: true }).getContentText('UTF-8'));
    const f = j.fields;
    const iId = f.indexOf('id'), iP = f.indexOf('pref'), iC = f.indexOf('city'), iT = f.indexOf('town'), iJ = f.indexOf('job'), iY = f.indexOf('type');
    const want = {};
    need.forEach(function (id) { want[id] = 1; });
    j.rows.forEach(function (r) {
      const id = r[iId];
      if (want[id]) {
        const o = { pref: r[iP] || '', city: (r[iC] || '') + (r[iT] || ''), job: r[iJ] || '', type: r[iY] || '' };
        found[id] = o;
        cache.put('case_' + id, JSON.stringify(o), 21600);
      }
    });
  } catch (e) { /* 取れなくても一覧は出す */ }
  return found;
}

/* BO…の案件名：案件検索アプリの公開データから逆引き（アプリ・LPと同じ計算式）。引けた名前は6時間控える */
const APP_DATA_URL = 'https://takuya258222-droid.github.io/AI/';
function appCaseId_(name, cat) {
  const bytes = Utilities.newBlob(String(name || '').normalize('NFKC').trim() + '|' + (cat || '')).getBytes();
  const M = BigInt('0xFFFFFFFFFFFFFFFF'), P = BigInt('0x100000001B3');
  let h = BigInt('0xCBF29CE484222325');
  for (let i = 0; i < bytes.length; i++) { h ^= BigInt(bytes[i] & 255); h = (h * P) & M; }
  return 'BO' + (h % (BigInt(36) ** BigInt(8))).toString(36).toUpperCase().padStart(8, '0');
}
function appCaseNames_(ids) {
  const out = {};
  if (!ids.length || typeof BigInt === 'undefined') return out;
  const cache = CacheService.getScriptCache();
  const got = cache.getAll(ids.map(function (id) { return 'bn_' + id; }));
  const need = {}; let miss = 0;
  ids.forEach(function (id) { const v = got['bn_' + id]; if (v != null) out[id] = v; else { need[id] = 1; miss++; } });
  if (!miss) return out;
  try {
    const html = UrlFetchApp.fetch(APP_DATA_URL, { muteHttpExceptions: true }).getContentText('UTF-8');
    const st = html.indexOf('const D_KANSAI=');
    if (st < 0) return out;
    const en = html.indexOf('}];\n', st);
    const data = JSON.parse(html.slice(st + 'const D_KANSAI='.length, en + 2));
    const put = {};
    data.forEach(function (r) {
      const id = appCaseId_(r.n, r.cat);
      if (need[id] && out[id] == null) { out[id] = String(r.n || ''); put['bn_' + id] = out[id]; }
    });
    Object.keys(need).forEach(function (id) { if (out[id] == null) put['bn_' + id] = ''; });
    cache.putAll(put, 21600);
  } catch (e) { }
  return out;
}

function readSheetCases_() {
  // LINE案件登録「エントリー」タブ：a〜 の案件の府県・市区町村・施設名（案件ID＋電話で引く）
  const map = {};
  try {
    const v = SpreadsheetApp.openById(CASE_BOOK_ID).getSheetByName('エントリー').getDataRange().getValues();
    for (let i = 1; i < v.length; i++) {
      const id = String(v[i][1] || '').split(',')[0].trim();
      if (!id) continue;
      const o = { facility: v[i][2], pref: v[i][3], city: v[i][4], job: v[i][5] };
      map[id + '|' + digits_(v[i][12]).replace(/^0/, '')] = o;
      if (!map[id]) map[id] = o;
    }
  } catch (e) { }
  return map;
}

function readEntries_(ng, saved) {
  const sh = SpreadsheetApp.openById(ENTRY_ID).getSheets()[0];
  const v = sh.getDataRange().getValues();
  const head = v[0].map(String);
  const col = function (re) { for (let i = 0; i < head.length; i++) if (re.test(head[i])) return i; return -1; };
  const c = {
    at: col(/タイムスタンプ/), id: col(/案件ID/), name: col(/名前/), tel: col(/電話/), tour: col(/見学/), start: col(/入職/),
    days: col(/週/), hours: col(/勤務時間/), dob: col(/生年月日/), contact: col(/連絡/), src: col(/流入/), comment: col(/コメント/),
  };
  const g = function (r, k) { return c[k] >= 0 ? r[c[k]] : ''; };
  const rows = [];
  const boIds = {};
  for (let i = 1; i < v.length; i++) {
    const r = v[i];
    const name = String(g(r, 'name') || '');
    const src = String(g(r, 'src') || '');
    if (!name || /テスト/.test(name) || /TEST|テスト/i.test(src)) continue;
    String(g(r, 'id') || '').toUpperCase().split(/[,\s]+/).forEach(function (id) { if (/^BO/.test(id)) boIds[id] = 1; });
    rows.push(r);
  }
  const app = appCaseMap_(Object.keys(boIds));
  const appNames = appCaseNames_(Object.keys(boIds));
  const sheetCases = readSheetCases_();
  return rows.map(function (r) {
    const name = String(g(r, 'name'));
    const telD = digits_(g(r, 'tel'));
    const ids = String(g(r, 'id') || '').split(/[,\s]+/).filter(String);
    const cases = ids.map(function (id) {
      const up = id.toUpperCase();
      const a = /^BO/.test(up) ? app[up] : (sheetCases[id + '|' + telD.replace(/^0/, '')] || sheetCases[id]);
      const nm = /^BO/.test(up) ? (appNames[up] || '') : '';
      const fac = [nm || a && a.facility || '', a && !a.facility ? a.type : ''].filter(String).join('／');
      return a ? { id: id, pref: a.pref || '', city: a.city || '', job: a.job || '', facility: fac } : { id: id, pref: '', city: '', job: '', facility: nm };
    });
    const area = cases.map(function (x) { return String(x.pref) + String(x.city); }).filter(String).join('／');
    const age = ageFrom_(g(r, 'dob'));
    const days = String(g(r, 'days') || '');
    const reasons = [];
    const ngHit = ng[norm_(name)];
    if (ngHit) reasons.push(ngKind_(ngHit.kind));
    if (age !== '' && age >= AGE_LIMIT) reasons.push('年齢NG');
    if (/週\s*[12]\s*日|^[12]$/.test(days.normalize('NFKC'))) reasons.push('週2以下');
    const key = 'E|' + fmtDate_(g(r, 'at')) + '|' + telD;
    const sv = saved[key] || {};
    const autoStatus = reasons.length ? '対象外' : '未接触';
    return {
      key: key,
      src: '案件サイト',
      via: (function (v) { const i = parseSrc_(v); return i ? i.area + '・層' + i.seg.split(' ')[0] + '・' + i.ab + '案' : v; })(String(g(r, 'src') || '')),
      srcCode: String(g(r, 'src') || ''),
      from: (function (v) {
        const i = parseSrc_(v);
        if (i) return '掘り起こしSMS（' + i.area + '／層' + i.seg + '／' + i.ab + '案）→ 案件サイトから申し込み';
        if (/^sms$/i.test(v)) return 'SMS・メール配信のリンク → 案件サイトから申し込み';
        if (/mail/i.test(v)) return 'メール配信のリンク → 案件サイトから申し込み';
        if (/line/i.test(v)) return 'LINE → 案件サイトから申し込み';
        return (v ? v + ' → ' : '流入元の記録なし → ') + '案件サイトから申し込み';
      })(String(g(r, 'src') || '')),
      at: fmtDate_(g(r, 'at')),
      name: name,
      tel: telFmt_(telD),
      job: cases.map(function (x) { return x.job; }).filter(String)[0] || '',
      area: area,
      branch: branch_(area),
      days: days,
      age: age,
      wish: [g(r, 'contact'), g(r, 'tour') ? '見学 ' + g(r, 'tour') : ''].map(function (v) { return v instanceof Date ? fmtDate_(v) : String(v || ''); }).filter(String).join('／'),
      status: sv.status || autoStatus,
      staff: sv.staff || '',
      memo: sv.memo || '',
      reasons: reasons,
      ngWhy: ngHit ? ngHit.why : '',
      cases: cases,
      detail: [
        ['見学希望日', g(r, 'tour')], ['入職希望日', g(r, 'start')], ['希望の勤務時間', g(r, 'hours')],
        ['連絡希望時間帯', g(r, 'contact')], ['生年月日', fmtDate_(g(r, 'dob')).slice(0, 10)], ['コメント', g(r, 'comment')],
      ].filter(function (p) { return p[1]; }).map(function (p) { return [p[0], String(p[1])]; }),
    };
  });
}

/* ---------- 応募者SMS・Gmail配信アプリ（kansai-sms-app）のフォーム回答 ---------- */
const SMS_DELIVERY_BOOK_ID = '1KXEPCEkR_Zfgmc8tUQQk1DBa3b3-Ca5w_yUEeksBFGI';
const SMS_APPLICANT_BOOK_ID = '1fh2Ch8IlMX1hHIe6uSJUDKaOSCp7eUdt_VcwvsN62_Q';
const SENDER_NAME = { 't-sugimoto': '杉本', 'h-suganuma': '菅沼', 'k-ishihara': '石原', 'a-yokoyama': '横山', 'y-tsuruta': '鶴田', 'r-bamba': '馬場' };

function table_(bookId, sheetName) {
  const sh = SpreadsheetApp.openById(bookId).getSheetByName(sheetName);
  const v = sh.getDataRange().getValues();
  const head = v[0].map(String), ix = {};
  head.forEach(function (h, i) { ix[h] = i; });
  return { rows: v.slice(1), ix: ix };
}

/* 回答した人の情報だけを求職者一覧から引く（一度引いた人は6時間控える） */
function smsApplicants_(ids) {
  const cache = CacheService.getScriptCache();
  const found = {}, need = {};
  let miss = 0;
  const got = ids.length ? cache.getAll(ids.map(function (id) { return 'ap_' + id; })) : {};
  ids.forEach(function (id) { const c = got['ap_' + id]; if (c) found[id] = JSON.parse(c); else { need[id] = 1; miss++; } });
  if (!miss) return found;
  const t = table_(SMS_APPLICANT_BOOK_ID, 'applicants'), x = t.ix, put = {};
  t.rows.forEach(function (r) {
    const id = String(r[x.applicant_id] || '');
    if (!need[id]) return;
    const o = {
      name: String(r[x.name] || r[x.name_raw] || ''), phone: String(r[x.phone] || ''),
      pref: String(r[x.prefecture] || ''), city: String(r[x.municipality] || ''),
      job: String(r[x.job_type] || ''), dob: fmtDate_(r[x.birth_date]).slice(0, 10),
      from: String(r[x.source_company] || ''), test: r[x.is_test] === true || String(r[x.is_test]).toLowerCase() === 'true',
    };
    found[id] = o; put['ap_' + id] = JSON.stringify(o);
  });
  try { cache.putAll(put, 21600); } catch (e) { }
  return found;
}

const SMS_CASE_BOOK_ID = '1BPjoWqV1tQ8n_kPwcAp1bk4Ft198lXkjUUSGA58BOU0';
/* 回答で選ばれた案件だけを案件一覧から引く（一度引いた案件は6時間控える） */
function smsCases_(ids) {
  const cache = CacheService.getScriptCache();
  const found = {}, need = {};
  let miss = 0;
  const got = ids.length ? cache.getAll(ids.map(function (id) { return 'cs_' + id; })) : {};
  ids.forEach(function (id) { const c = got['cs_' + id]; if (c) found[id] = JSON.parse(c); else { need[id] = 1; miss++; } });
  if (!miss) return found;
  try {
    const t = table_(SMS_CASE_BOOK_ID, 'cases'), x = t.ix, put = {};
    t.rows.forEach(function (r) {
      const id = String(r[x.case_id] || '');
      if (!need[id]) return;
      const jt = String(r[x.job_type] || '');
      const o = {
        id: id, pref: String(r[x.prefecture] || ''), city: String(r[x.municipality] || ''),
        job: jt === 'kango' ? '看護' : jt === 'kaigo' ? '介護' : jt,
        facility: [String(r[x.facility_name] || ''), String(r[x.service_type] || ''), String(r[x.salary_text] || '').slice(0, 40)].filter(String).join('／'),
      };
      found[id] = o; put['cs_' + id] = JSON.stringify(o);
    });
    try { cache.putAll(put, 21600); } catch (e) { }
  } catch (e) { }
  return found;
}

function readSmsForm_(ng, saved) {
  let t;
  try { t = table_(SMS_DELIVERY_BOOK_ID, 'responses'); } catch (e) { return []; }
  const x = t.ix;
  const rows = t.rows.filter(function (r) { return r[x.response_id] && r[x.applicant_id]; });
  const ids = {};
  rows.forEach(function (r) { ids[String(r[x.applicant_id])] = 1; });
  const ap = smsApplicants_(Object.keys(ids));
  const cids = {};
  rows.forEach(function (r) { String(r[x.selected_case_ids] || '').split(/[,\s]+/).forEach(function (c) { if (c) cids[c] = 1; }); });
  const cs = smsCases_(Object.keys(cids));
  const out = [];
  rows.forEach(function (r) {
    const a = ap[String(r[x.applicant_id])];
    if (!a || a.test || /テスト/.test(a.name)) return;
    const name = a.name.replace(/^\*?[A-Z]_/, '').replace(/^\*/, '').replace(/\/住所仮入力$/, '');
    const at = fmtDate_(r[x.created_at] instanceof Date ? r[x.created_at] : new Date(String(r[x.created_at])));
    const area = a.pref + a.city;
    const age = ageFrom_(a.dob);
    const reasons = [];
    const ngHit = ng[norm_(name)];
    if (ngHit) reasons.push(ngKind_(ngHit.kind));
    if (age !== '' && age >= AGE_LIMIT) reasons.push('年齢NG');
    const key = 'M|' + String(r[x.response_id]);
    const sv = saved[key] || {};
    const their = String(r[x.status] || (String(r[x.handled]).toLowerCase() === 'true' ? 'handled' : 'unhandled'));
    const sender = String(r[x.sender_email] || '').split('@')[0];
    const ch = String(r[x.source_channel] || '');
    out.push({
      key: key, src: 'SMSフォーム',
      via: ch === 'mail' ? 'メール' : ch === 'sms' ? 'SMS' : '',
      from: '応募者SMS・Gmail配信アプリの' + (ch === 'mail' ? 'メール' : 'SMS') + ' → 案件フォームに回答' + (SENDER_NAME[sender] ? '（送信：' + SENDER_NAME[sender] + '）' : ''),
      at: at, name: name, tel: telFmt_(a.phone),
      job: a.job === 'kango' ? '看護' : a.job === 'kaigo' ? '介護' : a.job,
      area: area, branch: branch_(area), days: '', age: age,
      wish: [String(r[x.phone_consult_datetime] || ''), r[x.desired_tour_date] ? '見学 ' + String(r[x.desired_tour_date]) : ''].filter(String).join('／'),
      status: sv.status || (reasons.length ? '対象外' : '未接触'),
      staff: sv.staff != null && sv.staff !== '' ? sv.staff : (SENDER_NAME[sender] || ''),
      memo: sv.memo || '',
      reasons: reasons, ngWhy: ngHit ? ngHit.why : '',
      cases: String(r[x.selected_case_ids] || '').split(/[,\s]+/).filter(String).map(function (c) { return cs[c] || { id: c, pref: '', city: '', job: '', facility: '' }; }),
      detail: [
        ['電話の希望', r[x.phone_consult_datetime]], ['見学希望日', r[x.desired_tour_date]], ['入職希望日', r[x.desired_start_date]],
        ['経験', r[x.experience_band] || r[x.experience_years]], ['希望時給', r[x.desired_rate_band]],
        ['資格', r[x.qualifications]], ['自由記入', r[x.free_text]],
        ['SMSアプリでの状態', their === 'handled' ? '対応済み' : their === 'in_progress' ? '対応中' : '未対応'],
      ].filter(function (p) { return p[1] !== '' && p[1] != null; }).map(function (p) { return [p[0], p[1] instanceof Date ? fmtDate_(p[1]) : String(p[1])]; }),
    });
  });
  return out;
}

function readSaved_() {
  const v = store_().getDataRange().getValues();
  const m = {};
  for (let i = 1; i < v.length; i++) if (v[i][0]) {
    const a = v[i][6];
    m[v[i][0]] = { status: v[i][1], staff: v[i][2], memo: v[i][3], apo: a instanceof Date ? Utilities.formatDate(a, 'Asia/Tokyo', "yyyy-MM-dd'T'HH:mm") : String(a || ''), row: i + 1 };
  }
  return m;
}

/* ---------- 画面から呼ぶ ---------- */
/* 同じ電話番号の人を1枚にまとめる。表示は一番新しい反響、ステータスは一番進んでいるものを採用 */
const REACH_ = { '未接触': 0, '過去譲渡済み': 0, '対象外': 0, '接触済': 1, 'アテンドNG': 1, '他社決定': 1, 'アテンド': 2, 'FIX NG': 2, '実施キャンセル': 3, 'FIX': 3, '実施': 4, '内定NG': 4, '内定辞退': 5, '入職キャンセル': 5, '内定': 5, '入職': 6 };
function mergePeople_(list) {
  list.forEach(function (x) { if (x.status === 'FIXキャンセル') x.status = 'FIX NG'; }); // 旧名を読み替える
  list.sort(function (a, b) { return a.at < b.at ? 1 : -1; });
  const groups = {}, order = [];
  list.forEach(function (x, i) {
    const d = phone11_(x.tel);
    const k = d.length >= 10 ? d : 'solo' + i;
    if (!groups[k]) { groups[k] = []; order.push(k); }
    groups[k].push(x);
  });
  return order.map(function (k) {
    const g = groups[k], p = g[0];
    p.keys = g.map(function (x) { return x.key; });
    p.srcs = g.map(function (x) { return x.src; }).filter(function (v, i, a) { return a.indexOf(v) === i; });
    p.hist = g.map(function (x) { return { at: x.at, src: x.src, from: x.from || x.src, cases: x.cases || [], area: x.area || '' }; });
    if (g.length > 1) {
      let best = null;
      g.forEach(function (x) { if ((REACH_[x.status] || 0) > 0 && (!best || REACH_[x.status] > REACH_[best.status])) best = x; });
      if (!best) best = g.filter(function (x) { return x.status === '対象外'; })[0] || g.filter(function (x) { return x.status === '過去譲渡済み'; })[0] || p;
      p.status = best.status;
      p.staff = best.staff || g.map(function (x) { return x.staff; }).filter(String)[0] || '';
      p.memo = g.map(function (x) { return x.memo; }).filter(function (v, i, a) { return v && a.indexOf(v) === i; }).join(' / ');
      const rs = []; g.forEach(function (x) { x.reasons.forEach(function (r) { if (rs.indexOf(r) < 0) rs.push(r); }); });
      p.reasons = rs;
      p.ngWhy = g.map(function (x) { return x.ngWhy; }).filter(String)[0] || '';
      p.duo = g.some(function (x) { return x.duo; });
      p.sentAt = g.map(function (x) { return x.sentAt; }).filter(String)[0] || '';
      p.sentCase = g.map(function (x) { return x.sentCase; }).filter(String)[0] || '';
      p.apo = g.map(function (x) { return x.apo; }).filter(String)[0] || '';
      if (!p.wish) p.wish = g.map(function (x) { return x.wish; }).filter(String)[0] || '';
      if (!p.age) p.age = g.map(function (x) { return x.age; }).filter(function (v) { return v !== '' && v != null; })[0] || '';
      if (!p.job) p.job = g.map(function (x) { return x.job; }).filter(String)[0] || '';
      if (!p.area) { p.area = g.map(function (x) { return x.area; }).filter(String)[0] || ''; p.branch = branch_(p.area); }
      if (p.branch === '不明') p.branch = g.map(function (x) { return x.branch; }).filter(function (b) { return b !== '不明'; })[0] || '不明';
    }
    return p;
  });
}

function getBoard() { requireStaff_(); return JSON.stringify(board_()); }

function board_() {
  const ng = readNg_();
  const saved = readSaved_();
  const s = readSurvey_(ng);
  const e = readEntries_(ng, saved).concat(readSmsForm_(ng, saved));
  const staff = {};
  STAFF_BASE.concat(s.staff).forEach(function (x) { if (x) staff[x] = 1; });
  s.rows.concat(e).forEach(function (x) { if (x.staff) staff[x.staff] = 1; });
  const sentMap = {};
  try {
    const sv = sentTab_().getDataRange().getValues();
    for (let i = 1; i < sv.length; i++) sentMap[phone11_(sv[i][1])] = { d: String(sv[i][0] || ''), note: String(sv[i][6] || '') };
  } catch (err) { }
  s.rows.concat(e).forEach(function (x) {
    const d = phone11_(x.tel);
    x.duo = !!(sentMap[d] || (x.srcCode && parseSrc_(x.srcCode)));
    x.sentAt = sentMap[d] ? fmtDate_(sentMap[d].d).slice(0, 10) : '';
    x.sentCase = sentMap[d] ? sentMap[d].note : '';
  });
  const hidden = hiddenKeys_();
  s.rows.concat(e).forEach(function (x) { x.apo = (saved[x.key] || {}).apo || ''; });
  const items = mergePeople_(s.rows.concat(e).filter(function (x) { return !hidden[x.key]; }));
  return {
    items: items,
    staff: Object.keys(staff),
    main: MAIN_STATUSES,
    out: OUT_STATUSES,
    me: Session.getActiveUser().getEmail(),
    loadedAt: Utilities.formatDate(new Date(), 'Asia/Tokyo', 'MM/dd HH:mm'),
  };
}

function keysOf_(key) {
  if (Array.isArray(key)) return key;
  const t = String(key || '');
  if (t.charAt(0) === '[') { try { return JSON.parse(t); } catch (e) { } }
  return [t];
}
function saveItem(key, patch) {
  requireStaff_();
  const ks = keysOf_(key);
  let last = null;
  ks.forEach(function (k) { last = saveOne_(k, patch); });
  cachePatch_(ks, patch, false);
  return last || { ok: true };
}
function saveOne_(key, patch) {
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const who = Session.getActiveUser().getEmail();
    const survey = key.indexOf('S|') === 0;
    if (survey && (patch.status != null || patch.staff != null || patch.memo != null)) saveSurvey_(key, patch);
    if (survey && patch.apo == null) return { ok: true };
    const sh = store_();
    if (String(sh.getRange(1, 7).getValue()) !== 'アポ日時') sh.getRange(1, 7).setValue('アポ日時');
    const saved = readSaved_();
    const cur = saved[key];
    const now = Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy/MM/dd HH:mm');
    const keep = function (k) { return patch[k] != null && !(survey && k !== 'apo') ? patch[k] : (cur ? cur[k] : ''); };
    const rowVals = [key, keep('status'), keep('staff'), keep('memo'), now, who, keep('apo')];
    const row = cur ? cur.row : sh.getLastRow() + 1;
    sh.getRange(row, 7).setNumberFormat('@');
    sh.getRange(row, 1, 1, 7).setValues([rowVals]);
    return { ok: true };
  } finally { lock.releaseLock(); }
}

function saveSurvey_(key, patch) {
  const sh = SpreadsheetApp.openById(SURVEY_ID).getSheetByName(SURVEY_TAB);
  const v = sh.getDataRange().getValues();
  for (let i = 1; i < v.length; i++) {
    if ('S|' + fmtDate_(v[i][0]) + '|' + digits_(v[i][8]) === key) {
      if (patch.status != null) sh.getRange(i + 1, 6).setValue(patch.status);
      if (patch.staff != null) sh.getRange(i + 1, 7).setValue(patch.staff);
      if (patch.memo != null) sh.getRange(i + 1, 8).setValue(patch.memo);
      return { ok: true };
    }
  }
  throw new Error('回答者一覧でこの人が見つかりませんでした。並び替え・削除されていないか確認してください。');
}

/* 一覧から削除（元のシートの行は消さず、このサイトで出さないようにするだけ。「非表示」タブの行を消せば戻る） */
function hideItem(key, name) {
  requireStaff_();
  const ks = keysOf_(key);
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const now = Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy/MM/dd HH:mm'), who = Session.getActiveUser().getEmail();
    const sh = hiddenTab_();
    sh.getRange(sh.getLastRow() + 1, 1, ks.length, 4).setValues(ks.map(function (k) { return [k, String(name || ''), now, who]; }));
    cachePatch_(ks, null, true);
    return { ok: true };
  } finally { lock.releaseLock(); }
}
function hiddenKeys_() {
  const v = hiddenTab_().getDataRange().getValues();
  const m = {};
  for (let i = 1; i < v.length; i++) if (v[i][0]) m[v[i][0]] = 1;
  return m;
}

/* ---------- 新しい反響の通知メール（5分おきに確認。3つの反響元を同じ形の1通にまとめる） ---------- */
const NOTIFY_TO = ['r-bamba@kikari.co.jp', 'h-suganuma@kikari.co.jp', 't-sugimoto@kikari.co.jp', 'y-tsuruta@kikari.co.jp', 'a-yokoyama@kikari.co.jp', 'k-ishihara@kikari.co.jp'];
function seenTab_() { return tab_('通知済み', ['キー', '記録日時']); }

/* 1回だけ実行：通知を始める。今ある反響は「通知済み」にして、これから入る分だけ知らせる */
function installNotify() {
  ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'checkNewHankyo'; }).forEach(function (t) { ScriptApp.deleteTrigger(t); });
  const d = freshData_();
  markSeen_(allKeys_(d.board.items));
  ScriptApp.newTrigger('checkNewHankyo').timeBased().everyMinutes(5).create();
  Logger.log('通知を開始しました。今ある ' + d.board.items.length + ' 人分は通知済みにしました。宛先: ' + NOTIFY_TO.join(', '));
}
function stopNotify() {
  ScriptApp.getProjectTriggers().filter(function (t) { return t.getHandlerFunction() === 'checkNewHankyo'; }).forEach(function (t) { ScriptApp.deleteTrigger(t); });
  Logger.log('通知を止めました');
}
function allKeys_(items) { const ks = []; items.forEach(function (x) { (x.keys || [x.key]).forEach(function (k) { ks.push(k); }); }); return ks; }
function seenKeys_() {
  const v = seenTab_().getDataRange().getValues(), m = {};
  for (let i = 1; i < v.length; i++) if (v[i][0]) m[v[i][0]] = 1;
  return m;
}
function markSeen_(keys) {
  const seen = seenKeys_(), now = Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy/MM/dd HH:mm');
  const rows = keys.filter(function (k, i, a) { return !seen[k] && a.indexOf(k) === i; }).map(function (k) { return [k, now]; });
  if (rows.length) { const sh = seenTab_(); sh.getRange(sh.getLastRow() + 1, 1, rows.length, 2).setValues(rows); }
}

function checkNewHankyo() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(1000)) return;
  try {
    const d = freshData_(); // 画面用の控えもここで最新になる
    const seen = seenKeys_();
    const fresh = [], newKeys = [];
    d.board.items.forEach(function (x) {
      const nk = (x.keys || [x.key]).filter(function (k) { return !seen[k]; });
      if (!nk.length) return;
      nk.forEach(function (k) { newKeys.push(k); });
      if (x.status !== '対象外') fresh.push(x); // 対象外（年齢NG・週2以下・人物NGなど）は知らせない
    });
    if (!newKeys.length) return;
    if (fresh.length) sendNotify_(fresh, NOTIFY_TO, false);
    markSeen_(newKeys);
  } finally { lock.releaseLock(); }
}

function sendNotify_(list, to, isTest) {
  const esc = function (v) { return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  let url = '';
  try { url = ScriptApp.getService().getUrl() || ''; } catch (e) { }
  const color = { 'アンケート': '#2453a8', '案件サイト': '#b4521d', 'SMSフォーム': '#17734f' };
  const blocks = list.map(function (x) {
    const again = (x.keys || []).length > 1 ? '<span style="background:#fde9a8;color:#6b4e00;border-radius:6px;padding:2px 7px;font-size:12px;font-weight:700;margin-left:6px">反響' + x.keys.length + '回目</span>' : '';
    const cases = (x.cases || []).map(function (c) { return '<div style="font-size:13px;color:#333;margin-top:3px">・' + esc([String(c.pref) + String(c.city), c.job, c.facility].filter(String).join('｜') || c.id) + '</div>'; }).join('');
    const det = (x.detail || []).filter(function (p) { return !/SMSアプリでの状態|生年月日/.test(p[0]); }).slice(0, 8).map(function (p) { return '<tr><td style="color:#6b7486;padding:3px 10px 3px 0;white-space:nowrap;vertical-align:top">' + esc(p[0]) + '</td><td style="padding:3px 0">' + esc(p[1]) + '</td></tr>'; }).join('');
    return '<div style="border:1px solid #e3e7ee;border-radius:12px;padding:14px 16px;margin:0 0 12px">'
      + '<div><span style="background:' + (color[x.src] || '#555') + ';color:#fff;border-radius:6px;padding:2px 8px;font-size:12px;font-weight:700">' + esc(x.src) + '</span>'
      + '<span style="background:#eef1f6;color:#3a4560;border-radius:6px;padding:2px 8px;font-size:12px;font-weight:700;margin-left:6px">' + esc(x.branch) + '支店</span>' + again + '</div>'
      + '<div style="font-size:18px;font-weight:800;margin:8px 0 2px">' + esc(x.name) + ' 様</div>'
      + '<div style="font-size:13px;color:#6b7486">' + esc([x.age ? x.age + '歳' : '', x.job, x.days, x.area].filter(String).join('・')) + '</div>'
      + '<div style="margin:8px 0"><a href="tel:' + esc(String(x.tel).replace(/-/g, '')) + '" style="font-size:17px;font-weight:800;color:#1f9d6b;text-decoration:none">' + esc(x.tel) + '</a></div>'
      + '<div style="font-size:12px;color:#b4521d">' + esc(x.from || '') + '</div>' + cases
      + (det ? '<table style="font-size:13px;border-collapse:collapse;margin-top:8px">' + det + '</table>' : '')
      + '</div>';
  }).join('');
  const html = '<div style="font-family:-apple-system,Hiragino Sans,Noto Sans JP,sans-serif;max-width:560px;color:#1d2433">'
    + '<div style="background:#1f3a68;color:#fff;border-radius:12px;padding:12px 16px;font-weight:700;margin-bottom:12px">反響管理｜新しい反響 ' + list.length + ' 件</div>'
    + blocks
    + (url ? '<a href="' + url + '" style="display:block;text-align:center;background:#e2733a;color:#fff;text-decoration:none;font-weight:700;border-radius:10px;padding:12px">反響管理を開く</a>' : '')
    + '<div style="font-size:11px;color:#8a93a3;margin-top:10px">5分おきに新しい反響を確認して送っています。対象外（年齢NG・週2以下・人物NG）は通知しません。</div></div>';
  const names = list.slice(0, 3).map(function (x) { return x.name + '様（' + x.branch + '・' + x.src + '）'; }).join('、') + (list.length > 3 ? ' ほか' + (list.length - 3) + '件' : '');
  MailApp.sendEmail({ to: to.join(','), subject: (isTest ? '【テスト】' : '') + '【反響】新着' + list.length + '件：' + names, htmlBody: html, name: '反響管理' });
}

/* 見本を自分にだけ送る（最新の有効な反響2件を使う） */
function testNotify() {
  const d = bootData_(false);
  const list = d.board.items.filter(function (x) { return x.status !== '対象外'; }).slice(0, 2);
  sendNotify_(list, [Session.getActiveUser().getEmail()], true);
  Logger.log('見本を送りました: ' + Session.getActiveUser().getEmail());
}

/* テストで入れた行を消す（電話番号 09000000000 / 09000000001 のテスト用データだけ） */
function cleanupTest() {
  const T = { '09000000000': 1, '09000000001': 1 };
  const log = [];
  const sweep = function (sh, telCol, extra) {
    const v = sh.getDataRange().getValues();
    let n = 0;
    for (let i = v.length - 1; i >= 1; i--) {
      if (T[phone11_(v[i][telCol])] && (!extra || extra(v[i]))) { sh.deleteRow(i + 1); n++; }
    }
    log.push(sh.getName() + ': ' + n + '行');
  };
  sweep(sentTab_(), 1);
  sweep(stopTab_(), 1);
  store_().getParent().getSheets().forEach(function (sh) {
    if (sh.getName().indexOf('フォームの回答') !== 0) return;
    const h = sh.getRange(1, 1, 1, Math.max(1, sh.getLastColumn())).getValues()[0];
    let c = -1; h.forEach(function (x, i) { if (/電話/.test(String(x))) c = i; });
    if (c >= 0) sweep(sh, c);
  });
  const hv = hiddenTab_().getDataRange().getValues();
  for (let i = hv.length - 1; i >= 1; i--) if (String(hv[i][0]).indexOf('TEST|') === 0) hiddenTab_().deleteRow(i + 1);
  const es = SpreadsheetApp.openById(ENTRY_ID).getSheets()[0];
  const eh = es.getRange(1, 1, 1, es.getLastColumn()).getValues()[0].map(String);
  const tc = eh.findIndex(function (x) { return /電話/.test(x); }), sc = eh.findIndex(function (x) { return /流入/.test(x); });
  if (tc >= 0 && sc >= 0) sweep(es, tc, function (r) { return !!parseSrc_(r[sc]); });
  Logger.log(log.join(' / '));
}

/* 動作確認用：件数と支店の振り分けをログに出す */
function checkBoard() {
  const b = board_();
  const cnt = {};
  b.items.forEach(function (x) { const k = x.src + '/' + x.branch + '/' + x.status; cnt[k] = (cnt[k] || 0) + 1; });
  Logger.log(JSON.stringify({ total: b.items.length, cnt: cnt }, null, 1));
  ['大阪市阿倍野区', '大阪府吹田市', '兵庫県・中央区', '大阪府, 兵庫県・池田市　川西市', '京都府京都市伏見区', '奈良県生駒市', '堺市北区']
    .forEach(function (t) { Logger.log(t + ' → ' + branch_(t)); });
}

/* ---------- 画面（自動生成） ---------- */
const PAGE_HTML = "<!DOCTYPE html>\n<html lang=\"ja\">\n<head>\n<meta charset=\"utf-8\">\n<base target=\"_top\">\n<style>\n:root{--bg:#f3f5f8;--card:#fff;--ink:#1d2433;--sub:#6b7486;--line:#e3e7ee;--navy:#1f3a68;--accent:#e2733a;\n--red:#d93a3a;--redbg:#fdeceb;--pur:#7b4bc4;--purbg:#f1eafb;--gray:#8a93a3;--graybg:#eef0f3;--green:#1f9d6b;--blue:#2d6cdf}\n*{box-sizing:border-box}\nhtml,body{margin:0;height:100%}\nbody{font-family:-apple-system,BlinkMacSystemFont,\"Hiragino Sans\",\"Noto Sans JP\",\"Yu Gothic UI\",sans-serif;background:var(--bg);color:var(--ink);font-size:14px;-webkit-font-smoothing:antialiased}\nheader{position:sticky;top:0;z-index:20;background:var(--navy);color:#fff;padding:10px 14px calc(10px);display:flex;align-items:center;gap:10px}\nheader h1{font-size:16px;margin:0;font-weight:700;letter-spacing:.02em;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}\nheader .sub{font-size:11px;opacity:.75;font-weight:400;margin-left:6px}\n.btn{border:0;border-radius:10px;padding:8px 12px;font:inherit;font-weight:700;cursor:pointer}\n.btn.ghost{background:rgba(255,255,255,.14);color:#fff}\n.btn.pri{background:var(--accent);color:#fff}\n.btn.line{background:#fff;color:var(--navy);border:1px solid var(--line)}\n.bar{position:sticky;top:48px;z-index:15;background:var(--bg);padding:10px 14px 6px;border-bottom:1px solid var(--line)}\n.row{display:flex;gap:6px;align-items:center;flex-wrap:wrap}\n.row+.row{margin-top:8px}\n.chip{border:1px solid var(--line);background:#fff;color:var(--ink);border-radius:999px;padding:5px 11px;font-size:13px;cursor:pointer;user-select:none;white-space:nowrap}\n.chip.on{background:var(--navy);border-color:var(--navy);color:#fff}\n.chip .n{font-size:11px;opacity:.7;margin-left:3px}\n.lbl{font-size:11px;color:var(--sub);margin-right:2px;white-space:nowrap;flex-shrink:0}\ninput[type=search],select{font:inherit;border:1px solid var(--line);border-radius:10px;padding:7px 10px;background:#fff;color:var(--ink)}\ninput[type=search]{flex:1;min-width:140px}\n.stats{display:flex;gap:8px;padding:10px 14px 2px;overflow-x:auto}\n.stat{background:#fff;border:1px solid var(--line);border-radius:12px;padding:8px 12px;min-width:92px}\n.stat b{display:block;font-size:20px;line-height:1.2}\n.stat span{font-size:11px;color:var(--sub)}\n.stat.warn b{color:var(--accent)}\n.board{display:flex;gap:12px;padding:12px 14px 40px;overflow-x:auto;align-items:flex-start;scroll-snap-type:x proximity}\n.col{flex:0 0 270px;background:#e9edf3;border-radius:14px;padding:8px;scroll-snap-align:start;max-height:calc(100vh - 200px);display:flex;flex-direction:column}\n.col.out{background:#e7e7ea}\n.col h2{font-size:13px;margin:4px 6px 8px;display:flex;align-items:center;gap:6px}\n.col h2 .cnt{background:#fff;border-radius:999px;padding:1px 8px;font-size:12px;color:var(--sub)}\n.col .list{overflow-y:auto;flex:1;min-height:60px;padding:2px}\n.col.drop{outline:2px dashed var(--blue);outline-offset:-4px}\n.card{background:var(--card);border-radius:12px;padding:10px 11px;margin-bottom:8px;box-shadow:0 1px 2px rgba(20,30,50,.08);cursor:pointer;border-left:4px solid transparent;position:relative}\n.card:hover{box-shadow:0 3px 10px rgba(20,30,50,.12)}\n.card.k-red{border-left-color:var(--red);background:var(--redbg)}\n.card.k-pur{border-left-color:var(--pur);background:var(--purbg)}\n.card.k-gray{border-left-color:var(--gray);background:var(--graybg)}\n.card .top{display:flex;gap:4px;flex-wrap:wrap;margin-bottom:5px}\n.tag{font-size:11px;border-radius:6px;padding:2px 7px;font-weight:700;white-space:nowrap}\n.t-sv{background:#e6f0ff;color:#2453a8}\n.t-site{background:#fff0e6;color:#b4521d}\n.t-sms{background:#e7f6ee;color:#17734f}\n.t-br{background:#eef1f6;color:#3a4560}\n.t-new{background:var(--green);color:#fff}\n.t-duo{background:#1f3a68;color:#fff}\n.t-multi{background:#fde9a8;color:#6b4e00}\n.hist{border-left:3px solid var(--line);padding:2px 0 8px 10px;margin:0 0 8px 2px;font-size:13px}\n.hist .when{font-size:11px;color:var(--sub)}\n.r-red{background:var(--red);color:#fff}\n.r-pur{background:var(--pur);color:#fff}\n.r-gray{background:#5f6775;color:#fff}\n.card .nm{font-size:15px;font-weight:700;display:flex;justify-content:space-between;gap:6px}\n.card .nm small{font-weight:400;color:var(--sub);font-size:12px;white-space:nowrap}\n.card .meta{font-size:12px;color:var(--sub);margin-top:3px;line-height:1.5}\n.card .reasons{display:flex;gap:4px;flex-wrap:wrap;margin-top:6px}\n.card .foot{display:flex;justify-content:space-between;align-items:center;margin-top:6px;font-size:11px;color:var(--sub)}\n.card .who{background:#fff;border:1px solid var(--line);border-radius:999px;padding:1px 8px;color:var(--ink)}\n.apo{display:inline-block;font-size:12px;font-weight:700;border-radius:7px;padding:3px 8px;margin:4px 0 2px}\n.w-hot{background:var(--green);color:#fff}.w-warm{background:#fde9a8;color:#6b4e00}.w-cold{background:var(--red);color:#fff}\n.near{border:1px solid var(--line);border-radius:10px;padding:8px 10px;margin-bottom:6px;font-size:13px;line-height:1.5}.near small{color:var(--sub)}\n.ap-today{background:var(--accent);color:#fff}.ap-late{background:var(--red);color:#fff}.ap-tmr{background:#fde9a8;color:#6b4e00}\n.ap-later{background:#e6f0ff;color:#2453a8}.wi-later{background:#f1f3f6;color:#4b5262}.wi-late{background:#f1f3f6;color:#8a93a3}\n.apo-row{display:flex;gap:6px;flex-wrap:wrap;align-items:center}.apo-row input{font:inherit;border:1px solid var(--line);border-radius:10px;padding:8px 10px;flex:1;min-width:190px}\n.apo-row button{border:1px solid var(--line);background:#fff;border-radius:8px;padding:7px 10px;font:inherit;font-size:12px;cursor:pointer}\n.stat.click{cursor:pointer}.stat.on{outline:2px solid var(--accent)}\n.cname{font-size:13px;font-weight:700;color:#1d2433;margin:4px 0 2px;line-height:1.4}.cname span{font-weight:400;color:var(--sub);margin-left:6px;font-size:12px}\n.go{display:flex;gap:6px;margin-top:8px}\n.go button{flex:1;border:0;border-radius:8px;padding:8px 6px;font:inherit;font-size:13px;font-weight:700;cursor:pointer}\n.go .g-ok{background:var(--navy);color:#fff}\n.go .g-ng{background:#fff;color:var(--red);border:1px solid #f0c4c4;flex:0 0 42%}\n.empty{font-size:12px;color:var(--sub);text-align:center;padding:14px 0}\n.shade{position:fixed;inset:0;background:rgba(15,22,35,.42);z-index:40;display:none}\n.drawer{position:fixed;z-index:50;background:#fff;display:none;flex-direction:column;box-shadow:0 10px 40px rgba(0,0,0,.25)}\n@media (min-width:760px){.drawer{top:0;right:0;bottom:0;width:440px}}\n@media (max-width:759px){.drawer{left:0;right:0;bottom:0;max-height:92vh;border-radius:18px 18px 0 0}.col{flex-basis:84vw}}\n@media (max-width:759px){\n header{padding:8px 10px;gap:6px}\n header h1{font-size:15px}header .sub{display:none}#loaded{display:none}\n .seg button{white-space:nowrap;padding:6px 8px}\n #reload,#digBtn{white-space:nowrap;padding:7px 10px}\n #digBtn{font-size:12px}\n .bar{position:static;padding:8px 10px 6px}\n .bar .row{flex-wrap:nowrap;overflow-x:auto;-webkit-overflow-scrolling:touch;scrollbar-width:none}\n .bar .row::-webkit-scrollbar,.stats::-webkit-scrollbar{display:none}\n .stats{padding:8px 10px 0;scrollbar-width:none}\n .stat{min-width:78px;padding:6px 10px}.stat b{font-size:18px}\n .board{padding:10px 10px 30px;gap:10px}\n .col{max-height:none}\n .col .list{overflow:visible}\n input[type=search]{min-width:150px}\n}\n.seg button,.btn,.chip{white-space:nowrap}\n.drawer.open,.shade.open{display:flex}\n.dh{padding:16px 18px 10px;border-bottom:1px solid var(--line)}\n.dh .nm{font-size:19px;font-weight:800}\n.dh .x{float:right;background:none;border:0;font-size:22px;cursor:pointer;color:var(--sub)}\n.db{padding:14px 18px;overflow-y:auto;flex:1}\n.db h3{font-size:12px;color:var(--sub);margin:16px 0 6px;font-weight:700}\n.alert{border-radius:10px;padding:10px 12px;font-size:13px;font-weight:700;margin-bottom:6px}\n.a-red{background:var(--redbg);color:var(--red)}\n.a-pur{background:var(--purbg);color:var(--pur)}\n.a-gray{background:var(--graybg);color:#4b5262}\n.tel{display:flex;align-items:center;justify-content:center;gap:8px;background:var(--green);color:#fff;text-decoration:none;border-radius:12px;padding:12px;font-size:17px;font-weight:800;margin-top:6px}\ntable.kv{width:100%;border-collapse:collapse;font-size:13px}\ntable.kv td{padding:6px 0;border-bottom:1px solid var(--line);vertical-align:top}\ntable.kv td:first-child{color:var(--sub);width:38%;padding-right:8px}\n.sts{display:flex;flex-wrap:wrap;gap:6px}\n.sts .chip.on{background:var(--accent);border-color:var(--accent)}\n.sts .chip.o{border-style:dashed}\ntextarea{width:100%;min-height:90px;font:inherit;border:1px solid var(--line);border-radius:10px;padding:8px 10px;resize:vertical}\n.df{padding:12px 18px calc(12px + env(safe-area-inset-bottom));border-top:1px solid var(--line);display:flex;gap:8px}\n.df .btn{flex:1;padding:12px}\n.seg{display:flex;background:rgba(255,255,255,.14);border-radius:10px;padding:2px}\n.seg button{border:0;background:none;color:#fff;font:inherit;font-size:12px;font-weight:700;padding:6px 10px;border-radius:8px;cursor:pointer}\n.seg button.on{background:#fff;color:var(--navy)}\n#sum{display:none;padding:14px}\n#sum h2{font-size:15px;margin:6px 0 4px}\n#sum .note{font-size:12px;color:var(--sub);margin-bottom:10px;line-height:1.6}\n.tbl{width:100%;border-collapse:separate;border-spacing:0;background:#fff;border-radius:12px;overflow:hidden;font-size:13px;border:1px solid var(--line)}\n.tbl th{background:#eef1f6;font-weight:700;text-align:right;padding:8px 10px;white-space:nowrap;font-size:12px}\n.tbl th:first-child,.tbl td:first-child,.tbl th:nth-child(2),.tbl td:nth-child(2){text-align:left}\n.tbl td{padding:8px 10px;border-top:1px solid var(--line);text-align:right;white-space:nowrap}\n.tbl td.win{color:var(--green);font-weight:800}\n.tbl tr.tot td{background:#f7f8fb;font-weight:700}\n.wrap{overflow-x:auto;margin-bottom:18px}\n.bar2{height:12px;border-radius:6px;background:var(--navy);opacity:.85}\n#sum .row{display:flex;gap:6px;flex-wrap:wrap;align-items:center}\n.toast{position:fixed;left:50%;bottom:24px;transform:translateX(-50%);background:#1d2433;color:#fff;padding:10px 16px;border-radius:999px;font-size:13px;z-index:60;opacity:0;transition:.2s;pointer-events:none}\n.toast.show{opacity:1}\n.loading{padding:60px 0;text-align:center;color:var(--sub)}\n.spin{width:28px;height:28px;border:3px solid #d5dbe6;border-top-color:var(--navy);border-radius:50%;margin:0 auto 10px;animation:s 1s linear infinite}\n@keyframes s{to{transform:rotate(360deg)}}\n.from{background:#fff7ef;border:1px solid #f3d9c4;border-radius:10px;padding:9px 12px;font-size:13px;margin-bottom:8px;line-height:1.6}\n.from b{display:block;font-size:11px;color:#b4521d}\n.del{margin-top:22px;text-align:center}\n.del button{background:none;border:0;color:var(--sub);font:inherit;font-size:12px;text-decoration:underline;cursor:pointer;padding:8px}\n.del button.sure{color:#fff;background:var(--red);text-decoration:none;border-radius:8px;font-weight:700;padding:9px 14px}\n.case{background:#f7f8fb;border:1px solid var(--line);border-radius:10px;padding:8px 10px;margin-bottom:6px;font-size:13px}\n.case b{font-size:12px;color:var(--sub);font-weight:400;margin-right:6px}\n</style>\n</head>\n<body>\n<header>\n  <h1>反響管理<span class=\"sub\">掘り起こし｜アンケート・案件サイト・SMSフォーム</span></h1>\n  <span id=\"loaded\" style=\"font-size:11px;opacity:.7\"></span>\n  <span class=\"seg\"><button class=\"on\" data-view=\"board\">カンバン</button><button data-view=\"sum\">ダッシュボード</button></span>\n  <a class=\"btn pri\" id=\"digBtn\" target=\"_blank\" style=\"text-decoration:none\">Duoで掘り起こし</a>\n  <a class=\"btn ghost\" id=\"reload\" target=\"_top\" style=\"text-decoration:none\">更新</a>\n</header>\n<div class=\"bar\">\n  <div class=\"row\" id=\"srcChips\"></div>\n  <div class=\"row\" id=\"brChips\"></div>\n  <div class=\"row\">\n    <input type=\"search\" id=\"q\" placeholder=\"名前・電話・エリアで検索\">\n    <select id=\"staffSel\"><option value=\"\">担当：全員</option></select>\n    <label class=\"chip\" id=\"outToggle\"><input type=\"checkbox\" id=\"showOut\" style=\"display:none\">対象外も表示</label>\n  </div>\n</div>\n<div class=\"stats\" id=\"stats\"></div>\n<div id=\"board\" class=\"board\"><div class=\"loading\" style=\"width:100%\"><div class=\"spin\"></div>読み込み中…</div></div>\n\n<div id=\"sum\"><div class=\"loading\"><div class=\"spin\"></div>集計中…</div></div>\n<div class=\"shade\" id=\"shade\"></div>\n<div class=\"drawer\" id=\"drawer\">\n  <div class=\"dh\"><button class=\"x\" id=\"dx\">×</button><div class=\"top\" id=\"dTags\" style=\"display:flex;gap:4px;flex-wrap:wrap;margin-bottom:6px\"></div><div class=\"nm\" id=\"dName\"></div><div id=\"dSub\" style=\"font-size:12px;color:var(--sub);margin-top:2px\"></div></div>\n  <div class=\"db\">\n    <div id=\"dAlerts\"></div>\n    <div class=\"from\"><b>反響元</b><span id=\"dFrom\"></span></div>\n    <a class=\"tel\" id=\"dTel\" href=\"#\">📞 <span></span></a>\n    <button class=\"btn line\" id=\"dDuo\" style=\"width:100%;margin-top:8px;padding:11px\">Duoでこの人を開く（電話番号で絞り込み）</button>\n    <div id=\"dDuoNote\" style=\"font-size:11px;color:var(--sub);margin-top:4px\"></div>\n    <h3>ステータス</h3>\n    <div class=\"sts\" id=\"dSts\"></div>\n    <h3>アポ日時（電話・面談・見学）</h3>\n    <div class=\"apo-row\"><input type=\"datetime-local\" id=\"dApo\"><button type=\"button\" data-q=\"0\">今日</button><button type=\"button\" data-q=\"1\">明日</button><button type=\"button\" id=\"dApoClr\">消す</button></div>\n    <div id=\"dWish\" style=\"font-size:12px;color:var(--sub);margin-top:4px\"></div>\n    <h3>担当者</h3>\n    <select id=\"dStaff\" style=\"width:100%\"></select>\n    <h3>メモ</h3>\n    <textarea id=\"dMemo\" placeholder=\"架電結果・次にやることなど\"></textarea>\n    <div id=\"dCases\"></div>\n    <div id=\"dNear\"></div>\n    <h3>回答内容（最新の反響）</h3>\n    <table class=\"kv\" id=\"dKv\"></table>\n    <div class=\"del\"><button id=\"dDel\">この人を一覧から削除（テストなど）</button></div>\n  </div>\n  <div class=\"df\"><button class=\"btn line\" id=\"dCancel\">閉じる</button><button class=\"btn pri\" id=\"dSave\">保存</button></div>\n</div>\n<form id=\"saveForm\" method=\"post\" target=\"saveFrame\" style=\"display:none\"><input name=\"key\"><input name=\"patch\"><input name=\"name\"></form><iframe name=\"saveFrame\" style=\"display:none\"></iframe>\n<div class=\"toast\" id=\"toast\"></div>\n\n<script>\nconst S={data:null,src:'',br:'',q:'',staff:'',showOut:false,cur:null,sel:null};\nconst $=id=>document.getElementById(id);\nconst esc=s=>String(s==null?'':s).replace(/[&<>\"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','\"':'&quot;',\"'\":'&#39;'}[c]));\nconst SRC_CLS={'アンケート':'t-sv','案件サイト':'t-site','SMSフォーム':'t-sms'};\nconst BR=['京都','大阪北','大阪南','兵庫','不明'];\nconst RC=r=>/人物/.test(r)?'red':/譲渡/.test(r)?'pur':'gray';\nconst RLABEL={'年齢NG':'対象外（年齢NG）','週2以下':'対象外（週2以下）','人物NG':'人物NG','譲渡':'譲渡関連'};\nfunction toast(t){const e=$('toast');e.textContent=t;e.classList.add('show');clearTimeout(e._t);e._t=setTimeout(()=>e.classList.remove('show'),1800)}\nfunction isNew(at){const d=new Date(at.split('/').join('-').replace(' ','T')+':00+09:00');return Date.now()-d<864e5}\nconst BOOT=\"__BOOT__\";\nlet pendingFresh=null;\nfunction applyFresh(d){BOOT.board=d.board;BOOT.summary=d.summary;S.data=d.board;$('loaded').textContent=d.board.loadedAt+' 時点';buildStatic();render();if(view==='sum')loadSum()}\nfunction load(){\n  if(BOOT&&BOOT.board){S.data=BOOT.board;$('loaded').textContent=S.data.loadedAt+' 時点';buildStatic();render();\n    if(BOOT.cached){$('loaded').textContent=S.data.loadedAt+' 時点（最新を確認中…）';\n      try{google.script.run.withSuccessHandler(r=>{let d;try{d=JSON.parse(r)}catch(e){return}if(S.cur)pendingFresh=d;else applyFresh(d)})\n        .withFailureHandler(()=>{$('loaded').textContent=S.data.loadedAt+' 時点（「更新」で最新に）'}).getFresh()}catch(e){}}}\n  else $('board').innerHTML='<div class=\"loading\" style=\"width:100%\">読み込めませんでした：'+esc(BOOT&&BOOT.error||'')+'<br>右上の「更新」を押してください。</div>';\n}\nfunction buildStatic(){\n  const d=S.data;\n  const cnt=(f)=>d.items.filter(f).length;\n  $('srcChips').innerHTML='<span class=\"lbl\">反響元</span>'+[['','すべて'],['アンケート','アンケート'],['案件サイト','案件サイト'],['SMSフォーム','SMSフォーム']]\n    .map(([v,l])=>`<span class=\"chip ${S.src===v?'on':''}\" data-src=\"${v}\">${l}<span class=\"n\">${cnt(x=>!v||(x.srcs||[x.src]).includes(v))}</span></span>`).join('');\n  $('brChips').innerHTML='<span class=\"lbl\">支店</span>'+[['','すべて']].concat(BR.map(b=>[b,b]))\n    .map(([v,l])=>`<span class=\"chip ${S.br===v?'on':''}\" data-br=\"${v}\">${l}<span class=\"n\">${cnt(x=>!v||x.branch===v)}</span></span>`).join('');\n  const sel=$('staffSel'),keep=sel.value;\n  sel.innerHTML='<option value=\"\">担当：全員</option><option value=\"(未割当)\">担当：未割当</option>'+d.staff.map(s=>`<option>${esc(s)}</option>`).join('');\n  sel.value=keep;\n  $('dStaff').innerHTML='<option value=\"\">（未割当）</option>'+d.staff.map(s=>`<option>${esc(s)}</option>`).join('');\n}\nfunction filtered(){\n  const q=S.q.trim().toLowerCase().replace(/[-\\s]/g,'');\n  return S.data.items.filter(x=>(!S.src||(x.srcs||[x.src]).includes(S.src))&&(!S.br||x.branch===S.br)\n    &&(!S.staff||(S.staff==='(未割当)'?!x.staff:x.staff===S.staff))\n    &&(!S.apoF||((apoInfo(x)||{}).cls===S.apoF))\n    &&(!q||(x.name+x.tel+x.area+x.memo).toLowerCase().replace(/[-\\s]/g,'').includes(q)));\n}\nconst NEXT={'未接触':['接触済',''],'接触済':['アテンド','アテンドNG'],'アテンド':['FIX','FIX NG'],'FIX':['実施','実施キャンセル'],'実施':['内定','内定NG'],'内定':['入職','内定辞退']};\nconst WD=['日','月','火','水','木','金','土'];\nconst dayStart=d=>{const t=new Date(d);t.setHours(0,0,0,0);return t};\nfunction apoDate(x){if(!x.apo)return null;const d=new Date(x.apo);return isNaN(d)?null:d}\nfunction wishDate(x){const w=String(x.wish||'');let m=w.match(/(\\d{4})-(\\d{1,2})-(\\d{1,2})/);let y,mo,da;\n  if(m){y=+m[1];mo=+m[2];da=+m[3]}else{m=w.match(/(\\d{1,2})\\/(\\d{1,2})/);if(!m)return null;mo=+m[1];da=+m[2];const n=new Date();y=n.getFullYear();if(mo<n.getMonth()+1-6)y++;if(mo>n.getMonth()+1+6)y--}\n  const d=new Date(y,mo-1,da);return isNaN(d)?null:d}\nfunction dayDiff(d){return Math.round((dayStart(d)-dayStart(new Date()))/864e5)}\nfunction md(d,withTime){return (d.getMonth()+1)+'/'+d.getDate()+'('+WD[d.getDay()]+')'+(withTime&&(d.getHours()||d.getMinutes())?' '+d.getHours()+':'+String(d.getMinutes()).padStart(2,'0'):'')}\nconst ACTIVE=['未接触','接触済','アテンド','FIX','実施','内定'];\nfunction apoInfo(x){\n  const a=apoDate(x);\n  if(a){const n=dayDiff(a),late=a<new Date()&&ACTIVE.includes(x.status);\n    return {d:a,cls:late?'ap-late':n===0?'ap-today':n===1?'ap-tmr':'ap-later',txt:'📅 アポ '+md(a,true)+(late?'（期限切れ）':n===0?'（今日）':n===1?'（明日）':''),kind:'apo'}}\n  const w=wishDate(x);\n  if(w&&ACTIVE.includes(x.status)){const n=dayDiff(w);if(n<-1)return null;\n    const tail=String(x.wish).replace(/^.*?\\d{1,2}\\/\\d{1,2}[^\\s）)]*[）)]?\\s*/,'').split(/[／・]/)[0].slice(0,14);\n    const ws=String(x.wish),mi=ws.search(/\\d{4}-\\d{1,2}-\\d{1,2}|\\d{1,2}\\/\\d{1,2}/),tour=mi>=0&&ws.slice(0,mi).includes('見学');\n    return {d:w,cls:n<0?'wi-late':n===0?'ap-today':n===1?'ap-tmr':'wi-later',txt:(tour?'🏠 見学希望 ':'☎ 電話希望 ')+md(w)+(tail?' '+tail:'')+(n===0?'（今日）':n===1?'（明日）':n<0?'（昨日）':''),kind:'wish'}}\n  return null}\nfunction waitInfo(x){\n  if(x.status!=='未接触'||!x.at)return null;\n  const d=new Date(String(x.at).split('/').join('-').replace(' ','T')+':00+09:00');if(isNaN(d))return null;\n  const h=(Date.now()-d)/36e5;if(h<0)return null;\n  const txt=h<1?'反響から'+Math.max(1,Math.round(h*60))+'分':h<48?'反響から'+Math.round(h)+'時間':'反響から'+Math.floor(h/24)+'日';\n  return {h:h,cls:h<=1?'w-hot':h<=24?'w-warm':'w-cold',txt:'⏱ '+txt+(h<=1?'（今すぐ電話）':h>24?'（未対応）':'')}}\nfunction cardHtml(x){\n  const kind=x.reasons.length?RC(x.reasons[0]):'';\n  const tags=[`<span class=\"tag ${SRC_CLS[x.src]||'t-site'}\">${esc(x.src)}${x.via&&x.src!=='アンケート'?'・'+esc(x.via):''}</span>`,\n    `<span class=\"tag t-br\">${esc(x.branch)}</span>`];\n  if(x.keys&&x.keys.length>1)tags.push('<span class=\"tag t-multi\">反響'+x.keys.length+'回</span>');\n  if(x.duo)tags.push('<span class=\"tag t-duo\">Duo掘り起こし</span>');\n  if(isNew(x.at))tags.unshift('<span class=\"tag t-new\">NEW</span>');\n  const meta=[x.age?x.age+'歳':'',x.job,x.days].filter(Boolean).join('・');\n  return `<div class=\"card ${kind?'k-'+kind:''}\" draggable=\"true\" data-key=\"${esc(x.key)}\">\n   <div class=\"top\">${tags.join('')}</div>\n   <div class=\"nm\">${esc(x.name)}<small>${esc(x.at.slice(5,16))}</small></div>\n   ${(()=>{const a=apoInfo(x);return a?`<div class=\"apo ${a.cls}\">${esc(a.txt)}</div>`:''})()}\n   ${(()=>{const w=waitInfo(x);return w?`<div class=\"apo ${w.cls}\">${esc(w.txt)}</div>`:''})()}\n   ${(()=>{const cs=(x.cases&&x.cases.length?x.cases:((x.hist||[]).find(k=>k.cases&&k.cases.length)||{}).cases)||[];const ns=cs.map(c=>String(c.facility||'').split('／')[0]).filter(Boolean);\n     return ns.length?`<div class=\"cname\">🏢 ${esc(ns[0])}${ns.length>1?`<span>ほか${ns.length-1}件</span>`:''}</div>`:''})()}\n   <div class=\"meta\">${esc(meta)}${x.area?'<br>📍'+esc(x.area):''}</div>\n   <div class=\"meta\" style=\"color:#b4521d\">↪ ${esc((x.from||'').split(' → ')[0])}</div>\n   ${x.sentCase?`<div class=\"meta\">📨 配信：${esc(x.sentCase)}</div>`:''}\n   ${x.reasons.length?'<div class=\"reasons\">'+x.reasons.map(r=>`<span class=\"tag r-${RC(r)}\">${esc(RLABEL[r]||r)}</span>`).join('')+'</div>':''}\n   <div class=\"foot\"><span>${esc(x.tel)}</span>${x.staff?`<span class=\"who\">${esc(x.staff)}</span>`:'<span>担当なし</span>'}</div>\n   ${NEXT[x.status]?`<div class=\"go\"><button class=\"g-ok\" data-go=\"${esc(NEXT[x.status][0])}\">→ ${esc(NEXT[x.status][0])}</button>${NEXT[x.status][1]?`<button class=\"g-ng\" data-go=\"${esc(NEXT[x.status][1])}\">${esc(NEXT[x.status][1])}</button>`:''}</div>`:''}\n  </div>`;\n}\nfunction render(){\n  const d=S.data;let items=filtered();\n  const cols=d.main.slice();\n  const outs=d.out.slice();\n  const known=new Set(cols.concat(outs));\n  items.forEach(x=>{if(!known.has(x.status)){cols.push(x.status);known.add(x.status)}});\n  const sk=x=>{const a=apoInfo(x);return a?a.d.getTime():Infinity};\n  items=items.slice().sort((p,q)=>sk(p)-sk(q)||(p.at<q.at?1:-1));\n  const by={};items.forEach(x=>(by[x.status]=by[x.status]||[]).push(x));\n  const out=items.filter(x=>outs.includes(x.status));\n  const live=items.filter(x=>!outs.includes(x.status));\n  const today=items.filter(x=>isNew(x.at)).length;\n  const apoToday=items.filter(x=>{const a=apoInfo(x);return a&&a.cls==='ap-today'}).length;\n  const apoLate=items.filter(x=>{const a=apoInfo(x);return a&&a.cls==='ap-late'}).length;\n  $('stats').innerHTML=[\n    ['今日のアポ・電話',apoToday,'click'+(S.apoF==='ap-today'?' on':''),'ap-today'],['期限切れアポ',apoLate,'click warn'+(S.apoF==='ap-late'?' on':''),'ap-late'],\n    ['反響',items.length,''],['有効',live.length,''],['未接触',(by['未接触']||[]).length,'warn'],['24時間以内',today,''],\n    ['アテンド以降',live.filter(x=>['アテンド','FIX','実施','内定','入職'].includes(x.status)).length,''],['対象外・離脱',out.length,'']]\n   .map(([l,n,c,f])=>`<div class=\"stat ${c}\" ${f?`data-apof=\"${f}\"`:''}><b>${n}</b><span>${l}</span></div>`).join('');\n  let html=cols.map(c=>colHtml(c,by[c]||[],false)).join('');\n  if(S.showOut) html+=outs.map(c=>colHtml(c,by[c]||[],true)).join('');\n  else html+=`<div class=\"col out\" style=\"flex-basis:170px;cursor:pointer\" id=\"openOut\"><h2>対象外・離脱 <span class=\"cnt\">${out.length}</span></h2><div class=\"empty\">タップで表示<br>${outs.map(c=>esc(c)+' '+(by[c]||[]).length).join('<br>')}</div></div>`;\n  $('board').innerHTML=html;\n  $('outToggle').classList.toggle('on',S.showOut);\n}\nfunction colHtml(c,list,isOut){\n  return `<div class=\"col ${isOut?'out':''}\" data-col=\"${esc(c)}\"><h2>${esc(c)} <span class=\"cnt\">${list.length}</span></h2><div class=\"list\">${list.length?list.map(cardHtml).join(''):'<div class=\"empty\">なし</div>'}</div></div>`;\n}\nfunction find(key){return S.data.items.find(x=>x.key===key)}\nfunction openCard(key){\n  const x=find(key);if(!x)return;S.cur=x;S.sel=x.status;\n  $('dTags').innerHTML=`<span class=\"tag ${SRC_CLS[x.src]||'t-site'}\">${x.src}${x.via?'・'+esc(x.via):''}</span><span class=\"tag t-br\">${esc(x.branch)}支店</span>`;\n  $('dName').textContent=x.name;\n  $('dSub').textContent=[x.at,x.age?x.age+'歳':'',x.job,x.days].filter(Boolean).join('　');\n  $('dAlerts').innerHTML=x.reasons.map(r=>`<div class=\"alert a-${RC(r)}\">${esc(RLABEL[r]||r)}${r==='年齢NG'?'：65歳以上':''}${r==='週2以下'?'：週1・週2日の希望':''}${(r==='人物NG'||r==='譲渡')&&x.ngWhy?'：'+esc(x.ngWhy):''}</div>`).join('');\n  const t=$('dTel');t.href='tel:'+x.tel.replace(/-/g,'');t.querySelector('span').textContent=x.tel||'電話番号なし';\n  $('dDuoNote').textContent=x.duo?('掘り起こしSMSの対象者です'+(x.sentAt?'（送信日 '+x.sentAt+'）':'')+(x.sentCase?'｜配信：'+x.sentCase:'')):'電話番号をコピーしてDuoの応募対応を開きます';\n  const all=S.data.main.concat(S.data.out);if(!all.includes(x.status))all.push(x.status);\n  $('dSts').innerHTML=all.map(s=>`<span class=\"chip ${S.data.out.includes(s)?'o':''} ${s===x.status?'on':''}\" data-st=\"${esc(s)}\">${esc(s)}</span>`).join('');\n  $('dStaff').value=x.staff||'';\n  $('dApo').value=x.apo||'';\n  $('dWish').textContent=x.wish?'本人の希望：'+x.wish:'';\n  $('dMemo').value=x.memo||'';\n  const caseHtml=c=>`<div class=\"case\"><b>${esc(c.id)}</b>${esc([c.pref+c.city,c.job,c.facility].filter(Boolean).join('｜'))||'案件情報なし'}</div>`;\n  const hs=x.hist&&x.hist.length?x.hist:[{at:x.at,src:x.src,from:x.from||x.src,cases:x.cases||[],area:x.area}];\n  $('dCases').innerHTML=(x.area?'<h3>住所・希望エリア</h3><div class=\"case\">'+esc(x.area)+'</div>':'')+'<h3>反響の履歴（'+hs.length+'回）</h3>'+hs.map(k=>`<div class=\"hist\"><div class=\"when\">${esc(k.at)}　<span class=\"tag ${SRC_CLS[k.src]||'t-site'}\">${esc(k.src)}</span></div><div>${esc(k.from)}</div>${(k.cases||[]).map(caseHtml).join('')}</div>`).join('');\n  $('dKv').innerHTML=x.detail.map(([k,v])=>`<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join('')||'<tr><td colspan=2>なし</td></tr>';\n  $('dFrom').textContent=x.from||x.src;\n  const dl=$('dDel');dl.className='';dl.textContent='この人を一覧から削除（テストなど）';\n  $('drawer').classList.add('open');$('shade').classList.add('open');\n  showNear(x);\n}\nconst APP_URL='https:/'+'/takuya258222-droid.github.io/AI/';\nlet NEARP=null;\nfunction nearCases_(){\n  if(NEARP)return NEARP;\n  NEARP=fetch(APP_URL,{cache:'no-store'}).then(r=>r.text()).then(h=>{\n    const m=/(?:const|let|var)\\s+D_KANSAI\\s*=\\s*\\[/.exec(h);if(!m)throw new Error('案件データが見つかりません');\n    const s0=m.index+m[0].length-1;let dep=0,inS=false,e=-1;\n    for(let k=s0;k<h.length;k++){const ch=h[k];if(inS){if(ch==='\\\\')k++;else if(ch==='\"')inS=false}else if(ch==='\"')inS=true;else if(ch==='[')dep++;else if(ch===']'){if(--dep===0){e=k;break}}}\n    return JSON.parse(h.slice(s0,e+1)).map(c=>({n:c.n||'',a:c.a||'',d:c.d||'',t:c.t||'',ft:c.ft||'',job:((c.o||'').replace(/^\\(\\d+\\)\\s*/,'').split('|')[0]||'').trim()}));\n  }).catch(e=>{NEARP=null;throw e});\n  return NEARP}\nfunction muniOf_(t){\n  t=String(t||'').replace(/[\\s　]/g,'').replace(/^(大阪府|京都府|兵庫県|奈良県|滋賀県|和歌山県)/,'');\n  const m=t.match(/^(京都市|大阪市|堺市|神戸市).{1,4}?区/)||t.match(/^.{1,6}?市/)||t.match(/^.{1,4}?郡.{1,6}?[町村]/)||t.match(/^.{1,6}?[町村区]/);return m?m[0]:''}\nfunction showNear(x){\n  const el=$('dNear');const mu=muniOf_(x.area);const job=/看護/.test(x.job||'')?'看護':/介護/.test(x.job||'')?'介護':'';\n  if(!mu){el.innerHTML='';return}\n  el.innerHTML='<h3>近くの案件（電話で2〜3件まとめて提案）</h3><div class=\"near\"><small>読み込み中…</small></div>';\n  nearCases_().then(cs=>{if(S.cur!==x)return;\n    const hit=cs.filter(c=>c.a.includes(mu)&&(!job||c.job===job)).sort((a,b)=>a.d<b.d?1:-1).slice(0,6);\n    el.innerHTML='<h3>近くの案件（'+esc(mu)+(job?'・'+job:'')+'／電話で2〜3件まとめて提案）</h3>'+(hit.length?hit.map(c=>`<div class=\"near\"><b>${esc(c.n)}</b> <small>${esc(c.d.slice(5))}</small><br><small>${esc([c.ft,c.t,c.a.replace(/^(大阪府|京都府|兵庫県|奈良県|滋賀県)/,'').slice(0,18)].filter(Boolean).join('｜'))}</small></div>`).join(''):'<div class=\"near\"><small>この市区町村の'+(job||'')+'案件は見つかりませんでした。案件検索アプリで周辺を探してください。</small></div>');\n  }).catch(()=>{if(S.cur===x)el.innerHTML=''});\n}\nfunction closeD(){$('drawer').classList.remove('open');$('shade').classList.remove('open');S.cur=null;if(pendingFresh){const d=pendingFresh;pendingFresh=null;setTimeout(()=>applyFresh(d),50)}}\nfunction save(x,patch,msg){\n  const prev={status:x.status,staff:x.staff,memo:x.memo,apo:x.apo};\n  Object.assign(x,patch);render();\n  let done=false;\n  const viaForm=()=>{if(done)return;done=true;\n    const f=$('saveForm');f.action=BOOT.url+'?action=save';f.key.value=JSON.stringify(x.keys||[x.key]);f.patch.value=JSON.stringify(patch);f.submit();toast(msg||'保存しました')};\n  const timer=setTimeout(viaForm,6000);\n  try{google.script.run.withSuccessHandler(()=>{if(done)return;done=true;clearTimeout(timer);toast(msg||'保存しました')})\n   .withFailureHandler(e=>{if(done)return;clearTimeout(timer);\n     if(/見つかりません|社内アカウント/.test(e.message||'')){done=true;Object.assign(x,prev);render();toast('保存できませんでした：'+e.message)}else viaForm()}).saveItem(x.keys||[x.key],patch)}\n  catch(e){clearTimeout(timer);viaForm()}\n}\ndocument.addEventListener('click',e=>{\n  const af=e.target.closest('[data-apof]');if(af){S.apoF=S.apoF===af.dataset.apof?'':af.dataset.apof;render();return}\n  const kc=e.target.closest('[data-k]');if(kc){K[kc.dataset.k]=kc.dataset.v;loadSum();return}\n  const s=e.target.closest('[data-src]');if(s){S.src=s.dataset.src;buildStatic();render();return}\n  const b=e.target.closest('[data-br]');if(b){S.br=b.dataset.br;buildStatic();render();return}\n  if(e.target.closest('#openOut')||e.target.closest('#outToggle')){S.showOut=!S.showOut;render();if(S.showOut)setTimeout(()=>$('board').scrollTo({left:9e4,behavior:'smooth'}),50);return}\n  const st=e.target.closest('#dSts [data-st]');if(st){S.sel=st.dataset.st;[...$('dSts').children].forEach(c=>c.classList.toggle('on',c===st));return}\n  const go=e.target.closest('[data-go]');if(go){const x=find(go.closest('.card').dataset.key);if(x){const from=x.status;save(x,{status:go.dataset.go},x.name+'：'+from+' → '+go.dataset.go)}return}\n  const c=e.target.closest('.card');if(c){openCard(c.dataset.key);return}\n});\n$('dSave').onclick=()=>{const x=S.cur;if(!x)return;const p={status:S.sel,staff:$('dStaff').value,memo:$('dMemo').value};if(($('dApo').value||'')!==(x.apo||''))p.apo=$('dApo').value;save(x,p);closeD()};\ndocument.querySelectorAll('[data-q]').forEach(b=>b.onclick=()=>{const d=new Date();d.setDate(d.getDate()+Number(b.dataset.q));const cur=$('dApo').value;const t=cur?cur.slice(11,16):'10:00';\n  $('dApo').value=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')+'T'+t});\n$('dApoClr').onclick=()=>{$('dApo').value=''};\n$('dDuo').onclick=()=>{const x=S.cur;if(!x)return;const t=x.tel.replace(/-/g,'');\n  try{navigator.clipboard.writeText(t)}catch(e){}\n  window.open('https:/'+'/first-staffing.duo.arrove.jp/intake#fs_tel='+t,'_blank');toast('電話番号をコピーしました：'+t)};\n$('dDel').onclick=()=>{const x=S.cur,b=$('dDel');if(!x)return;\n  if(!b.classList.contains('sure')){b.classList.add('sure');b.textContent='もう一度押すと「'+x.name+'」を一覧から削除します';return}\n  S.data.items=S.data.items.filter(i=>i.key!==x.key);closeD();buildStatic();render();\n  let done=false;const viaForm=()=>{if(done)return;done=true;const f=$('saveForm');f.action=BOOT.url+'?action=hide';f.key.value=JSON.stringify(x.keys||[x.key]);f.patch.value='';f.name.value=x.name;f.submit();toast('削除しました')};\n  const t=setTimeout(viaForm,6000);\n  try{google.script.run.withSuccessHandler(()=>{if(done)return;done=true;clearTimeout(t);toast('削除しました')}).withFailureHandler(()=>{clearTimeout(t);viaForm()}).hideItem(x.keys||[x.key],x.name)}catch(e){clearTimeout(t);viaForm()}};\n$('dx').onclick=$('dCancel').onclick=$('shade').onclick=closeD;\n$('q').oninput=e=>{S.q=e.target.value;render()};\n$('staffSel').onchange=e=>{S.staff=e.target.value;render()};\n// ドラッグでステータス変更（PC）\nlet dragKey=null;\ndocument.addEventListener('dragstart',e=>{const c=e.target.closest('.card');if(c){dragKey=c.dataset.key;e.dataTransfer.effectAllowed='move'}});\ndocument.addEventListener('dragover',e=>{const col=e.target.closest('[data-col]');if(col&&dragKey){e.preventDefault();document.querySelectorAll('.col.drop').forEach(x=>x!==col&&x.classList.remove('drop'));col.classList.add('drop')}});\ndocument.addEventListener('dragleave',e=>{const col=e.target.closest('[data-col]');if(col&&!col.contains(e.relatedTarget))col.classList.remove('drop')});\ndocument.addEventListener('drop',e=>{const col=e.target.closest('[data-col]');document.querySelectorAll('.col.drop').forEach(x=>x.classList.remove('drop'));if(!col||!dragKey)return;e.preventDefault();\n  const x=find(dragKey);dragKey=null;const to=col.dataset.col;if(x&&x.status!==to)save(x,{status:to},x.name+' → '+to)});\nconst pct=(a,b)=>b?(a/b*100).toFixed(1)+'%':'—';\nconst K={br:'',src:''};\nconst REACH={'未接触':0,'過去譲渡済み':0,'接触済':1,'アテンドNG':1,'他社決定':1,'アテンド':2,'FIX NG':2,'実施キャンセル':3,'FIX':3,'実施':4,'内定NG':4,'内定辞退':5,'入職キャンセル':5,'内定':5,'入職':6};\nconst STAGES=['接触','アテンド','FIX','実施','内定','入職'];\nfunction funnel(list){\n  const valid=list.filter(x=>x.status!=='対象外');\n  const reach=STAGES.map((_,i)=>valid.filter(x=>(REACH[x.status]||0)>=i+1).length);\n  return {all:list.length,valid:valid.length,reach};\n}\nfunction kpiHtml(){\n  const all=S.data.items;\n  const inSrc=(x,v)=>(x.srcs||[x.src]).includes(v);\n  const list=all.filter(x=>(!K.br||x.branch===K.br)&&(!K.src||inSrc(x,K.src)));\n  const f=funnel(list);\n  const chips=(lbl,key,opts)=>'<div class=\"row\" style=\"margin-bottom:8px\"><span class=\"lbl\">'+lbl+'</span>'+opts.map(([v,l])=>`<span class=\"chip ${K[key]===v?'on':''}\" data-k=\"${key}\" data-v=\"${v}\">${l}</span>`).join('')+'</div>';\n  const rows=[['反響',f.all,'—','—'],['有効対象',f.valid,pct(f.valid,f.all),'100.0%']]\n    .concat(STAGES.map((n,i)=>[n,f.reach[i],pct(f.reach[i],i?f.reach[i-1]:f.valid),pct(f.reach[i],f.valid)]));\n  const max=Math.max(1,f.all);\n  const funnelTbl='<div class=\"wrap\"><table class=\"tbl\"><tr><th>段階</th><th style=\"text-align:left;width:38%\"></th><th>件数</th><th>前の段階から</th><th>有効対象から</th></tr>'+\n    rows.map((r,i)=>`<tr class=\"${i===1?'tot':''}\"><td>${r[0]}</td><td style=\"text-align:left\"><div class=\"bar2\" style=\"width:${Math.max(2,r[1]/max*100)}%\"></div></td><td><b>${r[1]}</b></td><td>${r[2]}</td><td>${r[3]}</td></tr>`).join('')+'</table></div>';\n  const cnt=fn=>list.filter(fn).length;\n  const out=list.filter(x=>x.status==='対象外');\n  const drops=[['対象外（年齢NG）',out.filter(x=>x.reasons.includes('年齢NG')).length],['対象外（週2以下）',out.filter(x=>x.reasons.includes('週2以下')).length],\n    ['対象外（人物NG）',out.filter(x=>x.reasons.includes('人物NG')).length],['対象外（譲渡関連）',out.filter(x=>x.reasons.includes('譲渡')).length],\n    ['対象外（手動・その他）',out.filter(x=>!x.reasons.length).length],\n    ['アテンドNG',cnt(x=>x.status==='アテンドNG')],['FIX NG',cnt(x=>x.status==='FIX NG')],['実施キャンセル',cnt(x=>x.status==='実施キャンセル')],['内定NG',cnt(x=>x.status==='内定NG')],\n    ['内定辞退',cnt(x=>x.status==='内定辞退')],['入職キャンセル',cnt(x=>x.status==='入職キャンセル')],['他社決定',cnt(x=>x.status==='他社決定')],['過去譲渡済み',cnt(x=>x.status==='過去譲渡済み')],['未接触のまま',cnt(x=>x.status==='未接触')]];\n  const dropTbl='<div class=\"wrap\"><table class=\"tbl\"><tr><th>離脱・止まっているところ</th><th>件数</th><th>反響に対して</th></tr>'+drops.map(d=>`<tr><td>${d[0]}</td><td>${d[1]}</td><td>${pct(d[1],f.all)}</td></tr>`).join('')+'</table></div>';\n  const cmp=(title,groups)=>'<h2>'+title+'</h2><div class=\"wrap\"><table class=\"tbl\"><tr><th>'+title.replace('ごと','')+'</th><th>反響</th><th>有効対象</th><th>接触率</th><th>アテンド率</th><th>FIX率</th><th>実施率</th><th>内定率</th><th>入職率</th></tr>'+\n    groups.map(([name,l,tot])=>{const g=funnel(l);return `<tr class=\"${tot?'tot':''}\"><td>${name}</td><td>${g.all}</td><td>${g.valid}</td>`+g.reach.map(n=>`<td>${pct(n,g.valid)}</td>`).join('')+'</tr>'}).join('')+'</table></div>';\n  const bySrc=K.src?all.filter(x=>inSrc(x,K.src)):all, byBr=K.br?all.filter(x=>x.branch===K.br):all;\n  return `<h2>反響のKPI</h2><div class=\"note\">率はすべて「有効対象（反響 − 対象外）」を分母にしています。NG・キャンセル・辞退は、その手前まで進んだ人として数えます（例：FIX NGはアテンドまで、実施キャンセルはFIXまで）。他社決定は接触までとして数えます。同じ電話番号の人は1人にまとめて数えます。複数の反響元から来た人は、反響元ごとの表ではそれぞれに入ります。</div>\n   ${chips('支店','br',[['','すべて']].concat(BR.map(b=>[b,b])))}${chips('反響元','src',[['','すべて'],['アンケート','アンケート'],['案件サイト','案件サイト'],['SMSフォーム','SMSフォーム']])}\n   <div class=\"stats\" style=\"padding:0 0 12px\">${[['反響',f.all],['有効対象',f.valid],['接触率',pct(f.reach[0],f.valid)],['FIX率',pct(f.reach[2],f.valid)],['実施率',pct(f.reach[3],f.valid)],['内定率',pct(f.reach[4],f.valid)],['入職率',pct(f.reach[5],f.valid)]].map(([l,n])=>`<div class=\"stat\"><b>${n}</b><span>${l}</span></div>`).join('')}</div>\n   ${funnelTbl}<h2>離脱の内訳</h2>${dropTbl}\n   ${cmp('支店ごと',BR.map(b=>[b,bySrc.filter(x=>x.branch===b)]).filter(g=>g[1].length).concat([['合計',bySrc,true]]))}\n   ${cmp('反響元ごと',['アンケート','案件サイト','SMSフォーム'].map(n=>[n,byBr.filter(x=>inSrc(x,n))]).concat([['合計',byBr,true]]))}\n   ${(()=>{const g={};list.forEach(x=>{const k=x.staff||'（担当なし）';(g[k]=g[k]||[]).push(x)});const ks=Object.keys(g).sort((a,b)=>g[b].length-g[a].length);return ks.length?cmp('担当ごと',ks.map(k=>[esc(k),g[k]]).concat([['合計',list,true]])):''})()}\n   ${(()=>{const g={};list.forEach(x=>{if(x.sentCase)(g[x.sentCase]=g[x.sentCase]||[]).push(x)});const ks=Object.keys(g).sort((a,b)=>g[b].length-g[a].length).slice(0,30);return ks.length?cmp('配信内容ごと',ks.map(k=>[esc(k),g[k]])):''})()}`;\n}\nfunction loadSum(){renderSum(BOOT.summary||[])}\nfunction renderSum(rows){\n  const kpi=kpiHtml()+'<div style=\"height:14px\"></div>';\n  if(!rows.length){$('sum').innerHTML=kpi+'<h2>配信効果（掘り起こしSMS）</h2><div class=\"note\">まだ送信記録がありません。掘り起こしSMSボタンで「送った」を押すと、ここに src ごとの送信数が出ます。</div>';return}\n  const T=r=>r.reduce((a,x)=>({sent:a.sent+x.sent,entries:a.entries+x.entries,stops:a.stops+x.stops}),{sent:0,entries:0,stops:0});\n  const line=(l1,l2,x,cls)=>`<tr class=\"${cls||''}\"><td>${l1}</td><td>${l2}</td><td>${x.sent}</td><td>${x.entries}</td><td>${pct(x.entries,x.sent)}</td><td>${x.stops}</td><td>${pct(x.stops,x.sent)}</td></tr>`;\n  const head='<tr><th>エリア</th><th>層</th><th>送信</th><th>エントリー</th><th>エントリー率</th><th>停止</th><th>停止率</th></tr>';\n  // A/B 比較：エリア×層ごとに A と B を並べる\n  const g={};rows.forEach(r=>{const k=r.info.area+'|'+r.info.seg;(g[k]=g[k]||{area:r.info.area,seg:r.info.seg,A:null,B:null})[r.info.ab]=r});\n  const z={sent:0,entries:0,stops:0};\n  const ab=Object.values(g).map(x=>{const a=x.A||z,b=x.B||z,ra=a.sent?a.entries/a.sent:-1,rb=b.sent?b.entries/b.sent:-1;\n    return `<tr><td>${esc(x.area)}</td><td>${esc(x.seg)}</td><td>${a.sent}</td><td class=\"${ra>rb&&ra>=0?'win':''}\">${pct(a.entries,a.sent)}</td><td>${b.sent}</td><td class=\"${rb>ra&&rb>=0?'win':''}\">${pct(b.entries,b.sent)}</td><td>${pct(a.stops,a.sent)} / ${pct(b.stops,b.sent)}</td></tr>`}).join('');\n  const all=T(rows),A=T(rows.filter(r=>r.info.ab==='A')),B=T(rows.filter(r=>r.info.ab==='B'));\n  const byArea={};rows.forEach(r=>(byArea[r.info.area]=byArea[r.info.area]||[]).push(r));\n  const bySeg={};rows.forEach(r=>(bySeg[r.info.seg]=bySeg[r.info.seg]||[]).push(r));\n  $('sum').innerHTML=kpi+`<h2>配信効果（掘り起こしSMS）</h2>\n   <div class=\"note\">送信数は掘り起こしSMSボタンの「送った」の記録、エントリー数は案件サイトからの申し込み（同じ src・同じ電話番号は1件）、停止数は配信停止ページの受付です。緑の数字は A/B で率が高い方です。</div>\n   <div class=\"stats\" style=\"padding:0 0 12px\">${[['送信',all.sent],['エントリー',all.entries],['エントリー率',pct(all.entries,all.sent)],['停止',all.stops],['A案 率',pct(A.entries,A.sent)],['B案 率',pct(B.entries,B.sent)]].map(([l,n])=>`<div class=\"stat\"><b>${n}</b><span>${l}</span></div>`).join('')}</div>\n   <h2>A/B 比較</h2><div class=\"wrap\"><table class=\"tbl\"><tr><th>エリア</th><th>層</th><th>A 送信</th><th>A 率</th><th>B 送信</th><th>B 率</th><th>停止率 A/B</th></tr>${ab}</table></div>\n   <h2>層ごと</h2><div class=\"wrap\"><table class=\"tbl\">${head}${Object.keys(bySeg).sort().map(k=>line('全エリア',esc(k),T(bySeg[k]))).join('')}${line('合計','',all,'tot')}</table></div>\n   <h2>エリアごと</h2><div class=\"wrap\"><table class=\"tbl\">${head}${Object.keys(byArea).map(k=>line(esc(k),'全層',T(byArea[k]))).join('')}</table></div>\n   <h2>src ごと</h2><div class=\"wrap\"><table class=\"tbl\"><tr><th>src</th><th>内容</th><th>送信</th><th>エントリー</th><th>エントリー率</th><th>停止</th><th>停止率</th></tr>${rows.map(r=>line(esc(r.src),esc(r.info.area+'・'+r.info.seg+'・'+r.info.ab+'案'),r)).join('')}</table></div>`;\n}\nlet view='board';\ndocument.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{view=b.dataset.view;document.querySelectorAll('[data-view]').forEach(x=>x.classList.toggle('on',x===b));\n  const sum=view==='sum';$('sum').style.display=sum?'block':'none';['board','stats'].forEach(id=>$(id).style.display=sum?'none':'');document.querySelector('.bar').style.display=sum?'none':'';if(sum)loadSum()});\n$('reload').href=BOOT.url+'?fresh=1';\n$('digBtn').href='https:/'+'/first-staffing.duo.arrove.jp/intake#fs_dig=1';\nload();\n</script>\n</body>\n</html>\n";
const STOP_HTML = "<!DOCTYPE html><html lang=\"ja\"><head><meta charset=\"utf-8\"><base target=\"_top\">\n<style>\nbody{margin:0;font-family:-apple-system,\"Hiragino Sans\",\"Noto Sans JP\",sans-serif;background:#f3f5f8;color:#1d2433}\n.w{max-width:440px;margin:0 auto;padding:28px 20px}\n.logo{display:flex;align-items:center;gap:10px;margin-bottom:22px}\n.logo b{background:#1f3a68;color:#fff;border-radius:10px;padding:8px 10px;font-size:14px}\n.box{background:#fff;border-radius:16px;padding:22px;box-shadow:0 1px 3px rgba(0,0,0,.06)}\nh1{font-size:19px;margin:0 0 8px}\np{font-size:14px;line-height:1.7;color:#4b5262;margin:0 0 16px}\ninput{width:100%;box-sizing:border-box;font-size:18px;padding:13px;border:1px solid #d5dbe6;border-radius:12px}\nbutton{width:100%;margin-top:14px;font-size:16px;font-weight:700;padding:14px;border:0;border-radius:12px;background:#1f3a68;color:#fff}\nbutton:disabled{opacity:.5}\n.err{color:#d93a3a;font-size:13px;margin-top:8px;min-height:1em}\n.done{text-align:center}.done .c{font-size:44px}\n.s{font-size:12px;color:#8a93a3;margin-top:18px;line-height:1.6}\n</style></head><body><div class=\"w\">\n<div class=\"logo\"><b>FS</b><span>株式会社ファーストスタッフィング</span></div>\n<div class=\"box\" id=\"f\">\n<h1>お仕事情報の配信停止</h1>\n<p>今後、SMSでのお仕事のご案内を停止します。ご登録の電話番号を入力してください。</p>\n<input id=\"t\" type=\"tel\" inputmode=\"numeric\" autocomplete=\"tel\" placeholder=\"例：09012345678\">\n<div class=\"err\" id=\"e\"></div>\n<button id=\"b\">配信を停止する</button>\n<div class=\"s\">※手続き後、反映まで数日かかる場合があります。<br>※お仕事のご相談はいつでも受け付けています。</div>\n</div>\n<div class=\"box done\" id=\"d\" style=\"display:none\"><div class=\"c\">✅</div><h1>配信停止を受け付けました</h1><p>これまでご覧いただきありがとうございました。</p></div>\n</div>\n<script>\nconst URL_=__URL__, SRC=__SRC__;\ndocument.getElementById('b').onclick=async()=>{\n  const t=document.getElementById('t').value.replace(/[^0-9０-９]/g,'').replace(/[０-９]/g,c=>String.fromCharCode(c.charCodeAt(0)-65248));\n  const e=document.getElementById('e');\n  if(!/^0\\d{9,10}$/.test(t)){e.textContent='電話番号を数字で正しく入力してください';return}\n  e.textContent='';const b=document.getElementById('b');b.disabled=true;b.textContent='送信中…';\n  google.script.run.withSuccessHandler(r=>{if(r.ok){document.getElementById('f').style.display='none';document.getElementById('d').style.display='block'}else{e.textContent=r.error;b.disabled=false;b.textContent='配信を停止する'}})\n   .withFailureHandler(x=>{e.textContent='送信できませんでした。時間をおいてもう一度お試しください';b.disabled=false;b.textContent='配信を停止する'}).submitStop(t,SRC);\n};\n</script></body></html>\n";
const BRIDGE_HTML = "<!DOCTYPE html><html lang=\"ja\"><head><meta charset=\"utf-8\">\n<style>body{margin:0;font-family:-apple-system,\"Hiragino Sans\",\"Noto Sans JP\",sans-serif;background:#f3f5f8;color:#1d2433;display:flex;align-items:center;justify-content:center;height:100vh}\n.b{background:#fff;border-radius:14px;padding:22px 26px;text-align:center;box-shadow:0 1px 3px rgba(0,0,0,.08);max-width:320px}\nh1{font-size:16px;margin:0 0 8px}p{font-size:13px;color:#6b7486;margin:0;line-height:1.7}</style></head><body>\n<div class=\"b\"><h1>反響管理 ⇄ 掘り起こしSMSボタン</h1><p id=\"m\">つないでいます…</p></div>\n<form id=\"f\" method=\"post\" target=\"fr\" style=\"display:none\"><input name=\"rows\"></form><iframe name=\"fr\" style=\"display:none\"></iframe>\n<script>\nconst DATA=\"__DATA__\";\nconst ORIGIN=DATA.origin;\nconst m=document.getElementById('m');\nlet op=null;\ntry{op=window.top.opener}catch(e){}\nfunction post(w,o){try{w.postMessage(Object.assign({fs:'hankyo'},o),ORIGIN)}catch(e){}}\nif(!op){m.textContent='この画面は、Duoの掘り起こしSMSボタンから開いたときだけ使います。閉じて大丈夫です。'}\nelse{\n  post(op,{type:'data',ng:DATA.ng,entries:DATA.entries,at:DATA.at});\n  m.textContent='配信停止 '+DATA.ng.length+' 件・エントリー '+DATA.entries.length+' 件を渡しました。';\n  window.addEventListener('message',function(e){\n    if(e.origin!==ORIGIN||!e.data||e.data.fs!=='hankyo')return;\n    if(e.data.type==='close'){window.top.close();return}\n    if(e.data.type!=='sent'||!Array.isArray(e.data.rows))return;\n    const rows=e.data.rows,src=e.source;let done=false;\n    m.textContent='送信記録 '+rows.length+' 件を保存しています…';\n    const ok=function(n,how){if(done)return;done=true;m.textContent='送信記録 '+n+' 件を保存しました。';post(src,{type:'sent-ok',saved:n,via:how})};\n    const viaForm=function(){if(done)return;const f=document.getElementById('f');f.action=DATA.url+'?action=sentform';f.rows.value=JSON.stringify(rows);f.submit();setTimeout(function(){ok(rows.length,'form')},2500)};\n    const t=setTimeout(viaForm,7000);\n    try{google.script.run.withSuccessHandler(function(r){clearTimeout(t);ok(r.saved,'run')}).withFailureHandler(function(){clearTimeout(t);viaForm()}).bridgeSent(rows)}catch(err){clearTimeout(t);viaForm()}\n  });\n}\n</script></body></html>\n";
