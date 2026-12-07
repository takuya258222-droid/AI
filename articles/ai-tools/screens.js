// Screen mock-ups for the "Claudeで内製した業務自動化5選" article. Data is fictional; names/phones are blurred.
// Usage: node screens.js <outDir>
const { chromium } = require('playwright');
const path = require('path');
const { icon } = require('../../src/icons');
const out = process.argv[2] || __dirname;
const NAVY = '#1F2A44', GOLD = '#D4AF37', INK = '#1A1A1A', SUB = '#5F6B76', LINE = '#E2E5EA', BLUE = '#005AFF', GREEN = '#06C755';
const W = 1200, H = 1000;
const BASE = `@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@500;700;900&display=swap');
*{margin:0;padding:0;box-sizing:border-box}body{width:${W}px;height:${H}px;font-family:'Noto Sans JP',sans-serif;color:${INK};background:#E9ECF1;overflow:hidden;position:relative;word-break:auto-phrase}
.ic{display:block;flex-shrink:0}
.cap{position:absolute;left:0;right:0;top:0;height:78px;background:${NAVY};color:#fff;display:flex;align-items:center;gap:14px;padding:0 36px;font-size:30px;font-weight:900}
.cap .tag{margin-left:auto;font-size:20px;font-weight:700;color:#CBD5E1;border:2px solid #CBD5E1;padding:2px 12px}
.win{position:absolute;left:36px;right:36px;top:100px;bottom:262px;background:#fff;border-radius:10px;box-shadow:0 6px 24px #0002;overflow:hidden;display:flex;flex-direction:column}
.bar{height:40px;background:#F1F3F7;border-bottom:1px solid ${LINE};display:flex;align-items:center;gap:8px;padding:0 16px}
.bar i{width:13px;height:13px;border-radius:50%;background:#D5DCE6}
.blur{filter:blur(7px)}
.pin{position:absolute;width:42px;height:42px;margin:-21px 0 0 -21px;border-radius:50%;background:${GOLD};color:${INK};font-weight:900;font-size:24px;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 4px #fff,0 3px 8px #0004;z-index:5}
.leg{position:absolute;left:36px;right:36px;bottom:20px;height:226px;display:grid;gap:10px 12px;grid-template-columns:1fr 1fr!important;grid-auto-rows:1fr}
.lg1{background:#fff;border-left:6px solid ${NAVY};padding:8px 14px;display:flex;gap:12px;align-items:center}
.lg1 .n{flex-shrink:0;width:44px;height:44px;border-radius:50%;background:${GOLD};font-weight:900;font-size:25px;display:flex;align-items:center;justify-content:center}
.lg1 .x{font-size:25px;font-weight:700;line-height:1.45}.lg1 .x b{color:${NAVY};font-weight:900;background:linear-gradient(transparent 62%,#F0D98A 62%)}
.note{position:absolute;background:${NAVY};color:#fff;font-size:22px;font-weight:700;padding:8px 14px;border-radius:6px;z-index:5;line-height:1.35;box-shadow:0 4px 10px #0003}
.note b{color:${GOLD}}
`;
const pin = (n, sel) => `<div class="pin" data-at="${sel}">${n}</div>`;
const legend = xs => `<div class="leg" style="grid-template-columns:repeat(${xs.length},1fr)">${xs.map((x, k) => `<div class="lg1"><span class="n">${k + 1}</span><span class="x">${x}</span></div>`).join('')}</div>`;
const note = (html, x, y, w) => `<div class="note" style="left:${x}px;top:${y}px;${w ? `width:${w}px` : ''}">${html}</div>`;
const cap = (ic, t) => `<div class="cap">${icon(ic, GOLD, '34px', 2.4)}<span>${t}</span><span class="tag">画面イメージ（データは架空）</span></div>`;

