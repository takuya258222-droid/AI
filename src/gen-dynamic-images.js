// gen-dynamic-images.js — cover + dense infographic section images for note articles
// Usage: node gen-dynamic-images.js <article.json> <output-dir>
//
// Input (article JSON):
//   series: "career-stories" | "ai-career" | "industry-news"   (picks the accent colour and label)
//   cover:  { main: "主コピー8〜16字（\nで改行可）", em: "main内の強調語（数字）", sub: "補足20字以内" }
//   visuals[i] = { type, lead (= action title, the message), chartTitle?, unit?, note (示唆), source, icon?, items:[{t,v,n,d,best,icon}], ... }
//     charts:   column (縦棒: items[{t,n,v?,best}], ref{n,label}) | line (labels[], series[{label,values[]}], mark[], zero)
//               stack (100%積み上げ: labels[], items[{t,values[]}]) | waterfall (items[{t,n}] + {t,total:true})
//     diagrams: bars | grid | list | flow | compare | number | timeline | matrix
//     compare: left/right = {label, items}; number: big, caption; matrix: x/y = {label, lo, hi}
// Look: consulting exhibit (tracker + 図表n, action title, rule, chart title, body, 示唆, 出典).
// Without visuals, content is extracted from the body. Rules: docs/note-posting-rules.md
// (spec source: reports/note伸びるアカウントと画像制作.md, 実装仕様).

const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const { icon, iconFor, SERIES_ICON } = require('./icons');
const sleep = ms => new Promise(r => setTimeout(r, ms));

const articlePath = process.argv[2];
const outputDir = process.argv[3] || "/home/user/AI/images";
if (!articlePath || !fs.existsSync(articlePath)) { console.error("Usage: node gen-dynamic-images.js <article.json> <output-dir>"); process.exit(1); }

let art = JSON.parse(fs.readFileSync(articlePath, "utf8"));
fs.mkdirSync(outputDir, { recursive: true });

if (art.body) {
  const extracted = art.body.split('\n').filter(l => l.startsWith('■')).map(l => l.replace(/^■\s*/, ''));
  if (extracted.length > 0) {
    art.sections = extracted.slice(0, 12);
    console.log(`  Extracted ${art.sections.length} sections`);
  }
}

// ---------- design tokens ----------
const W = 1080, H = 1350;
const NAVY = '#1F2A44', INK = '#1A1A1A', SUB = '#444B55', MUTED = '#5F6B76';
const GOLD_TXT = '#7A5C12', GOLD_FILL = '#D4AF37', CARD = '#F5F6F8', LINE = '#E2E5EA';
const CMP_L = '#005AFF', CMP_R = '#F6AA00';            // colour-blind safe pair (no red × green)
const PAL = ['#1F2A44', '#005AFF', '#007A55', '#A65200', '#7A5C12', '#7B3FA0']; // all ≥4.5:1 on #F5F6F8
const BRAND = 'NAGI CAREER｜転職を数字で解説';

// Minimum on-image sizes. A 1080px image shows at ~0.34-0.37× on a phone, so 32px ≈ 11-12pt (Apple's floor).
const MIN_TEXT = 32, MIN_TITLE = 36;
const MIN_ITEMS = { column: 3, line: 99, stack: 2, waterfall: 99, bars: 3, grid: 4, list: 3, flow: 3, timeline: 3, compare: 2, number: 0, matrix: 4 };

const SERIES = {
  'career-stories': { label: '転職ケーススタディ', accent: '#E8D48B' },
  'ai-career':      { label: 'AI×キャリア',       accent: '#22D3EE' },
  'industry-news':  { label: '業界研究',           accent: '#FFB86B' },
};

const ic = (it, color, size = '1em') => it.icon === '' ? '' : icon(it.icon || iconFor(it.t, iconFor(it.d, 'circle-dot')), color, size);

function esc(s) { return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }

// ---------- fallback extraction from body ----------
function sectionLines(body, secTitle) {
  const out = []; let inside = false;
  for (const l of body.split('\n')) {
    if (l.startsWith('■')) { if (inside) break; inside = l.includes(secTitle.substring(0, 8)); continue; }
    if (inside && l.trim()) out.push(l.trim());
  }
  return out;
}

function extractItems(body, secTitle) {
  const lines = sectionLines(body || '', secTitle);
  const items = [];
  for (const line of lines) {
    const m = line.match(/^(?:▶\s*|「)([^」]{2,30})」?(.*)$/);
    if (m && items.length < 5) {
      const t = m[1].replace(/\*\*/g, '');
      const v = (t.match(/[0-9０-９][0-9,，.]*\s*(万円|億円|兆円|%|％|倍|人|件|年)/) || [])[0] || '';
      items.push({ t, v, d: '' });
    }
  }
  if (items.length < 3) {
    for (const line of lines) {
      for (const s of line.replace(/\*\*/g, '').split('。').map(x => x.trim()).filter(x => x.length >= 8 && x.length <= 40)) {
        if (items.length >= 5) break;
        const v = (s.match(/[0-9][0-9,.]*\s*(万円|億円|兆円|%|％|倍|人|件)/) || [])[0] || '';
        items.push({ t: s.length > 20 ? s.split('、')[0] : s, v, d: s.length > 20 ? s : '' });
      }
    }
  }
  return items.slice(0, 5);
}

function pickType(sec, items, idx) {
  if (/vs|VS|比較|違い|伸び.*縮|メリット.*デメリット|Before|After/.test(sec)) return 'compare';
  if (/ステップ|手順|やり方|方法|ロードマップ|流れ/.test(sec)) return 'flow';
  if (items.filter(i => i.v).length >= 3 || /ランキング|TOP|年収|データ/.test(sec)) return 'bars';
  if (/共通点|失敗|注意|チェック|理由/.test(sec)) return 'list';
  return ['grid', 'list', 'flow'][idx % 3];
}

function splitCompare(items) {
  const h = Math.ceil(items.length / 2);
  return { left: { label: 'BEFORE', items: items.slice(0, h) }, right: { label: 'AFTER', items: items.slice(h) } };
}

// Numbers big, units small: "+80万円" -> <b>+80</b><span class=u>万円</span>
function bigNum(s) {
  return esc(s).split(/([+\-−±]?[0-9０-９][0-9０-９,，.／/]*)/).filter(Boolean)
    .map(x => /[0-9０-９]/.test(x) ? `<b>${x}</b>` : `<span class="u">${x}</span>`).join('');
}

