// Consulting-style exhibits for the article: E1 = 作ったもの一覧, E2 = 業界別の転用マップ. Usage: node exhibits.js <outDir>
const { chromium } = require('playwright');
const path = require('path');
const { icon } = require('../../src/icons');
const out = process.argv[2] || __dirname;
const NAVY = '#1F2A44', GOLD = '#D4AF37', GOLD_TXT = '#7A5C12', INK = '#1A1A1A', SUB = '#444B55', MUTED = '#5F6B76', LINE = '#E2E5EA', CARD = '#F5F6F8';
const W = 1080, H = 1350;
const CSS = `@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@500;700;900&display=swap');
*{margin:0;padding:0;box-sizing:border-box}body{width:${W}px;height:${H}px;font-family:'Noto Sans JP',sans-serif;color:${INK};background:#fff;word-break:auto-phrase;overflow:hidden}
.page{height:100%;border-top:14px solid ${NAVY};padding:34px 48px 0;display:flex;flex-direction:column;gap:16px}
.trk{display:flex;justify-content:space-between;font-size:26px;font-weight:700;color:${MUTED}}.trk .ex{color:${NAVY};border:2px solid ${NAVY};padding:0 12px}
.hdr{border-bottom:4px solid ${NAVY};padding-bottom:12px;font-size:46px;font-weight:900;line-height:1.3;color:${NAVY};text-wrap:balance}
.sub{font-size:28px;font-weight:900}.sub span{color:${MUTED};font-weight:700}
.ic{display:block;flex-shrink:0}
.note{background:#F1F3F7;border-left:10px solid ${GOLD};padding:12px 18px;font-size:30px;font-weight:900;color:${NAVY};display:flex;gap:16px;align-items:center;line-height:1.4}
.note .nl{background:${NAVY};color:#fff;font-size:26px;padding:2px 12px;flex-shrink:0}
.foot{margin-top:auto;height:62px;border-top:1px solid ${LINE};display:flex;justify-content:space-between;align-items:center;font-size:22px;color:${MUTED}}.foot b{color:${NAVY}}`;
const frame = (no, title, sub, inner, note, src) => `<div class="page"><div class="trk"><span>AI×業務改革</span><span class="ex">図表${no}</span></div>
<div class="hdr">${title}</div><div class="sub">${sub}</div>${inner}<div class="note"><span class="nl">示唆</span><span>${note}</span></div>
<div class="foot"><span>出典：${src}</span><b>NAGI CAREER｜転職を数字で解説</b></div></div>`;

const tools = [
  ['send', '①', '応募者への一括連絡アプリ', '応募後の連絡が遅れ「未接触」のまま流れる', 'スプレッドシート＋GAS＋SMS・Gmail', '1日1,000通'],
  ['message-circle', '②', 'LINEリッチメニュー', 'スタッフの「辞めたい」「休みます」に気づくのが遅れる', 'LINE公式アカウント＋通知', '連絡の窓口を一本化'],
  ['mail', '③', '宛名入り営業メール', '新規開拓に手が回らない', 'オープンデータ＋GAS＋Gmail', '7,500件で反響3.1%'],
  ['kanban', '④', 'タスクボードの自動化', '誰が何を抱えているか見えない', 'タスクボード＋自動登録', '手での更新が不要'],
  ['message-square-text', '⑤', 'Slackの要点まとめ', '流れるやりとりで決定事項を見落とす', 'Slack＋AIの要約', '決定・やることだけ読む'],
];
const E1 = frame(1, '5つの仕組みは、それぞれ別の「取りこぼし」をふさぐ', '作ったもの一覧 <span>（取りこぼし／仕組み／結果・効果）</span>',
  `<div style="flex:1;display:flex;flex-direction:column;gap:12px;min-height:0">${tools.map(([ic, n, name, loss, how, res], k) => `
<div style="flex:1;display:grid;grid-template-columns:96px 1fr;gap:16px;align-items:center;background:${CARD};box-shadow:inset 0 0 0 1px ${LINE};padding:10px 16px;border-left:8px solid ${k === 0 ? GOLD : NAVY}">
<div style="width:96px;height:96px;background:${NAVY};display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;color:#fff;font-size:26px;font-weight:900">${icon(ic, GOLD, '46px', 2.2)}${n}</div>
<div style="display:flex;flex-direction:column;gap:4px;min-width:0">
<div style="display:flex;justify-content:space-between;align-items:baseline;gap:12px"><span style="font-size:36px;font-weight:900">${name}</span><span style="font-size:30px;font-weight:900;color:${GOLD_TXT};white-space:nowrap">${res}</span></div>
<div style="font-size:28px;font-weight:700;color:${SUB};line-height:1.35"><span style="color:#B3261E">取りこぼし</span>　${loss}</div>
<div style="font-size:28px;font-weight:700;color:${SUB};line-height:1.35"><span style="color:${NAVY}">仕組み</span>　${how}</div></div></div>`).join('')}</div>`,
  '道具はほぼ無料。先に「どこで取りこぼすか」を決めた', 'ナギ（自社運用・配信実績）');