// ① 応募者への連絡アプリ：ホーム（今日のピックアップ）
const people = [
  ['未接触', '堺市北区', '24', '今日 9:12', 8], ['未接触', '大阪市淀川区', '31', '今日 8:47', 8], ['再応募', '吹田市', '27', '今日 8:30', 7],
  ['送信済', '豊中市', '45', '昨日 18:05', 8], ['回答あり', '東大阪市', '38', '昨日 15:22', 6], ['送信済', '堺市堺区', '52', '昨日 11:40', 8],
];
const chip = s => ({ '未接触': `background:#FDECEA;color:#B3261E`, '再応募': `background:#FFF4DC;color:#7A5C12`, '送信済': `background:#E8F0FF;color:${BLUE}`, '回答あり': `background:#E3F6EC;color:#007A55` }[s]);
const jobs = [['介護スタッフ', '堺市北区', '0.8km', '1,450円'], ['倉庫内軽作業', '堺市北区', '1.6km', '1,300円'], ['介護スタッフ（夜勤）', '堺市東区', '2.9km', '1,600円'], ['看護助手', '堺市堺区', '3.4km', '1,400円'], ['調理補助', '松原市', '4.1km', '1,250円']];
const s1 = `${cap('send', '① 応募者への連絡アプリ：今日のピックアップ')}
<div class="win"><div class="bar"><i></i><i></i><i></i></div>
<div style="flex:1;display:flex;min-height:0">
<div style="width:190px;background:${NAVY};color:#fff;padding:22px 16px;display:flex;flex-direction:column;gap:18px;font-size:21px;font-weight:700">
${[['house', 'ホーム', 1], ['users', '応募者'], ['briefcase', '案件'], ['send', '配信履歴'], ['settings', '設定']].map(([i, t, a]) => `<div style="display:flex;gap:10px;align-items:center;${a ? `color:${GOLD}` : 'color:#CBD5E1'}">${icon(i, a ? GOLD : '#CBD5E1', '24px')}${t}</div>`).join('')}</div>
<div style="flex:1;padding:20px 22px;display:flex;flex-direction:column;gap:14px;min-width:0">
<div style="display:flex;align-items:center;gap:12px"><div style="font-size:28px;font-weight:900">今日のピックアップ</div>
<div data-p="P2" style="display:flex;gap:8px;margin-left:12px">${['大阪南部', '大阪北部', '京都', '兵庫'].map((a, k) => `<span style="font-size:18px;font-weight:700;padding:4px 12px;border-radius:20px;${k ? `background:#F1F3F7;color:${SUB}` : `background:${NAVY};color:#fff`}">${a}</span>`).join('')}</div>
<div style="margin-left:auto;display:flex;gap:8px"><span data-p="P1" style="background:${NAVY};color:#fff;font-size:18px;font-weight:700;padding:8px 14px;border-radius:6px;display:flex;gap:6px;align-items:center">${icon('upload', '#fff', '20px')}CSV取り込み</span></div></div>
<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px">${[['本日の応募', '42'], ['未接触', '17'], ['送信済み', '186'], ['回答あり', '23']].map(([t, v], k) => `<div style="border:1px solid ${LINE};border-top:4px solid ${k === 1 ? '#B3261E' : NAVY};padding:8px 12px"><div style="font-size:17px;color:${SUB};font-weight:700">${t}</div><div style="font-size:32px;font-weight:900">${v}<span style="font-size:17px;color:${SUB}"> 件</span></div></div>`).join('')}</div>
<div style="display:flex;gap:14px;flex:1;min-height:0">
<div style="flex:1.35;border:1px solid ${LINE};display:flex;flex-direction:column">
<div style="display:grid;grid-template-columns:1.1fr .9fr 1.2fr .5fr .9fr;gap:6px;padding:8px 12px;background:#F5F6F8;font-size:16px;font-weight:700;color:${SUB}"><span>氏名</span><span>状態</span><span>住所</span><span>年齢</span><span>応募</span></div>
${people.slice(0, 5).map(([st, ad, ag, dt], k) => `<div style="display:grid;grid-template-columns:1.1fr .9fr 1.2fr .5fr .9fr;gap:6px;padding:11px 12px;border-top:1px solid ${LINE};font-size:18px;align-items:center;${k === 0 ? 'background:#FFFBEA' : ''}"><span class="blur" style="font-weight:700">山田 花子</span><span style="font-size:15px;font-weight:700;padding:2px 8px;border-radius:4px;text-align:center;${chip(st)}">${st}</span><span>${ad}</span><span>${ag}</span><span style="font-size:16px;color:${SUB}">${dt}</span></div>`).join('')}</div>
<div style="flex:1;border:1px solid ${LINE};display:flex;flex-direction:column">
<div style="padding:8px 12px;background:#F5F6F8;font-size:17px;font-weight:900;display:flex;justify-content:space-between"><span data-p="P3">おすすめ案件（近い順）</span><span style="color:${SUB}">8件</span></div>
${jobs.slice(0, 4).map(([t, a, d, p]) => `<div style="padding:8px 12px;border-top:1px solid ${LINE}"><div style="font-size:18px;font-weight:900">${t}</div><div style="font-size:15px;color:${SUB};display:flex;gap:10px"><span>${a}</span><span style="color:${BLUE};font-weight:700">${d}</span><span>時給${p}</span></div></div>`).join('')}
<div data-p="P4" style="margin-top:auto;padding:10px;display:flex;gap:8px"><span style="flex:1;text-align:center;background:${GOLD};font-weight:900;font-size:19px;padding:9px;border-radius:6px">SMSで送る</span><span style="flex:1;text-align:center;background:${NAVY};color:#fff;font-weight:900;font-size:19px;padding:9px;border-radius:6px">メールで送る</span></div></div>
</div></div></div></div>
${pin(1, 'P1')}${pin(2, 'P2')}${pin(3, 'P3')}${pin(4, 'P4')}
${legend(['CSVを入れるだけで一覧に反映。<b>再応募は自動でまとめて上へ</b>', 'その日に連絡すべき人を<b>エリアごとに自動で並べる</b>', '住所から<b>近い順・新しい順</b>に直近3か月の案件を最大8件', 'ボタン一つで<b>案件つきのSMS・メール</b>を送信'])}`;

