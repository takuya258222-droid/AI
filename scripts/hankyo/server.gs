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