// ---------- shared CSS (all text in rem; fit() picks the root size) ----------
const BASE = `@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@500;700;900&display=swap');
*{margin:0;padding:0;box-sizing:border-box}
html{font-size:32px}
body{word-break:auto-phrase;width:${W}px;height:${H}px;background:#fff;font-family:'Noto Sans JP',sans-serif;color:${INK};overflow:hidden}
.page{width:100%;height:100%;padding:40px 56px 0;display:flex;flex-direction:column;gap:.45rem;border-top:14px solid ${NAVY}}
.trk{flex-shrink:0;display:flex;justify-content:space-between;align-items:center;font-size:1rem;font-weight:700;color:${MUTED};line-height:1.3}
.trk .ex{color:${NAVY};border:2px solid ${NAVY};padding:0 .4rem;white-space:nowrap}
.hdr{flex-shrink:0;padding:0 0 .35rem;display:flex;gap:.5rem;align-items:center;border-bottom:4px solid ${NAVY}}
.hdr .hi{flex-shrink:0;width:2.1rem;height:2.1rem;border-radius:4px;background:${NAVY};display:flex;align-items:center;justify-content:center}
.ic{flex-shrink:0;display:block}
.ico{flex-shrink:0;display:flex;align-items:center;justify-content:center;border-radius:50%}
.hdr h2{font-size:1.5rem;font-weight:900;line-height:1.3;color:${NAVY};text-wrap:balance}
.lead{font-size:1.05rem;font-weight:900;color:${INK};flex-shrink:0;line-height:1.4}
.lead .un{color:${MUTED};font-weight:700}
.main{flex:1;min-height:0;display:flex;flex-direction:column;gap:.45rem}
.fit{overflow:hidden;min-height:0}
.note{flex-shrink:0;background:#F1F3F7;color:${NAVY};border-left:.35rem solid ${GOLD_FILL};padding:.35rem .7rem;font-size:1.05rem;font-weight:900;line-height:1.4;display:flex;gap:.6rem;align-items:center}
.note .nl{flex-shrink:0;background:${NAVY};color:#fff;font-size:1rem;padding:.05rem .45rem;line-height:1.4}
.lbl{font-weight:700;font-size:1rem;line-height:1.3;color:${INK}}
.lg{display:flex;flex-wrap:wrap;gap:.2rem .9rem;flex-shrink:0}.lg .lbl{display:flex;align-items:center;gap:.3rem}
.sw{width:.8rem;height:.8rem;flex-shrink:0;display:inline-block}
.t{font-weight:900;line-height:1.3;font-size:1.2rem}
.d{font-weight:500;color:${SUB};line-height:1.45;font-size:1rem}
.v{font-weight:900;color:${GOLD_TXT};white-space:nowrap;font-size:1.5rem;line-height:1.2}
.foot{flex-shrink:0;height:64px;display:flex;align-items:center;justify-content:space-between;gap:24px;border-top:1px solid ${LINE};margin-top:.1rem}
.foot span{font-size:24px;color:${MUTED};font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.foot .acc{font-weight:700;color:${NAVY}}
`;
// Consulting-document look: square corners, hairlines instead of soft cards.
const CONSULT = `.cell,.it,.sb,.side,.ci,.pt,.eb,.qd,.row,.hero,.sn,.lab,.num,.rk{border-radius:3px!important}
.cell,.it,.sb,.ci,.pt,.eb,.qd,.row{box-shadow:inset 0 0 0 1px ${LINE}}`;

// Layout of a consulting exhibit: tracker line, action title (the message = lead), rule, chart title, body,
// "示唆" takeaway, source footnote. Without a lead the section title is the action title.
function frame(title, v, inner) {
  const S = { ...(SERIES[art.series] || { label: '転職・キャリア' }), ...(art.seriesLabel ? { label: art.seriesLabel } : {}) };
  const action = v.lead || title, sub = v.lead ? (v.chartTitle || title) : v.chartTitle;
  return `<style>${BASE}${inner.css}${CONSULT}</style><div class="page">
<div class="trk"><span>${esc(S.label)}</span><span class="ex">図表${v._no || ''}</span></div>
<div class="hdr">${v.icon === '' ? '' : `<div class="hi">${icon(v.icon || iconFor(title), '#fff', '1.3rem', 2.4)}</div>`}<h2>${esc(action)}</h2></div>
${sub ? `<div class="lead">${esc(sub)}${v.unit ? `<span class="un">（${esc(v.unit)}）</span>` : ''}</div>` : ''}
<div class="main">${inner.html}</div>
${v.note ? `<div class="note"><span class="nl">示唆</span><span>${esc(v.note)}</span></div>` : ''}
<div class="foot"><span class="src">${v.source ? '出典：' + esc(v.source) : ''}</span><span class="acc">${BRAND}</span></div>
</div>`;
}

// ---------- templates ----------
function T_bars(title, v) {
  const items = v.items;
  const nums = items.map(i => i.n ?? parseFloat(String(i.v).replace(/[^0-9.]/g, '')));
  const max = Math.max(...nums.filter(n => !isNaN(n)), 1);
  // One line per item: rank | label | bar | value (columns shared by all rows via subgrid, so bar lengths compare),
  // with the description underneath.
  return frame(title, v, {
    css: `.rows{flex:1;display:grid;grid-template-columns:max-content fit-content(38%) minmax(28%,1fr) max-content;grid-auto-rows:1fr;row-gap:.25rem;column-gap:.4rem}
.row{grid-column:1/-1;display:grid;grid-template-columns:subgrid;align-content:center;align-items:center;background:${CARD};border-radius:10px;padding:.2rem .5rem}
.rk{width:1.7rem;height:1.7rem;border-radius:50%;background:${NAVY};color:#fff;font-weight:900;font-size:1rem;display:flex;align-items:center;justify-content:center}
.row.hl .rk{background:${GOLD_FILL};color:${INK}}
.ba{min-width:2rem}
.bf{height:.8rem;border-radius:6px;background:${NAVY}}
.row.hl .bf{background:${GOLD_FILL}}
.row .v{color:${NAVY}}.row.hl .v{color:${GOLD_TXT}}
.row .v{text-align:right}
.row > .t{white-space:nowrap}${items.some(x => String(x.v ?? '').length > 7) ? '\n.row .v{font-size:1.15rem}.rows{grid-template-columns:max-content fit-content(36%) minmax(20%,1fr) max-content!important}' : ''}
.row .d{grid-column:2/-1}`,
    html: `<div class="rows fit">${items.map((it, i) => `<div class="row${(items.some(x => x.best) ? it.best : i === 0) ? ' hl' : ''}">
<div class="rk">${i + 1}</div><div class="t">${esc(it.t)}</div>
<div class="ba"><div class="bf" style="width:${isNaN(nums[i]) ? 10 : Math.max(8, nums[i] / max * 100)}%"></div></div><span class="v">${esc(it.v)}</span>
${it.d ? `<div class="d">${esc(it.d)}</div>` : ''}</div>`).join('')}</div>`
  });
}