// ② LINE リッチメニュー（3画面）
const phone = (title, inner) => `<div style="width:330px;height:640px;background:#111;border-radius:42px;padding:14px;box-shadow:0 10px 30px #0004"><div style="width:100%;height:100%;background:#fff;border-radius:30px;overflow:hidden;display:flex;flex-direction:column">
<div style="height:64px;background:${NAVY};color:#fff;display:flex;align-items:center;justify-content:center;font-size:21px;font-weight:900">${title}</div>${inner}</div></div>`;
const tile = (ic, t, c = NAVY) => `<div style="display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;border:1px solid #fff3;color:#fff;font-size:18px;font-weight:900;text-align:center;line-height:1.25;background:${c}">${icon(ic, GOLD, '38px', 2.2)}<span>${t}</span></div>`;
const menu = `<div style="flex:1;background:#E8ECF1;padding:14px;display:flex;flex-direction:column;gap:10px;justify-content:flex-end">
<div style="align-self:flex-start;background:#fff;border-radius:14px;padding:10px 12px;font-size:16px;max-width:85%">ご登録ありがとうございます。下のメニューからどうぞ。</div></div>
<div style="height:300px;display:grid;grid-template-columns:1fr 1fr 1fr;grid-template-rows:1fr 1fr">${tile('map-pin', 'エリアで<br>探す')}${tile('briefcase', 'お仕事に<br>エントリー')}${tile('search', '次の仕事を<br>相談')}${tile('life-buoy', '困りごと<br>相談(SOS)', '#2A3658')}${tile('calendar-x', '欠勤の<br>連絡', '#2A3658')}${tile('messages-square', '担当者に<br>連絡', '#2A3658')}</div>`;
const area = `<div style="flex:1;padding:16px;display:flex;flex-direction:column;gap:12px;background:#F5F6F8">
<div style="font-size:19px;font-weight:900">エリアを選んでください</div>
${['大阪市内', '堺・南大阪', '北摂', '京都', '神戸・阪神'].map((a, k) => `<div style="background:#fff;border:2px solid ${k === 1 ? GOLD : LINE};border-radius:10px;padding:12px 14px;font-size:19px;font-weight:700;display:flex;justify-content:space-between">${a}<span style="color:${SUB};font-size:16px">${[38, 24, 19, 15, 21][k]}件</span></div>`).join('')}</div>`;
const done = `<div style="flex:1;padding:16px;display:flex;flex-direction:column;gap:12px;background:#F5F6F8">
<div style="background:#fff;border-radius:10px;padding:14px;border-left:5px solid ${NAVY}"><div style="font-size:19px;font-weight:900">介護スタッフ</div><div style="font-size:16px;color:${SUB}">堺市北区｜時給1,450円｜週3日〜</div></div>
<div style="background:${GREEN};color:#fff;border-radius:10px;padding:14px;text-align:center;font-size:21px;font-weight:900">この案件にエントリー</div>
<div style="background:#E3F6EC;border-radius:10px;padding:14px;font-size:17px;line-height:1.5;color:#00553B;font-weight:700;display:flex;gap:8px">${icon('badge-check', '#007A55', '26px')}<span>エントリーを受け付けました。担当者からご連絡します。</span></div>
<div style="margin-top:auto;background:#FFF4DC;border-radius:10px;padding:12px;font-size:16px;font-weight:700;color:#7A5C12;display:flex;gap:8px">${icon('bell-ring', '#7A5C12', '24px')}<span>担当者には通知が届きます</span></div></div>`;
const s2 = `${cap('message-circle', '② LINE公式アカウントのリッチメニュー')}
<div style="position:absolute;left:0;right:0;top:120px;display:flex;justify-content:center;gap:56px">${phone('◯◯スタッフ', menu)}${phone('エリアで探す', area)}${phone('エントリー', done)}</div>
<div style="position:absolute;left:0;right:0;top:808px;display:flex;justify-content:center;gap:56px;font-size:23px;font-weight:900;color:${NAVY}">${['メニュー', '→ エリアを選ぶ', '→ その場でエントリー'].map(t => `<div style="width:330px;text-align:center">${t}</div>`).join('')}</div>
<div style="position:absolute;left:60px;right:60px;top:866px;display:grid;grid-template-columns:repeat(3,1fr);gap:16px">
${[['users', '求職者', 'エリアを選んで、その場でエントリー'], ['life-buoy', '働いているスタッフ', 'SOS相談・欠勤連絡をLINEから'], ['bell-ring', '担当者', '連絡が来たら通知。次の仕事が必要な人にアラート']].map(([i, t, d]) => `<div style="background:#fff;border-top:4px solid ${NAVY};padding:10px 14px;display:flex;gap:10px;align-items:center">${icon(i, NAVY, '30px')}<div><div style="font-size:19px;font-weight:900">${t}</div><div style="font-size:16px;color:${SUB};line-height:1.35">${d}</div></div></div>`).join('')}</div>`;

