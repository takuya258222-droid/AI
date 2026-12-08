/**
 * アプリ案件（案件ID が BO… のもの）のエントリー通知メール
 *
 * LINE おすすめ案件ページには、スプシ登録の案件（a306 など）に加えて
 * 案件検索アプリ由来の案件（BO1A2B3C4D のような匿名ID）が載っています。
 * EntryNotify.gs は BO… の ID をスプシで見つけられず「案件ID不正」で止めるため、
 * BO… の応募はこのファイルが同じ見た目の通知メールを送ります。
 *
 * - 施設名・住所・担当者は、案件検索アプリ（GitHub Pages）の公開データから
 *   案件ID を逆引きして本文に入れます（営業向けメールだけ。LINE側には出しません）。
 * - スプレッドシートには何も書き込みません（受付ログへの記録は EntryNotify.gs のまま）。
 *
 * 設置手順（1回だけ）
 *  1. EntryNotify.gs と同じ Apps Script プロジェクトに、このファイルを追加して保存
 *  2. プロジェクトがフォームではなくスプシに付いている場合だけ、下の FORM_ID に
 *     フォーム編集画面の URL の /d/ と /edit の間の文字列を入れる
 *  3. 関数「installAppCaseNotify」を選んで ▶実行（権限の確認を許可）
 *  4. 動作確認：関数「testAppCaseNotify」を実行すると、件名に【テスト】付きで届きます
 */

const APP_NOTIFY_TO = [
  'r-bamba@kikari.co.jp',
  'h-suganuma@kikari.co.jp',
  't-sugimoto@kikari.co.jp',
  'y-tsuruta@kikari.co.jp',
  'a-yokoyama@kikari.co.jp',
  'k-ishihara@kikari.co.jp',
];
const FORM_ID = ''; // スプシに付いたプロジェクトのときだけ入れる
const APP_DATA_URL = 'https://takuya258222-droid.github.io/AI/';
const APP_WAGE = {
  '大阪府': { '介護': [1500, 1700], '看護': [2200, 2400] },
  '兵庫県': { '介護': [1500, 1700], '看護': [2200, 2400] },
  '京都府': { '介護': [1500, 1680], '看護': [2150, 2350] },
  '奈良県': { '介護': [1400, 1600], '看護': [2100, 2300] },
};
// フォームの質問（LP の送信順）。タイトルの言葉で探し、見つからなければこの順番で当てる
const APP_FIELDS = [
  ['caseId', /案件/],
  ['tourDate', /見学|面談/],
  ['startDate', /入職|開始/],
  ['days', /週/],
  ['hours', /勤務時間|時間帯(?!.*連絡)/],
  ['name', /名前|氏名/],
  ['tel', /電話/],
  ['dob', /生年月日/],
  ['contactTime', /連絡/],
  ['source', /流入|src/i],
  ['comment', /コメント|備考|メッセージ/],
];

function installAppCaseNotify() {
  ScriptApp.getProjectTriggers()
    .filter(function (t) { return t.getHandlerFunction() === 'onAppCaseSubmit'; })
    .forEach(function (t) { ScriptApp.deleteTrigger(t); });
  const form = FORM_ID ? FormApp.openById(FORM_ID) : FormApp.getActiveForm();
  if (!form) throw new Error('フォームが見つかりません。FORM_ID にフォームのIDを入れてから実行してください。');
  ScriptApp.newTrigger('onAppCaseSubmit').forForm(form).onFormSubmit().create();
  Logger.log('設定しました：' + form.getTitle());
}

function onAppCaseSubmit(e) {
  const v = readAnswers_(e);
  const ids = String(v.caseId || '').toUpperCase().match(/BO[0-9A-Z]{8}/g);
  if (!ids) return; // スプシ案件は EntryNotify.gs が通知する
  sendAppCaseMail_(v, ids, false);
}

function testAppCaseNotify() {
  sendAppCaseMail_({
    caseId: 'BO6ULZ2RY7', name: 'テスト送信（対応不要）', tel: '090-0000-0000',
    tourDate: '12/10（木） 午後（12〜15時）', startDate: '来月から', days: '週3日',
    hours: '日勤', contactTime: 'いつでもよい', source: 'TEST', comment: '通知メールの動作確認です。',
  }, ['BO6ULZ2RY7'], true);
}