function T_grid(title, v) {
  return frame(title, v, {
    css: `.grid{flex:1;display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:1fr;gap:.45rem}
.cell{border-radius:12px;padding:.45rem .55rem;display:flex;flex-direction:column;justify-content:center;gap:.2rem;border-top:.25rem solid;background:${CARD}}
.ch{display:flex;align-items:center;gap:.35rem}
.cell .ico{width:1.9rem;height:1.9rem;margin-left:auto}
.no{font-size:1.2rem;font-weight:900}`,
    html: `<div class="grid fit">${v.items.map((it, i) => `<div class="cell" style="border-color:${it.best ? GOLD_FILL : NAVY}">
<div class="ch"><span class="no" style="color:${NAVY}">${String(i + 1).padStart(2, '0')}</span><span class="t">${esc(it.t)}</span><span class="ico" style="background:#E8ECF2">${ic(it, NAVY, '1.2rem')}</span></div>
${it.v ? `<div class="v" style="color:${it.best ? GOLD_TXT : NAVY}">${esc(it.v)}</div>` : ''}
${it.d ? `<div class="d">${esc(it.d)}</div>` : ''}
</div>`).join('')}</div>`
  });
}

function T_list(title, v) {
  return frame(title, v, {
    css: `.list{flex:1;display:flex;flex-direction:column;gap:.3rem}
.it{flex:1;display:grid;grid-template-columns:1.9rem 1.5rem 1fr auto;gap:.5rem;align-items:center;background:${CARD};border-left:.25rem solid ${NAVY};border-radius:10px;padding:.25rem .6rem}
.num{width:1.9rem;height:1.9rem;border-radius:50%;background:${NAVY};color:#fff;font-weight:900;font-size:1rem;display:flex;align-items:center;justify-content:center}`,
    html: `<div class="list fit">${v.items.map((it, i) => `<div class="it">
<div class="num">${i + 1}</div><div>${ic(it, NAVY, '1.5rem')}</div>
<div><div class="t">${esc(it.t)}</div>${it.d ? `<div class="d">${esc(it.d)}</div>` : ''}</div>
${it.v ? `<div class="v">${esc(it.v)}</div>` : '<div></div>'}
</div>`).join('')}</div>`
  });
}

function T_flow(title, v) {
  return frame(title, v, {
    css: `.flow{flex:1;display:flex;flex-direction:column;gap:.25rem}
.st{flex:1;display:grid;grid-template-columns:3.2rem 1fr;gap:.45rem;align-items:stretch}
.sn{border-radius:10px;background:${NAVY};color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:900;line-height:1.05}
.sn small{font-size:.6rem;letter-spacing:1px}
.sn b{font-size:1.4rem}
.sn .ic{margin-top:.1rem}
.sb{background:${CARD};border-radius:10px;padding:.25rem .6rem;display:grid;grid-template-columns:1fr auto;column-gap:.6rem;align-items:center}`,
    html: `<div class="flow fit">${v.items.map((it, i) => `<div class="st">
<div class="sn"><b>${i + 1}</b>${ic(it, GOLD_FILL, '1.3rem')}</div>
<div class="sb"><div><div class="t">${esc(it.t)}</div>${it.d ? `<div class="d">${esc(it.d)}</div>` : ''}</div>${it.v ? `<div class="v">${esc(it.v)}</div>` : '<div></div>'}</div>
</div>`).join('')}</div>`
  });
}

function T_compare(title, v) {
  const L = v.left || splitCompare(v.items).left;
  const R = v.right || splitCompare(v.items).right;
  const side = (s, cls) => `<div class="side ${cls}"><div class="lab">${s.icon === '' ? '' : icon(s.icon || iconFor(s.label, cls === 'L' ? 'circle-dot' : 'circle-check'), cls === 'L' ? '#fff' : INK, '1.1em', 2.6)}<span>${esc(s.label)}</span></div>
${s.items.map(it => `<div class="ci"><div class="t">${esc(it.t)}</div>${it.v ? `<div class="v">${esc(it.v)}</div>` : ''}${it.d ? `<div class="d">${esc(it.d)}</div>` : ''}</div>`).join('')}</div>`;
  return frame(title, v, {
    css: `.cmp{flex:1;display:grid;grid-template-columns:1fr 1fr;gap:.45rem}
.side{border-radius:12px;padding:.4rem;display:flex;flex-direction:column;gap:.3rem;background:${CARD}}
.lab{font-size:1.2rem;font-weight:900;border-radius:8px;padding:.2rem .6rem;text-align:center;line-height:1.3;display:flex;align-items:center;justify-content:center;gap:.35rem}
.L .lab{background:${NAVY};color:#fff}.R .lab{background:${GOLD_FILL};color:${INK}}
.ci{flex:1;background:#fff;border-radius:8px;padding:.25rem .5rem;display:flex;flex-direction:column;justify-content:center;gap:.05rem}
.L .v{color:${NAVY}}.R .v{color:${GOLD_TXT}}
.ci .t{font-size:1.15rem}.ci .v{font-size:1.3rem}`,
    html: `<div class="cmp fit">${side(L, 'L')}${side(R, 'R')}</div>`
  });
}