// ③ 宛名入りメール一括送信
const fac = [['介護老人保健施設', '堺市北区'], ['特別養護老人ホーム', '堺市中区'], ['病院', '堺市堺区'], ['デイサービス', '堺市東区'], ['グループホーム', '堺市西区'], ['特別養護老人ホーム', '堺市南区'], ['病院', '堺市北区']];
const s3 = `${cap('mail', '③ 施設への営業メールを宛名入りで一括送信')}
<div class="win"><div class="bar"><i></i><i></i><i></i></div>
<div style="flex:1;display:flex;min-height:0">
<div style="flex:1.05;padding:18px 20px;display:flex;flex-direction:column;gap:12px;border-right:1px solid ${LINE}">
<div style="font-size:25px;font-weight:900;display:flex;gap:8px;align-items:center">${icon('sheet', '#007A55', '30px')}施設リスト</div>
<div data-p="Q1" style="display:flex;gap:8px">${['府県：大阪府', '市町村：堺市', '種別：すべて'].map(t => `<span style="border:2px solid ${NAVY};font-size:17px;font-weight:700;padding:4px 10px;border-radius:6px">${t} ▾</span>`).join('')}</div>
<div style="border:1px solid ${LINE}">
<div style="display:grid;grid-template-columns:34px 1.6fr 1fr 1.4fr;gap:6px;padding:7px 10px;background:#F5F6F8;font-size:16px;font-weight:700;color:${SUB}"><span></span><span>施設名・種別</span><span>市区</span><span>メール</span></div>
${fac.slice(0, 5).map(([t, c], k) => `<div style="display:grid;grid-template-columns:34px 1.6fr 1fr 1.4fr;gap:6px;padding:9px 10px;border-top:1px solid ${LINE};font-size:17px;align-items:center"><span style="width:22px;height:22px;border-radius:4px;${k === 4 ? `border:2px solid ${LINE}` : `background:${NAVY}`};display:flex;align-items:center;justify-content:center">${k === 4 ? '' : icon('check', '#fff', '16px', 3)}</span><span><span class="blur" style="font-weight:700">さくら苑</span><br><span style="font-size:14px;color:${SUB}">${t}</span></span><span>${c}</span><span class="blur">info@example.jp</span></div>`).join('')}</div>
<div style="margin-top:auto;background:${GOLD};font-size:21px;font-weight:900;text-align:center;padding:12px;border-radius:6px">選択した 128 件に送信</div></div>
<div style="flex:1;padding:18px 20px;display:flex;flex-direction:column;gap:10px;background:#FAFBFC">
<div style="font-size:25px;font-weight:900;display:flex;gap:8px;align-items:center">${icon('eye', NAVY, '30px')}送信プレビュー（1通目）</div>
<div style="background:#fff;border:1px solid ${LINE};padding:14px 16px;display:flex;flex-direction:column;gap:10px;font-size:19px;line-height:1.6;flex:1">
<div><span style="color:${SUB}">件名：</span><b>介護職員の採用についてのご提案</b></div>
<div style="border-top:1px solid ${LINE};padding-top:8px"><span data-p="Q2" style="background:#FFF4DC;font-weight:900;padding:0 4px">さくら苑 採用ご担当者様</span></div>
<div>突然のご連絡失礼いたします。人材派遣の◯◯でございます。貴施設の人員体制について、派遣・紹介の両面からお手伝いできればと思いご連絡しました。</div>
<div>詳しくは添付の資料をご覧ください。</div>
<div data-p="Q3" style="display:flex;gap:8px;align-items:center;border:1px solid ${LINE};padding:6px 10px;width:max-content;font-weight:700">${icon('file-text', '#B3261E', '24px')}会社案内.pdf</div>
<div data-p="Q4" style="margin-top:auto;border-top:1px dashed ${LINE};padding-top:8px;font-size:15px;color:${SUB}">送信者：株式会社◯◯（住所・電話）<br>今後の案内が不要な方は、このメールに「配信停止」とご返信ください。</div></div></div>
</div></div>
${pin(1, 'Q1')}${pin(2, 'Q2')}${pin(3, 'Q3')}${pin(4, 'Q4')}
${legend(['府県・市町村で<b>絞り込んで選ぶ</b>（最大1,500件）', '<b>1通ずつ施設名を差し込む</b>から一斉送信っぽくない', '会社案内などの<b>PDFを添付</b>したまま送れる', '送信者名と<b>配信停止の方法</b>を必ず記載（特定電子メール法）'])}`;