function readAnswers_(e) {
  const v = {};
  let pairs = [];
  if (e && e.response) {
    pairs = e.response.getItemResponses().map(function (r) {
      const a = r.getResponse();
      return [r.getItem().getTitle(), Array.isArray(a) ? a.join('、') : String(a)];
    });
  } else if (e && e.namedValues) {
    pairs = Object.keys(e.namedValues).map(function (k) { return [k, String(e.namedValues[k][0] || '')]; });
  }
  const used = {};
  pairs.forEach(function (p) {
    for (let i = 0; i < APP_FIELDS.length; i++) {
      const key = APP_FIELDS[i][0];
      if (!used[key] && APP_FIELDS[i][1].test(p[0])) { v[key] = p[1]; used[key] = 1; p.done = 1; return; }
    }
  });
  // タイトルで当たらなかったものは送信順で当てる
  pairs.forEach(function (p, i) {
    if (p.done) return;
    const f = APP_FIELDS[i] && APP_FIELDS[i][0];
    if (f && !used[f]) { v[f] = p[1]; used[f] = 1; }
  });
  return v;
}

/* 案件検索アプリの公開データから BO… を逆引きする（アプリ・LP と同じ計算式） */
function lookupAppCases_(ids) {
  const found = {};
  if (typeof BigInt === 'undefined') return found;
  let html;
  try { html = UrlFetchApp.fetch(APP_DATA_URL, { muteHttpExceptions: true }).getContentText('UTF-8'); }
  catch (err) { return found; }
  const s = html.indexOf('const D_KANSAI=');
  if (s < 0) return found;
  const e = html.indexOf('}];\n', s);
  let data;
  try { data = JSON.parse(html.slice(s + 'const D_KANSAI='.length, e + 2)); } catch (err) { return found; }
  const want = {};
  ids.forEach(function (id) { want[id] = 1; });
  data.forEach(function (r) {
    const id = appCaseId_(r.n, r.cat);
    if (want[id] && !found[id]) found[id] = r;
  });
  return found;
}

function appCaseId_(name, cat) {
  const bytes = Utilities.newBlob(String(name || '').normalize('NFKC').trim() + '|' + (cat || '')).getBytes();
  const M = BigInt('0xFFFFFFFFFFFFFFFF'), P = BigInt('0x100000001B3');
  let h = BigInt('0xCBF29CE484222325');
  for (let i = 0; i < bytes.length; i++) { h ^= BigInt(bytes[i] & 255); h = (h * P) & M; }
  return 'BO' + (h % (BigInt(36) ** BigInt(8))).toString(36).toUpperCase().padStart(8, '0');
}