function T_number(title, v) {
  return frame(title, v, {
    css: `.num-wrap{flex:1;display:flex;flex-direction:column;gap:.4rem}
.hero{flex:1.4;background:${NAVY};border-radius:16px;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:.4rem .8rem;text-align:center}
.big{color:${GOLD_FILL};font-weight:900;line-height:1.25;white-space:nowrap}
.hero .hico{width:2.6rem;height:2.6rem;border-radius:50%;background:#ffffff1F;display:flex;align-items:center;justify-content:center;margin-bottom:.2rem}
.big b{font-size:5rem}.big .u{font-size:2.6rem}
.cap{color:#fff;font-weight:700;font-size:1.1rem;line-height:1.4;margin-top:.3rem}
.pts{flex:1;display:flex;flex-direction:column;gap:.3rem}
.pt{flex:1;background:${CARD};border-radius:10px;padding:.25rem .6rem;display:flex;flex-direction:column;justify-content:center}`,
    html: `<div class="num-wrap fit"><div class="hero">${v.heroIcon === '' ? '' : `<div class="hico">${icon(v.heroIcon || iconFor((v.caption || '') + title), GOLD_FILL, '1.6rem', 2.4)}</div>`}<div class="big">${bigNum(v.big || v.items[0]?.v || '')}</div>${v.caption ? `<div class="cap">${esc(v.caption)}</div>` : ''}</div>
${v.items.length ? `<div class="pts">${v.items.map(it => `<div class="pt"><div class="t">${esc(it.t)}</div>${it.v ? `<div class="v">${esc(it.v)}</div>` : ''}${it.d ? `<div class="d">${esc(it.d)}</div>` : ''}</div>`).join('')}</div>` : ''}</div>`
  });
}

function T_timeline(title, v) {
  return frame(title, v, {
    css: `.tl{flex:1;display:flex;flex-direction:column}
.ev{flex:1;display:grid;grid-template-columns:max-content 1.2rem 1fr;gap:.4rem;align-items:center}
.yr{font-weight:900;color:${NAVY};font-size:1.05rem;text-align:right;line-height:1.25;white-space:nowrap;min-width:3.2rem}
.ax{align-self:stretch;position:relative}
.ax::before{content:'';position:absolute;left:50%;top:0;bottom:0;width:4px;margin-left:-2px;background:${LINE}}
.ax::after{content:'';position:absolute;left:50%;top:50%;width:.8rem;height:.8rem;margin:-.4rem 0 0 -.4rem;border-radius:50%;background:${NAVY};border:4px solid #fff;box-shadow:0 0 0 3px ${NAVY}}
.ev:last-child .ax::after{background:${GOLD_FILL};box-shadow:0 0 0 3px ${GOLD_FILL}}
.eb{background:${CARD};border-radius:10px;padding:.25rem .6rem;margin:.15rem 0}`,
    html: `<div class="tl fit">${v.items.map(it => `<div class="ev"><div class="yr">${esc(it.v || '')}</div><div class="ax"></div>
<div class="eb"><div class="t">${esc(it.t)}</div>${it.d ? `<div class="d">${esc(it.d)}</div>` : ''}</div></div>`).join('')}</div>`
  });
}

// items in reading order: top-left, top-right, bottom-left, bottom-right. item.best marks the target quadrant.
function T_matrix(title, v) {
  const x = v.x || { label: '', lo: '低', hi: '高' }, y = v.y || { label: '', lo: '低', hi: '高' };
  const q = v.items.slice(0, 4);
  return frame(title, v, {
    css: `.mx{flex:1;display:grid;grid-template-columns:1.6rem 1fr;grid-template-rows:1fr auto;gap:.3rem}
.yl{writing-mode:vertical-rl;font-weight:900;color:${NAVY};font-size:1rem;display:flex;justify-content:space-between;align-items:center;white-space:nowrap}
.xl{grid-column:2;display:flex;justify-content:space-between;font-weight:900;color:${NAVY};font-size:1rem;white-space:nowrap}
.qs{display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:.35rem}
.qd{background:${CARD};border-radius:12px;padding:.4rem .55rem;display:flex;flex-direction:column;justify-content:center;gap:.15rem;border:3px solid transparent}
.qd.best{border-color:${GOLD_FILL};background:#FBF6E3}
.qh{display:flex;align-items:center;gap:.3rem}`,
    html: `<div class="mx fit"><div class="yl"><span>${esc(y.hi)}</span><span>${esc(y.label)}</span><span>${esc(y.lo)}</span></div>
<div class="qs">${q.map(it => `<div class="qd${it.best ? ' best' : ''}"><div class="qh">${it.best ? icon('star', GOLD_TXT, '1.2rem', 2.4) : ic(it, NAVY, '1.2rem')}<div class="t">${esc(it.t)}</div></div>${it.v ? `<div class="v">${esc(it.v)}</div>` : ''}${it.d ? `<div class="d">${esc(it.d)}</div>` : ''}</div>`).join('')}</div>
<div class="xl"><span>${esc(x.lo)}</span><span>${esc(x.label)} →</span><span>${esc(x.hi)}</span></div></div>`
  });
}


// ---------- charts (consulting-style exhibits) ----------
const numOf = it => it.n ?? parseFloat(String(it.v ?? '').replace(/[^0-9.\-]/g, ''));
const fmt = n => Number.isInteger(n) ? n.toLocaleString('en-US') : String(n);
const SER = [NAVY, '#005AFF', '#A65200', MUTED];            // line / legend colours (text-safe on white)
const SEG = [[NAVY, '#fff'], ['#005AFF', '#fff'], ['#8FA3BF', INK], ['#D5DCE6', INK], ['#F0D98A', INK]];
const plotH = k => `calc((100% - 1.9rem) * ${Math.max(0, k).toFixed(4)})`;   // 1.9rem reserved for value labels