// ④ タスクボード
const cols = [['依頼', [['求人票の作成（介護・堺）', 'auto'], ['新規施設への訪問日調整', 'auto'], ['派遣先からの増員依頼', 'auto']]], ['対応中', [['欠勤の代わりの手配', 'alert'], ['応募者フォロー 17件', 'auto']]], ['確認待ち', [['営業メール文面のチェック', ''], ['契約書の確認', '']]], ['完了', [['請求書の送付', ''], ['新任スタッフの入職案内', ''], ['シフト表の共有', '']]]];
const s4 = `${cap('kanban', '④ タスクボードの自動化')}
<div class="win"><div class="bar"><i></i><i></i><i></i></div>
<div style="flex:1;padding:20px;display:grid;grid-template-columns:repeat(4,1fr);gap:14px;background:#F5F6F8">
${cols.map(([c, cards]) => `<div style="display:flex;flex-direction:column;gap:12px"><div data-p="${c === '対応中' ? 'R2' : ''}" style="font-size:23px;font-weight:900;color:${NAVY};border-bottom:4px solid ${NAVY};padding-bottom:6px;display:flex;justify-content:space-between">${c}<span style="color:${SUB}">${cards.length}</span></div>
${cards.map(([t, k]) => `<div style="background:#fff;border:1px solid ${LINE};padding:14px;display:flex;flex-direction:column;gap:10px"><div style="font-size:22px;font-weight:900;line-height:1.35">${t}</div>
<div style="display:flex;gap:8px;align-items:center;font-size:15px;color:${SUB}"><span class="blur" style="width:28px;height:28px;border-radius:50%;background:#8FA3BF;display:inline-block"></span><span class="blur">担当 佐藤</span>
${k === 'auto' ? `<span data-p="${t.startsWith('求人票') ? 'R1' : ''}" style="margin-left:auto;background:#E8F0FF;color:${BLUE};font-weight:700;padding:1px 8px;border-radius:4px;display:flex;gap:4px;align-items:center">${icon('bot', BLUE, '16px')}自動登録</span>` : ''}${k === 'alert' ? `<span style="margin-left:auto;background:#FDECEA;color:#B3261E;font-weight:700;padding:1px 8px;border-radius:4px">期限 今日</span>` : ''}</div></div>`).join('')}</div>`).join('')}
</div></div>
${pin(1, 'R1')}${pin(2, 'R2')}
${legend(['依頼が来たら<b>自動でカードを登録</b>。書き込む手間がない', '進み具合も自動で更新。<b>誰が何を抱えているか</b>がいつも最新'])}`;