const inds = [
  ['building-2', '不動産仲介', '●○○○○', '問い合わせに合う物件を自動提案'],
  ['scissors', 'サロン・クリニック', '○●–○○', 'LINE予約と休眠客へのお知らせ'],
  ['utensils', '飲食・小売の採用', '●●–○○', '応募者へ当日中に初回連絡'],
  ['scale', '士業（税理士など）', '○○●●○', '書類回収の案内を宛名入りで'],
  ['factory', 'BtoB営業', '○–●○●', '会社名入りの提案メール＋PDF'],
  ['graduation-cap', '塾・スクール', '●●○○○', '体験申込者への自動フォロー'],
  ['heart-pulse', '介護・医療の採用', '●●–●○', '応募者連絡と欠勤連絡の窓口'],
];
const mark = c => c === '●' ? `<span style="display:inline-block;width:40px;height:40px;border-radius:50%;background:${NAVY}"></span>` : c === '○' ? `<span style="display:inline-block;width:36px;height:36px;border-radius:50%;border:5px solid #8FA3BF"></span>` : `<span style="color:#B8C2CF;font-size:30px;font-weight:900">–</span>`;
const E2 = frame(6, '7業界すべてに、そのまま使える仕組みが1つ以上ある', '業界別の転用マップ <span>（●そのまま使える ○少し変えれば使える）</span>',
  `<div style="flex:1;display:flex;flex-direction:column;min-height:0">
<div style="display:grid;grid-template-columns:300px repeat(5,70px) 1fr;align-items:center;padding:0 0 8px;border-bottom:3px solid ${INK};font-size:28px;font-weight:900;color:${NAVY};text-align:center">
<span style="text-align:left">業界</span><span>①</span><span>②</span><span>③</span><span>④</span><span>⑤</span><span style="text-align:left;padding-left:12px">最初に作るなら</span></div>
${inds.map(([ic, n, m, first], k) => `<div style="flex:1;display:grid;grid-template-columns:300px repeat(5,70px) 1fr;align-items:center;border-bottom:1px solid ${LINE};${k % 2 ? `background:${CARD}` : ''}">
<span style="display:flex;gap:10px;align-items:center;font-size:30px;font-weight:900;padding-left:6px">${icon(ic, NAVY, '36px')}${n}</span>
${[...m].map(c => `<span style="text-align:center">${mark(c)}</span>`).join('')}
<span style="font-size:27px;font-weight:700;color:${SUB};line-height:1.35;padding-left:12px">${first}</span></div>`).join('')}
<div style="display:flex;gap:18px;font-size:24px;color:${MUTED};font-weight:700;padding-top:10px;flex-wrap:wrap"><span>①連絡アプリ</span><span>②LINE</span><span>③宛名入りメール</span><span>④タスクボード</span><span>⑤Slackまとめ</span></div></div>`,
  '最初の1本は「一番取りこぼしている所」から作る', 'ナギ（試案）');

(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: W, height: H } });
  for (const [n, html] of [['exhibit1_list', E1], ['exhibit2_map', E2]]) {
    await pg.setContent(`<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8"><style>${CSS}</style></head><body>${html}</body></html>`);
    await pg.evaluate(() => document.fonts.ready); await pg.waitForTimeout(300);
    const over = await pg.evaluate(() => document.body.scrollHeight > 1350 || [...document.querySelectorAll('.page *')].some(e => e.scrollWidth > e.clientWidth + 3 && getComputedStyle(e).overflow !== 'visible'));
    if (over) console.log('WARN overflow in ' + n);
    await pg.screenshot({ path: path.join(out, n + '.png') });
  }
  await b.close(); console.log('ok');
})();