// column: vertical bars. items [{t, n, v?, best?}], unit (axis unit), ref {n, label} = dashed reference line
function T_column(title, v) {
  const it = v.items, nums = it.map(numOf), N = it.length;
  const max = Math.max(...nums.filter(x => !isNaN(x)), v.ref?.n || 0, 1);
  const hl = it.some(x => x.best) ? it.map(x => !!x.best) : nums.map(x => x === max);
  return frame(title, v, {
    css: `.ch{flex:1;display:flex;flex-direction:column;gap:.3rem;min-height:0}
.plot{flex:1;min-height:540px;position:relative;display:grid;grid-template-columns:repeat(${N},1fr);grid-template-rows:100%;column-gap:.5rem;border-bottom:3px solid ${INK}}
.col{position:relative}
.bar{position:absolute;left:14%;right:14%;bottom:0;background:#8FA3BF}
.col.hl .bar{background:${NAVY}}
.col .v{position:absolute;left:50%;transform:translateX(-50%);text-align:center;font-size:1.25rem;color:${INK};background:#fff;padding:0 .15rem;z-index:1}
.col.hl .v{color:${NAVY}}
.ref{position:absolute;left:0;right:0;border-top:3px dashed ${GOLD_TXT}}
.lg .rs{width:1.4rem;border-top:3px dashed ${GOLD_TXT}}.lg .rl{color:${GOLD_TXT}}
.xs{display:grid;grid-template-columns:repeat(${N},1fr);column-gap:.5rem;padding-top:.3rem;flex-shrink:0}
.xs .lbl{text-align:center}`,
    html: `<div class="ch fit">${v.ref ? `<div class="lg"><span class="lbl rl"><i class="rs"></i>${esc(v.ref.label || '')} ${esc(v.ref.v ?? fmt(v.ref.n))}</span></div>` : ''}<div class="plot">${it.map((x, i) => `<div class="col${hl[i] ? ' hl' : ''}">
<div class="bar" style="height:${plotH(nums[i] / max)}"></div><div class="v" style="bottom:calc(${plotH(nums[i] / max)} + .1rem)">${esc(x.v ?? fmt(nums[i]))}</div></div>`).join('')}
${v.ref ? `<div class="ref" style="bottom:${plotH(v.ref.n / max)}"></div>` : ''}</div>
<div class="xs">${it.map(x => `<div class="lbl">${esc(x.t)}</div>`).join('')}</div></div>`
  });
}

// line: labels [x...], series [{label, values:[...]}]  (or items [{t, n}] for one series). Values shown at both ends.
function T_line(title, v) {
  const series = v.series || [{ label: v.unit || '', values: v.items.map(numOf) }];
  const labels = v.labels || v.items.map(x => x.t);
  const N = labels.length, all = series.flatMap(s => s.values).filter(x => x != null && !isNaN(x));
  let lo = Math.min(...all), hi = Math.max(...all); const pad = (hi - lo || 1);
  lo = v.zero ? 0 : lo - pad * (series.length > 1 ? .45 : .2); hi = hi + pad * .3;
  const X = i => (i + .5) / N * 100, Y = n => 100 - (n - lo) / (hi - lo) * 100;
  const show = new Set([0, N - 1, ...(v.mark || [])]);
  const lab = [];
  for (const i of show) {
    const pts = series.map((s, k) => ({ k, n: s.values[i] })).filter(p => p.n != null).sort((a, b) => b.n - a.n);
    pts.forEach((p, j) => lab.push({ i, k: p.k, n: p.n, above: j === 0 }));
  }
  const col = k => series[k].color || SER[k % SER.length];
  return frame(title, v, {
    css: `.ch{flex:1;display:flex;flex-direction:column;gap:.3rem;min-height:0}
.plot{flex:1;min-height:500px;position:relative;border-bottom:3px solid ${INK};margin:1.6rem 0 0}
.plot svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
.dot{position:absolute;width:.75rem;height:.75rem;border-radius:50%;transform:translate(-50%,-50%);border:3px solid #fff}
.pl{position:absolute;font-size:1.2rem;transform:translate(-50%,-125%)}
.pl.bl{transform:translate(-50%,25%)}
.xs{display:grid;grid-template-columns:repeat(${N},1fr);flex-shrink:0}
.xs .lbl{text-align:center}`,
    html: `<div class="ch fit">${series.length > 1 || series[0].label ? `<div class="lg">${series.map((s, k) => `<span class="lbl"><i class="sw" style="background:${col(k)}"></i>${esc(s.label)}</span>`).join('')}</div>` : ''}
<div class="plot"><svg viewBox="0 0 100 100" preserveAspectRatio="none">${series.map((s, k) =>
      `<polyline fill="none" stroke="${col(k)}" stroke-width="6" vector-effect="non-scaling-stroke" stroke-linejoin="round" points="${s.values.map((n, i) => n == null ? '' : `${X(i)},${Y(n)}`).join(' ')}"/>`).join('')}</svg>
${series.map((s, k) => s.values.map((n, i) => n == null ? '' : `<i class="dot" style="left:${X(i)}%;top:${Y(n)}%;background:${col(k)}"></i>`).join('')).join('')}
${lab.map(p => `<span class="v pl${p.above ? '' : ' bl'}" style="left:${X(p.i)}%;top:${Y(p.n)}%;color:${col(p.k)}">${esc(fmt(p.n))}</span>`).join('')}</div>
<div class="xs">${labels.map(l => `<div class="lbl">${esc(l)}</div>`).join('')}</div></div>`
  });
}

// stack: 100% horizontal stacked bars. labels = segment names; items [{t, values:[...]}]
function T_stack(title, v) {
  const labels = v.labels || [];
  return frame(title, v, {
    css: `.st2{flex:1;display:flex;flex-direction:column;gap:.35rem;min-height:0}
.rows2{flex:1;display:grid;grid-template-columns:max-content 1fr;grid-auto-rows:1fr;gap:.35rem .5rem;align-items:center}
.rows2 > .t{white-space:nowrap}
.sbar{display:flex;height:72%;min-height:1.6rem}
.seg{display:flex;align-items:center;justify-content:safe center;overflow:hidden}
.seg .v{font-size:1.1rem;color:inherit}`,
    html: `<div class="st2 fit"><div class="lg">${labels.map((l, k) => `<span class="lbl"><i class="sw" style="background:${SEG[k % SEG.length][0]}"></i>${esc(l)}</span>`).join('')}</div>
<div class="rows2">${v.items.map(it => {
      const vals = it.values || [], sum = vals.reduce((a, b) => a + b, 0) || 1;
      return `<div class="t">${esc(it.t)}</div><div class="sbar">${vals.map((n, k) => {
        const w = n / sum * 100;
        return `<div class="seg" style="width:${w}%;background:${SEG[k % SEG.length][0]};color:${SEG[k % SEG.length][1]}">${w >= 18 ? `<span class="v">${Math.round(w)}%</span>` : ''}</div>`;
      }).join('')}</div>`;
    }).join('')}</div></div>`
  });
}