// ⑤ Slack 要点まとめ
const s5 = `${cap('message-square-text', '⑤ Slackの要点まとめ')}
<div class="win"><div class="bar"><i></i><i></i><i></i></div>
<div style="flex:1;display:flex;min-height:0">
<div style="width:250px;background:#3F0E40;color:#E9DCEB;padding:20px 16px;display:flex;flex-direction:column;gap:12px;font-size:20px">
<div style="font-weight:900;color:#fff;font-size:22px">ワークスペース</div>${['# 営業', '# 採用', '# 現場連絡', '# 全体'].map(c => `<div>${c}</div>`).join('')}<div style="background:#1164A3;color:#fff;font-weight:900;padding:4px 8px;border-radius:4px;margin-left:-8px">要点まとめ</div></div>
<div style="flex:1;padding:22px 26px;display:flex;gap:14px">
<div style="width:54px;height:54px;border-radius:10px;background:${NAVY};display:flex;align-items:center;justify-content:center">${icon('bot', GOLD, '34px')}</div>
<div style="flex:1;display:flex;flex-direction:column;gap:12px"><div style="font-size:20px"><b>要点まとめbot</b> <span style="color:${SUB};font-size:17px">アプリ</span></div>
<div style="font-size:22px;font-weight:900">#営業・#採用・#現場連絡 の要点（昨日分）</div>
${[['circle-check', '決まったこと', ['堺エリアの施設向け提案資料は新版を使う', '来週から応募者への初回連絡は当日中に統一']], ['list-todo', 'やること', ['欠勤が出た案件の代わりの手配', '回答があった応募者23件へ面談日程の連絡']], ['circle-help', '確認待ち', ['新規施設の単価表（営業から回答待ち）']]].map(([i, t, xs]) => `<div style="border-left:5px solid ${NAVY};background:#F5F6F8;padding:12px 16px"><div style="font-size:21px;font-weight:900;display:flex;gap:8px;align-items:center;color:${NAVY}">${icon(i, NAVY, '26px')}${t}</div>${xs.map(x => `<div style="font-size:22px;line-height:1.55;margin-top:4px">・${x}</div>`).join('')}</div>`).join('')}
<div style="font-size:17px;color:${SUB}">元のスレッド：12件 ／ 読む時間の目安：1分</div></div></div></div></div>
${legend(['流れの速いやりとりから<b>決まったこと・やることだけ</b>を抜き出す', '全部のスレッドを追わなくても<b>短時間で確認</b>できる'])}`;

(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
  const files = [];
  for (const [n, html] of [['screen1_app', s1], ['screen2_line', s2], ['screen3_mail', s3], ['screen4_board', s4], ['screen5_slack', s5]]) {
    await pg.setContent(`<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8"><style>${BASE}</style></head><body>${html}</body></html>`);
    await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(300);
    await pg.evaluate(() => { for (const p of document.querySelectorAll('.pin')) { const t = document.querySelector(`[data-p="${p.dataset.at}"]`); if (!t) continue;
      const r = t.getBoundingClientRect(); p.style.left = Math.min(r.right + 6, 1170) + 'px'; p.style.top = Math.max(r.top - 8, 120) + 'px'; } });
    const f = path.join(out, n + '.png'); await pg.screenshot({ path: f }); files.push(f);
  }
  await b.close(); console.log(files.join('\n'));
})();