function sendAppCaseMail_(v, ids, isTest) {
  const cases = lookupAppCases_(ids);
  const esc = function (x) {
    return String(x == null ? '' : x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  };
  const row = function (k, val) {
    return '<tr><th style="text-align:left;background:#f6f7f6;border:1px solid #e3e6e4;padding:10px 12px;width:34%;font-size:13px">' + esc(k) +
      '</th><td style="border:1px solid #e3e6e4;padding:10px 12px;font-size:13px">' + val + '</td></tr>';
  };
  const label = function (t) { return '<p style="color:#06c755;font-weight:700;font-size:13px;margin:18px 0 6px">' + esc(t) + '</p>'; };
  const now = Utilities.formatDate(new Date(), 'Asia/Tokyo', 'yyyy/MM/dd HH:mm');

  let caseHtml = '';
  const names = [];
  ids.forEach(function (id) {
    const r = cases[id];
    let rows = '';
    if (r) {
      const rest = String(r.a || '').replace(/^.+?[都道府県]/, '');
      const m = rest.match(/^(.+?市.+?区|.+?郡.+?[町村]|.+?[市区町村])/);
      const area = (r.p || '') + (m ? m[1] : '');
      const w = (APP_WAGE[r.p] || {})[r.cat];
      names.push(r.n);
      rows += row('案件名', esc(r.n));
      rows += row('エリア', esc(area));
      rows += row('住所', esc(r.a));
      rows += row('職種', esc(r.cat) + (r.ft ? '（' + esc(r.ft) + '）' : ''));
      if (w) rows += row('時給（LP掲載）', w[0].toLocaleString() + '円〜' + w[1].toLocaleString() + '円');
      if (r.t) rows += row('勤務時間', esc(r.t));
      if (r.c) rows += row('担当', esc(r.c));
      if (r.tel) rows += row('施設電話', esc(r.tel));
      rows += row('案件ID', esc(id) + '（アプリ案件）');
      if (r.o) rows += row('オーダー', '<div style="white-space:pre-wrap">' + esc(String(r.o).slice(0, 600)) + '</div>');
    } else {
      rows += row('案件ID', esc(id) + '（アプリ案件・施設を特定できませんでした。案件検索アプリでこのIDを検索してください）');
    }
    caseHtml += '<table style="border-collapse:collapse;width:100%;margin-bottom:8px">' + rows + '</table>';
  });

  let detail = '';
  if (v.dob) detail += row('生年月日', esc(v.dob) + ageText_(v.dob));
  detail += row('入職希望日', esc(v.startDate || '—'));
  detail += row('週の勤務回数', esc(v.days || '—'));
  detail += row('希望の勤務時間', esc(v.hours || '—'));
  detail += row('連絡希望時間帯', esc(v.contactTime || '—'));
  if (v.source) detail += row('流入元', esc(v.source));
  if (v.comment) detail += row('コメント', '<div style="white-space:pre-wrap">' + esc(v.comment) + '</div>');
  detail += row('受付日時', esc(now));

  const tel = String(v.tel || '').replace(/[^0-9+]/g, '');
  const html =
    '<div style="background:#f3f3f3;padding:16px 0;font-family:sans-serif;color:#1c2b22">' +
    '<div style="max-width:560px;margin:0 auto;background:#fff">' +
    '<div style="background:#06c755;color:#fff;font-weight:700;padding:14px 16px;font-size:15px">' +
    (isTest ? '【テスト】' : '') + '公式LINEからエントリーがありました（アプリ案件）</div>' +
    '<div style="padding:16px">' +
    '<p style="color:#888;font-size:12px;margin:0">申込者</p>' +
    '<p style="font-size:22px;font-weight:700;margin:2px 0 6px">' + esc(v.name || '（名前なし）') + ' <span style="font-size:14px">様</span></p>' +
    label('案件情報') + caseHtml +
    label('見学・面談希望日時') +
    '<div style="border:1px solid #06c755;background:#e8faf0;border-radius:6px;text-align:center;font-size:18px;font-weight:700;padding:14px">' +
    esc(v.tourDate || '—') + '</div>' +
    '<table style="border-collapse:collapse;width:100%;margin-top:14px">' + detail + '</table>' +
    (tel ? '<p style="text-align:center;margin:18px 0 4px"><a href="tel:' + esc(tel) + '" style="display:inline-block;background:#06c755;color:#fff;text-decoration:none;font-weight:700;padding:12px 22px;border-radius:6px">電話をかける（' + esc(v.tel) + '）</a></p>' : '') +
    '</div></div></div>';

  const subject = (isTest ? '【テスト】' : '') + '【公式LINE】エントリー：' + (v.name || '') + ' 様／' +
    (names.length ? names.join('・') : ids.join('・'));
  MailApp.sendEmail({ to: APP_NOTIFY_TO.join(','), subject: subject, htmlBody: html, name: '公式LINE エントリー通知' });
}

function ageText_(dob) {
  const m = String(dob).match(/(\d{4})\D(\d{1,2})\D(\d{1,2})/);
  if (!m) return '';
  const now = new Date(), b = new Date(+m[1], +m[2] - 1, +m[3]);
  let age = now.getFullYear() - b.getFullYear();
  if (now < new Date(now.getFullYear(), b.getMonth(), b.getDate())) age--;
  return age >= 0 && age < 120 ? '（' + age + '歳）' : '';
}