// waterfall: items [{t, n}] are changes; {t, n?, total:true} draws the running total (or resets it to n)
function T_waterfall(title, v) {
  let run = 0; const bars = v.items.map(it => {
    if (it.total) { if (it.n != null) run = it.n; return { it, lo: 0, hi: run, kind: 'tot', label: it.v ?? fmt(run) }; }
    const n = numOf(it), a = run; run += n;
    return { it, lo: Math.min(a, run), hi: Math.max(a, run), kind: n >= 0 ? 'up' : 'dn', label: it.v ?? ((n >= 0 ? '+' : '') + fmt(n)) };
  });
  const max = Math.max(...bars.map(b => b.hi), 1), N = bars.length;
  return frame(title, v, {
    css: `.ch{flex:1;display:flex;flex-direction:column;min-height:0}
.plot{flex:1;min-height:540px;display:grid;grid-template-columns:repeat(${N},1fr);grid-template-rows:100%;column-gap:.4rem;border-bottom:3px solid ${INK}}
.col{position:relative}
.bar{position:absolute;left:12%;right:12%}
.tot .bar{background:${NAVY}}.up .bar{background:#005AFF}.dn .bar{background:#A65200}
.col .v{position:absolute;left:0;right:0;text-align:center;font-size:1.2rem}
.tot .v{color:${NAVY}}.up .v{color:#005AFF}.dn .v{color:#A65200}
.xs{display:grid;grid-template-columns:repeat(${N},1fr);column-gap:.4rem;padding-top:.3rem;flex-shrink:0}
.xs .lbl{text-align:center}`,
    html: `<div class="ch fit"><div class="plot">${bars.map(b => `<div class="col ${b.kind}">
<div class="bar" style="bottom:${plotH(b.lo / max)};height:calc(${plotH((b.hi - b.lo) / max)} + 2px)"></div>
<div class="v" style="bottom:calc(${plotH(b.hi / max)} + .1rem)">${esc(b.label)}</div></div>`).join('')}</div>
<div class="xs">${bars.map(b => `<div class="lbl">${esc(b.it.t)}</div>`).join('')}</div></div>`
  });
}

const TEMPLATES = { column: T_column, line: T_line, stack: T_stack, waterfall: T_waterfall, bars: T_bars, grid: T_grid, list: T_list, flow: T_flow, compare: T_compare, number: T_number, timeline: T_timeline, matrix: T_matrix };

// Largest root font size (px) at which nothing overflows and no two text pieces overlap.
async function fit(page) {
  return page.evaluate(([W, H]) => {
    const root = document.documentElement;
    const over = () => {
      if (document.body.scrollHeight > H + 1 || document.body.scrollWidth > W + 1) return true;
      // Only clipping containers matter here; anything else spilling over is caught by the overlap test below.
      for (const el of document.querySelectorAll('.page, .fit, .fit *')) {
        if (getComputedStyle(el).overflow === 'visible' && !el.matches('.page, .fit')) continue;
        const tol = el.matches('.page') ? 1 : 3;
        if (el.scrollHeight > el.clientHeight + tol || el.scrollWidth > el.clientWidth + tol) return true;
      }
      const texts = [...document.querySelectorAll('.t, .d, .v, .lab, .no, .lead, .note, .yr, .big, .cap, .yl span, .xl span, .rk, .num, .sn, .lbl, .trk span, .hdr h2')]
        .map(e => e.getBoundingClientRect()).filter(r => r.width && r.height);
      for (let a = 0; a < texts.length; a++) for (let b = a + 1; b < texts.length; b++) {
        const r1 = texts[a], r2 = texts[b];
        const ix = Math.min(r1.right, r2.right) - Math.max(r1.left, r2.left);
        const iy = Math.min(r1.bottom, r2.bottom) - Math.max(r1.top, r2.top);
        if (ix > 1 && iy > 1 && !(r1.left <= r2.left && r1.right >= r2.right && r1.top <= r2.top && r1.bottom >= r2.bottom)
            && !(r2.left <= r1.left && r2.right >= r1.right && r2.top <= r1.top && r2.bottom >= r1.bottom)) return true;
      }
      return false;
    };
    let lo = 20, hi = 60;
    for (let k = 0; k < 14; k++) {
      const mid = (lo + hi) / 2;
      root.style.fontSize = mid + 'px';
      if (over()) hi = mid; else lo = mid;
    }
    root.style.fontSize = lo + 'px';
    return lo;
  }, [W, H]);
}

// Shared in-page helpers for the checks: text leaves, effective background, contrast ratio.
const PAGE_HELPERS = `
  const lum = c => { const m = c.match(/[\\d.]+/g).map(Number); const f = x => { x /= 255; return x <= .03928 ? x / 12.92 : Math.pow((x + .055) / 1.055, 2.4); };
    return .2126 * f(m[0]) + .7152 * f(m[1]) + .0722 * f(m[2]); };
  const bgOf = el => { for (let e = el; e; e = e.parentElement) { const b = getComputedStyle(e).backgroundColor; const a = b.match(/[\\d.]+/g);
    if (a && (a.length < 4 || +a[3] > .5)) return b; } return 'rgb(255,255,255)'; };
  const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
  const leaves = [...document.querySelectorAll('body *:not(style):not(script)')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()));
  return { lum, bgOf, ratio, leaves };
`;

// Section image checks (D-rules). Errors make the run fail; warnings are logged.
async function checkSection(page) {
  return page.evaluate(([MIN_TEXT, MIN_TITLE, helpers]) => {
    const { bgOf, ratio, leaves } = new Function(helpers)();
    const errors = [], warnings = [];
    let chars = 0, maxLine = 0;
    for (const e of leaves) {
      const cs = getComputedStyle(e), fs = parseFloat(cs.fontSize), txt = e.textContent.trim();
      const inFoot = !!e.closest('.foot');
      if (!inFoot) {
        chars += txt.length;
        const min = e.matches('.t, .hdr h2') ? MIN_TITLE : MIN_TEXT;
        if (fs < min - .5) errors.push(`font ${fs.toFixed(0)}px < ${min}px: "${txt.slice(0, 12)}"`);
        const lines = Math.max(1, Math.round(e.getBoundingClientRect().height / (parseFloat(cs.lineHeight) || fs * 1.4)));
        maxLine = Math.max(maxLine, Math.ceil(txt.length / lines));
      }
      const cr = ratio(cs.color, bgOf(e));
      if (cr < 4.5) errors.push(`contrast ${cr.toFixed(2)} < 4.5: "${txt.slice(0, 12)}"`);
    }
    if (chars > 260) warnings.push(`${chars} chars on one image (dense; target ≤ 200)`);
    if (maxLine > 26) warnings.push(`a line runs ~${maxLine} chars (target ≤ 20)`);
    return { errors, warnings, chars };
  }, [MIN_TEXT, MIN_TITLE, PAGE_HELPERS]);
}

// ---------- cover (1280×670) ----------
// Main copy lives in the centre square (x305-975) so the phone list / Google square crop keeps it;
// everything stays inside the 75% safe area; the bottom-left corner is left clear for X's domain label.
function coverCopy() {
  const c = art.cover || {};
  let main = (c.main || '').trim();
  if (!main) {
    const segs = (art.title || '').split(/[｜|。【】!！?？]/).map(s => s.trim()).filter(Boolean);
    main = segs.find(s => /[0-9０-９]/.test(s) && s.length >= 6 && s.length <= 16)
      || segs.filter(s => s.length >= 6 && s.length <= 16).sort((a, b) => a.length - b.length)[0]
      || segs[0] || '';
  }
  let lines = main.split('\n').map(s => s.trim()).filter(Boolean);
  if (lines.length === 1 && lines[0].length > 8) {
    const s = lines[0]; let k = Math.ceil(s.length / 2);
    const glue = /[0-9０-９,.万億千百円%％倍年代歳ヶヵか月日人社件時間分]/;   // keep "年収600万円" / "3ヶ月" together
    while (k < s.length - 1 && glue.test(s[k]) && glue.test(s[k - 1])) k++;
    lines = [s.slice(0, k), s.slice(k)];
  }
  const em = c.em || ((main.match(/[+\-−]?[0-9０-９][0-9０-９,.]*\s*(万円|億円|円|%|％|倍|年|ヶ月|か月|社|人|時間|分)?/) || [])[0] || '');
  return { lines: lines.slice(0, 2), em: em.trim(), sub: (c.sub || '').trim() };
}

function coverHtml(copy, S) {
  const mark = line => {
    if (!copy.em || !line.includes(copy.em)) return esc(line);
    const [a, b] = line.split(copy.em);
    return `${esc(a)}<em>${bigNum(copy.em)}</em>${esc(b)}`;
  };
  return `<!DOCTYPE html><html><head><style>
@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@500;700;900&display=swap');
*{margin:0;padding:0;box-sizing:border-box}
body{width:1280px;height:670px;background:#0B1F3A;font-family:'Noto Sans JP',sans-serif;overflow:hidden;position:relative}
.bg{position:absolute;inset:0;background:radial-gradient(ellipse 560px 300px at 640px 270px, ${S.accent}30, transparent 70%),radial-gradient(circle at 1px 1px, ${S.accent}2E 1.6px, transparent 0) 0 0/32px 32px;
  -webkit-mask-image:radial-gradient(ellipse 760px 420px at 640px 300px,#000 35%,transparent 100%)}
.wm{position:absolute;right:176px;top:300px;opacity:.08;transform:rotate(-8deg)}
.corner{position:absolute;width:44px;height:44px;border-color:${S.accent};border-style:solid}
.c1{left:160px;top:80px;border-width:5px 0 0 5px;border-radius:18px 0 0 0}.c2{right:160px;top:80px;border-width:5px 5px 0 0;border-radius:0 18px 0 0}
.c4{right:160px;bottom:80px;border-width:0 5px 5px 0;border-radius:0 0 18px 0}
.lab{display:flex;align-items:center;gap:10px}
.lab .chip{width:42px;height:42px;border-radius:12px;background:${S.accent};display:flex;align-items:center;justify-content:center}
.frame{position:absolute;left:160px;top:80px;width:960px;height:510px;border:2px solid ${S.accent}55;border-radius:18px}
.lab{position:absolute;left:184px;top:96px;font-size:28px;font-weight:700;color:${S.accent};letter-spacing:.04em}
.main{position:absolute;left:305px;width:670px;top:130px;height:270px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.ln{color:#fff;font-weight:900;line-height:1.2;white-space:nowrap;font-size:var(--fs)}
.ln em{font-style:normal;color:${S.accent};background:linear-gradient(transparent 86%, ${S.accent}99 86%, ${S.accent}99 92%, transparent 92%)}
.ln em b{font-size:1.4em}.ln em .u{font-size:.8em}
.sub{position:absolute;left:160px;width:960px;top:412px;text-align:center;font-size:40px;font-weight:700;color:#CBD5E1;white-space:nowrap}
.acc{position:absolute;right:184px;bottom:104px;font-size:24px;font-weight:700;color:#CBD5E1;letter-spacing:.06em}
</style></head><body><div class="bg"></div><div class="frame"></div><div class="corner c1"></div><div class="corner c2"></div><div class="corner c4"></div>
<div class="wm">${icon(S.icon, S.accent, '210px', 1.6)}</div>
<div class="lab"><span class="chip">${icon(S.icon, '#0B1F3A', '26px', 2.6)}</span><span>${esc(S.label)}</span></div>
<div class="main" style="--fs:96px">${copy.lines.map(l => `<div class="ln">${mark(l)}</div>`).join('')}</div>
${copy.sub ? `<div class="sub">${esc(copy.sub)}</div>` : ''}
<div class="acc">NAGI CAREER</div>
</body></html>`;
}

// H-rules: main copy ≥80px (min 64 with a warning) inside the centre square, everything inside the 75% area,
// bottom-left kept clear, contrast ≥7 for the main copy and ≥4.5 for the rest, no hype symbols/words.
async function renderCover(page, coverPath) {
  const copy = coverCopy();
  const S = { icon: SERIES_ICON[art.series] || 'briefcase', ...(SERIES[art.series] || { label: '転職・キャリア', accent: '#E8D48B' }), ...(art.cover?.icon ? { icon: art.cover.icon } : {}), ...(art.seriesLabel ? { label: art.seriesLabel } : {}) };
  await page.setContent(coverHtml(copy, S));
  await page.evaluate(() => document.fonts.ready);
  await sleep(300);
  const res = await page.evaluate(helpers => {
    const { bgOf, ratio, leaves } = new Function(helpers)();
    const main = document.querySelector('.main');
    let fs = 96;
    const fits = () => [...main.children].every(l => l.scrollWidth <= 670) && main.scrollHeight <= 270;
    while (fs > 56 && (main.style.setProperty('--fs', fs + 'px'), !fits())) fs -= 2;
    const errors = [], warnings = [];
    const inside = (r, x0, y0, x1, y1) => r.left >= x0 - 1 && r.right <= x1 + 1 && r.top >= y0 - 1 && r.bottom <= y1 + 1;
    for (const e of leaves) {
      const r = e.getBoundingClientRect(), txt = e.textContent.trim(), cs = getComputedStyle(e);
      if (!inside(r, 160, 80, 1120, 590)) errors.push(`outside safe area: "${txt.slice(0, 10)}"`);
      if (r.left < 460 && r.right > 160 && r.bottom > 490 && r.top < 590) errors.push(`in X domain corner: "${txt.slice(0, 10)}"`);
      const need = e.closest('.main') ? 7 : 4.5, cr = ratio(cs.color, bgOf(e));
      if (cr < need) errors.push(`contrast ${cr.toFixed(1)} < ${need}: "${txt.slice(0, 10)}"`);
    }
    for (const l of main.children) if (!inside(l.getBoundingClientRect(), 305, 80, 975, 590)) errors.push('main copy leaves the centre square');
    if (fs < 80) warnings.push(`main copy shrunk to ${fs}px (shorten cover.main to ≤ 8 chars per line)`);
    if (fs < 64) errors.push(`main copy ${fs}px < 64px`);
    return { fs, errors, warnings };
  }, PAGE_HELPERS);
  const text = copy.lines.join('') + copy.sub;
  const len = copy.lines.join('').length;
  if (len < 6 || len > 16) res.warnings.push(`main copy is ${len} chars (target 8-16)`);
  if (/[【】●★！!]|最強|必ず|絶対|ヤバい|オワコン|手遅れ/.test(text)) res.errors.push('hype symbol/word in cover copy');
  const body = (art.title || '') + (art.body || '');
  for (const n of text.match(/[0-9０-９][0-9０-９,.]*/g) || []) if (!body.includes(n)) res.warnings.push(`number "${n}" on cover not found in title/body`);
  await page.screenshot({ path: coverPath });
  return { copy, ...res };
}

const sections = art.sections || [];

async function main() {
  const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
  const coverPage = await browser.newPage({ viewport: { width: 1280, height: 670 } });
  const secPage = await browser.newPage({ viewport: { width: W, height: H } });
  const failures = [];

  // === COVER ===
  const coverPath = path.join(outputDir, `cover_article${art.id || 'x'}.png`);
  const cv = await renderCover(coverPage, coverPath);
  console.log(`  Cover: ${coverPath}  "${cv.copy.lines.join(' / ')}" ${cv.fs}px`);
  cv.warnings.forEach(w => console.log(`    warn: ${w}`));
  cv.errors.forEach(e => { console.log(`    ERROR: ${e}`); failures.push(`cover: ${e}`); });

  // === SECTION IMAGES ===
  const sectionPaths = [], typeCount = {};
  for (let i = 0; i < sections.length; i++) {
    const sp = path.join(outputDir, `sec${art.id || 'x'}_${i + 1}.png`);
    const given = art.visuals?.[i];
    if (given?.skip) { sectionPaths.push(null); console.log(`  Sec ${i + 1} skipped: ${sections[i].substring(0, 25)}`); continue; }
    const v = given && (given.items?.length || given.left || given.big || given.series)
      ? { ...structuredClone(given), items: structuredClone(given.items || []) }
      : { items: extractItems(art.body, sections[i]) };
    v._no = given?.no ?? ((art.visuals || []).slice(0, i + 1).filter(x => !x?.skip).length || i + 1);
    if (!v.items.length && !v.left && !v.big && !v.series) v.items = [{ t: sections[i], d: '' }];
    const type = TEMPLATES[v.type] ? v.type : pickType(sections[i], v.items, i);
    typeCount[type] = (typeCount[type] || 0) + 1;

    // Never shrink below the minimum size: drop trailing items instead (and say so).
    let px, dropped = 0;
    for (;;) {
      const html = `<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8"></head><body>${TEMPLATES[type](sections[i], v)}</body></html>`;
      if (process.env.IMG_DEBUG) fs.writeFileSync(path.join(outputDir, `sec${art.id || "x"}_${i + 1}_${v.items.length}.html`), html);
      await secPage.setContent(html);
      await secPage.evaluate(() => document.fonts.ready);
      await sleep(200);
      px = await fit(secPage);
      if (px >= MIN_TEXT) break;
      const side = type === 'compare' && v.left ? [v.left, v.right].sort((a, b) => b.items.length - a.items.length)[0].items : v.items;
      const floor = MIN_ITEMS[type] ?? 3;
      if (side.length <= floor || type === 'matrix') break;
      side.pop(); dropped++;
      if (type === 'grid' && side.length % 2) { side.pop(); dropped++; }
    }
    const chk = await checkSection(secPage);
    console.log(`  Sec ${i + 1} [${type}${given ? '' : ', extracted'}] base ${px.toFixed(1)}px, ${chk.chars} chars: ${sections[i].substring(0, 25)}`);
    if (dropped) console.log(`    warn: dropped ${dropped} item(s) to keep text ≥ ${MIN_TEXT}px — give fewer/shorter items`);
    chk.warnings.forEach(w => console.log(`    warn: ${w}`));
    chk.errors.slice(0, 4).forEach(e => { console.log(`    ERROR: ${e}`); failures.push(`sec ${i + 1}: ${e}`); });
    await secPage.screenshot({ path: sp });
    sectionPaths.push(sp);
  }
  for (const [t, n] of Object.entries(typeCount)) if (n > 2) console.log(`  warn: type "${t}" used ${n} times (max 2 per article)`);

  art.sectionImages = sectionPaths;
  art.coverImage = coverPath;
  fs.writeFileSync(articlePath, JSON.stringify(art, null, 2));
  console.log(`\nUpdated ${articlePath}`);
  await browser.close();
  if (failures.length) {
    console.log(`\nIMAGE CHECK FAILED (${failures.length}). Fix the copy/visuals and run again.`);
    process.exit(2);
  }
  console.log("Done!");
}

main().catch(e => { console.error(e); process.exit(1); });
