// gen-dynamic-images.js — dense infographic section images for note articles
// Usage: node gen-dynamic-images.js <article.json> <output-dir>
// Preferred input: art.visuals[i] = { type, lead, items:[{t,v,n,d}], left:{label,items}, right:{label,items}, note }
// type: bars | grid | list | flow | compare. Without visuals, content is extracted from the body.
// All sizes are in rem; the fit() pass grows the root font until the canvas is full.

const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const sleep = ms => new Promise(r => setTimeout(r, ms));

const articlePath = process.argv[2];
const outputDir = process.argv[3] || "/home/user/AI/images";
if (!articlePath || !fs.existsSync(articlePath)) { console.error("Usage: node gen-dynamic-images.js <article.json> <output-dir>"); process.exit(1); }

let art = JSON.parse(fs.readFileSync(articlePath, "utf8"));
fs.mkdirSync(outputDir, { recursive: true });

if (art.body) {
  const extracted = art.body.split('\n').filter(l => l.startsWith('■')).map(l => l.replace(/^■\s*/, ''));
  if (extracted.length > 0) {
    art.sections = extracted.slice(0, 6);
    console.log(`  Extracted ${art.sections.length} sections`);
  }
}

const W = 1080, H = 1350;
const G = '#b8942e', G2 = '#d4af37', GB = '#faf6eb', INK = '#1a1a1a';
const PAL = ['#b8942e', '#2f6fb3', '#1f9d6b', '#7c4dcc', '#d9662b', '#c43c5a'];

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
    // 「見出し」本文… pattern → title + description
    const m = line.match(/^「([^」]{2,40})」(.*)$/);
    if (m) {
      const t = m[1];
      const v = (t.match(/[0-9０-９][0-9,，.]*\s*(万円|億円|兆円|%|％|倍|人|件|年)/) || [])[0] || '';
      const d = m[2].split('。').filter(Boolean).slice(0, 2).join('。');
      items.push({ t, v, d: d ? d + '。' : '' });
    }
  }
  if (items.length < 3) {
    for (const line of lines) {
      for (const s of line.split('。').map(x => x.trim()).filter(x => x.length >= 12 && x.length <= 70)) {
        if (items.length >= 6) break;
        const v = (s.match(/[0-9][0-9,.]*\s*(万円|億円|兆円|%|％|倍|人|件)/) || [])[0] || '';
        items.push({ t: s.length > 26 ? s.split('、')[0] : s, v, d: s.length > 26 ? s : '' });
      }
    }
  }
  return items.slice(0, 6);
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

// ---------- shared CSS ----------
const BASE = `@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@500;700;900&display=swap');
*{margin:0;padding:0;box-sizing:border-box}
html{font-size:20px}
body{width:${W}px;height:${H}px;background:#fff;font-family:'Noto Sans JP',sans-serif;color:${INK};overflow:hidden}
.page{width:100%;height:100%;padding:22px 26px 18px;display:flex;flex-direction:column;gap:.5rem}
.hdr{display:flex;align-items:center;gap:.6rem;flex-shrink:0}
.hdr .bar{width:.45rem;align-self:stretch;background:${G};border-radius:3px}
.hdr h2{font-size:1.6rem;font-weight:900;line-height:1.25}
.lead{font-size:1.05rem;font-weight:700;color:#7a6118;background:${GB};border-radius:8px;padding:.35rem .7rem;flex-shrink:0}
.main{flex:1;min-height:0;display:flex;flex-direction:column;gap:.5rem}
.fit{overflow:hidden;min-height:0}
.note{flex-shrink:0;background:linear-gradient(90deg,${G},${G2});color:#fff;border-radius:10px;padding:.45rem .9rem;font-size:1.05rem;font-weight:900;text-align:center}
.t{font-weight:900;line-height:1.3}
.d{font-weight:500;color:#444;line-height:1.45}
.v{font-weight:900;color:${G};white-space:nowrap}
.brand{position:absolute;bottom:4px;right:14px;font-size:10px;color:${G}90;letter-spacing:3px;font-weight:700}
`;

function frame(title, v, inner) {
  return `<style>${BASE}${inner.css}</style><div class="page">
<div class="hdr"><div class="bar"></div><h2>${esc(title)}</h2></div>
${v.lead ? `<div class="lead">${esc(v.lead)}</div>` : ''}
<div class="main">${inner.html}</div>
${v.note ? `<div class="note">${esc(v.note)}</div>` : ''}
</div><div class="brand">NAGI CAREER</div>`;
}

// ---------- templates ----------
function T_bars(title, v) {
  const items = v.items;
  const nums = items.map(i => i.n ?? parseFloat(String(i.v).replace(/[^0-9.]/g, '')) ?? 0);
  const max = Math.max(...nums.filter(n => !isNaN(n)), 1);
  return frame(title, v, {
    css: `.rows{flex:1;display:flex;flex-direction:column;gap:.35rem}
.row{flex:1;display:grid;grid-template-columns:2.2rem 1fr;gap:.6rem;align-items:center;background:#fafafa;border-radius:10px;padding:.3rem .6rem}
.rk{width:2.2rem;height:2.2rem;border-radius:50%;background:${G};color:#fff;font-weight:900;font-size:1.1rem;display:flex;align-items:center;justify-content:center}
.row:nth-child(n+4) .rk{background:#999}
.lbl .t{font-size:1.15rem}
.track{display:flex;flex-direction:column;gap:.15rem;min-width:0}
.bw{display:flex;align-items:center;gap:.5rem}
.bf{height:1.1rem;border-radius:6px;background:linear-gradient(90deg,${G},${G2})}
.bw .v{font-size:1.15rem}
.track .d{font-size:.8rem}`,
    html: `<div class="rows fit">${items.map((it, i) => `<div class="row">
<div class="rk">${i + 1}</div>
<div class="track"><div class="lbl"><div class="t">${esc(it.t)}</div></div><div class="bw"><div class="bf" style="width:${isNaN(nums[i]) ? 10 : Math.max(8, nums[i] / max * 70)}%"></div><span class="v">${esc(it.v)}</span></div>${it.d ? `<div class="d">${esc(it.d)}</div>` : ''}</div>
</div>`).join('')}</div>`
  });
}

function T_grid(title, v) {
  const cols = 2;
  return frame(title, v, {
    css: `.grid{flex:1;display:grid;grid-template-columns:repeat(${cols},1fr);grid-auto-rows:1fr;gap:.5rem}
.cell{border-radius:12px;padding:.6rem .7rem;display:flex;flex-direction:column;justify-content:center;gap:.3rem;border-top:.3rem solid;background:#fafafa}
.ch{display:flex;align-items:baseline;gap:.4rem}
.no{font-size:1.4rem;font-weight:900}
.cell .t{font-size:1.2rem}
.cell .v{font-size:1.5rem}
.cell .d{font-size:.85rem}`,
    html: `<div class="grid fit">${v.items.map((it, i) => `<div class="cell" style="border-color:${PAL[i % 6]}">
<div class="ch"><span class="no" style="color:${PAL[i % 6]}">${String(i + 1).padStart(2, '0')}</span><span class="t">${esc(it.t)}</span></div>
${it.v ? `<div class="v" style="color:${PAL[i % 6]}">${esc(it.v)}</div>` : ''}
${it.d ? `<div class="d">${esc(it.d)}</div>` : ''}
</div>`).join('')}</div>`
  });
}

function T_list(title, v) {
  return frame(title, v, {
    css: `.list{flex:1;display:flex;flex-direction:column;gap:.35rem}
.it{flex:1;display:grid;grid-template-columns:2.4rem 1fr auto;gap:.6rem;align-items:center;background:#fafafa;border-left:.3rem solid ${G};border-radius:10px;padding:.35rem .7rem}
.num{width:2.4rem;height:2.4rem;border-radius:50%;background:${G};color:#fff;font-weight:900;font-size:1.15rem;display:flex;align-items:center;justify-content:center}
.it .t{font-size:1.2rem}
.it .d{font-size:.85rem;margin-top:.1rem}
.it .v{font-size:1.4rem}`,
    html: `<div class="list fit">${v.items.map((it, i) => `<div class="it">
<div class="num">${i + 1}</div>
<div><div class="t">${esc(it.t)}</div>${it.d ? `<div class="d">${esc(it.d)}</div>` : ''}</div>
${it.v ? `<div class="v">${esc(it.v)}</div>` : '<div></div>'}
</div>`).join('')}</div>`
  });
}

function T_flow(title, v) {
  return frame(title, v, {
    css: `.flow{flex:1;display:flex;flex-direction:column;gap:.25rem}
.st{flex:1;display:grid;grid-template-columns:4.2rem 1fr;gap:.6rem;align-items:stretch}
.sn{border-radius:10px;background:linear-gradient(180deg,${G},${G2});color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;font-weight:900;line-height:1}
.sn small{font-size:.55rem;letter-spacing:1px}
.sn b{font-size:1.6rem}
.sb{background:#fafafa;border-radius:10px;padding:.35rem .7rem;display:grid;grid-template-columns:1fr auto;column-gap:.7rem;align-items:center}
.sb .t{font-size:1.2rem}
.sb .d{font-size:.85rem;margin-top:.1rem}
.sb .v{font-size:1.3rem}`,
    html: `<div class="flow fit">${v.items.map((it, i) => `<div class="st">
<div class="sn"><small>STEP</small><b>${i + 1}</b></div>
<div class="sb"><div><div class="t">${esc(it.t)}</div>${it.d ? `<div class="d">${esc(it.d)}</div>` : ''}</div>${it.v ? `<div class="v">${esc(it.v)}</div>` : '<div></div>'}</div>
</div>`).join('')}</div>`
  });
}

function T_compare(title, v) {
  const L = v.left || splitCompare(v.items).left;
  const R = v.right || splitCompare(v.items).right;
  const side = (s, cls) => `<div class="side ${cls}"><div class="lab">${esc(s.label)}</div>
${s.items.map(it => `<div class="ci"><div class="t">${esc(it.t)}</div><div class="ct">${it.v ? `<span class="v">${esc(it.v)}</span>` : ''}${it.d ? `<span class="d">${esc(it.d)}</span>` : ''}</div></div>`).join('')}</div>`;
  return frame(title, v, {
    css: `.cmp{flex:1;display:grid;grid-template-columns:1fr 1fr;gap:.6rem}
.side{border-radius:12px;padding:.5rem;display:flex;flex-direction:column;gap:.35rem}
.L{background:#f1f5fb}.R{background:#fbf1f1}
.lab{font-size:1.2rem;font-weight:900;color:#fff;border-radius:8px;padding:.25rem .7rem;text-align:center}
.L .lab{background:#2f6fb3}.R .lab{background:#c43c5a}
.ci{flex:1;background:#fff;border-radius:8px;padding:.3rem .6rem;display:flex;flex-direction:column;justify-content:center}
.ct{display:flex;align-items:baseline;gap:.5rem}
.ci .t{font-size:1.1rem}
.L .v{color:#2f6fb3}.R .v{color:#c43c5a}
.ci .v{font-size:1.2rem}
.ci .d{font-size:.8rem}`,
    html: `<div class="cmp fit">${side(L, 'L')}${side(R, 'R')}</div>`
  });
}

const TEMPLATES = { bars: T_bars, grid: T_grid, list: T_list, flow: T_flow, compare: T_compare };

// Grow the root font size as far as it goes without any .fit block overflowing.
async function fit(page) {
  return page.evaluate(([W, H]) => {
    const root = document.documentElement;
    const over = () => {
      if (document.body.scrollHeight > H + 1 || document.body.scrollWidth > W + 1) return true;
      for (const el of document.querySelectorAll('.fit, .fit > *, .fit > * > *')) {
        if (el.scrollHeight > el.clientHeight + 1 || el.scrollWidth > el.clientWidth + 1) return true;
      }
      // No two text pieces may overlap (catches layouts where a value sits on top of text).
      const texts = [...document.querySelectorAll('.t, .d, .v, .lab, .no, .lead, .note')]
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
    let lo = 10, hi = 44;
    for (let k = 0; k < 14; k++) {
      const mid = (lo + hi) / 2;
      root.style.fontSize = mid + 'px';
      if (over()) hi = mid; else lo = mid;
    }
    root.style.fontSize = lo + 'px';
    return lo;
  }, [W, H]);
}

const title = art.title || "記事タイトル";
const sections = art.sections || [];

async function main() {
  const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
  const coverPage = await browser.newPage({ viewport: { width: 1280, height: 670 } });
  const secPage = await browser.newPage({ viewport: { width: W, height: H } });

  // === COVER (dark premium) ===
  const ti = (art.id || 0) % 5;
  const TH = [
    { bg:"linear-gradient(135deg,#0c0c1d,#1a1a3e,#0d0d2b)", a:"#c9a84c", a2:"#e8d48b", l:"#c9a84c22" },
    { bg:"linear-gradient(135deg,#0a0f1a,#162032,#0d1520)", a:"#5b9bd5", a2:"#8bbfef", l:"#5b9bd522" },
    { bg:"linear-gradient(135deg,#0f0a1a,#1e1433,#120d20)", a:"#a78bfa", a2:"#c4b5fd", l:"#a78bfa22" },
    { bg:"linear-gradient(135deg,#0a1a14,#0f2e22,#0d2018)", a:"#34d399", a2:"#6ee7b7", l:"#34d39922" },
    { bg:"linear-gradient(135deg,#1a0f0a,#2e1a0f,#201510)", a:"#f59e0b", a2:"#fbbf24", l:"#f59e0b22" },
  ][ti];
  const coverPath = path.join(outputDir, `cover_article${art.id||'x'}.png`);
  await coverPage.setContent(`<!DOCTYPE html><html><head><style>
@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;700;900&display=swap');
*{margin:0;padding:0;box-sizing:border-box}
body{width:1280px;height:670px;background:${TH.bg};font-family:'Noto Sans JP',sans-serif;overflow:hidden;position:relative}
.g{position:absolute;inset:0;background-image:linear-gradient(${TH.l} 1px,transparent 1px),linear-gradient(90deg,${TH.l} 1px,transparent 1px);background-size:60px 60px}
.gw{position:absolute;width:600px;height:600px;border-radius:50%;background:radial-gradient(circle,${TH.a}08,transparent 70%);top:-100px;right:-100px}
.bt{position:absolute;top:0;left:0;right:0;height:3px;background:linear-gradient(90deg,transparent,${TH.a},transparent)}
.c{position:relative;z-index:1;padding:60px 80px;height:100%;display:flex;flex-direction:column;justify-content:center}
.br{display:flex;align-items:center;gap:12px;margin-bottom:40px}
.bl{width:40px;height:2px;background:${TH.a}}
.bn{font-size:13px;font-weight:700;color:${TH.a};letter-spacing:6px;text-transform:uppercase}
h1{font-size:46px;font-weight:900;color:#fff;line-height:1.4;max-width:900px}
h1 em{font-style:normal;color:${TH.a2}}
.sub{margin-top:30px;font-size:15px;color:#ffffff60;letter-spacing:2px}
.cn{position:absolute;width:30px;height:30px}
.tl{top:20px;left:20px;border-top:2px solid ${TH.a}40;border-left:2px solid ${TH.a}40}
.br2{bottom:20px;right:20px;border-bottom:2px solid ${TH.a}40;border-right:2px solid ${TH.a}40}
</style></head><body>
<div class="g"></div><div class="gw"></div><div class="bt"></div>
<div class="cn tl"></div><div class="cn br2"></div>
<div class="c">
  <div class="br"><div class="bl"></div><div class="bn">nagi career</div></div>
  <h1>${esc(title).replace(/【/g,'<em>').replace(/】/g,'</em>')}</h1>
  <div class="sub">転職・キャリア戦略メディア</div>
</div>
</body></html>`);
  await sleep(500);
  await coverPage.screenshot({ path: coverPath });
  console.log(`  Cover: ${coverPath}`);

  // === SECTION IMAGES ===
  const sectionPaths = [];
  for (let i = 0; i < sections.length; i++) {
    const sp = path.join(outputDir, `sec${art.id||'x'}_${i+1}.png`);
    const given = art.visuals?.[i];
    const v = given && given.items?.length || given?.left
      ? { ...given, items: given.items || [] }
      : { items: extractItems(art.body, sections[i]) };
    if (!v.items.length && !v.left) v.items = [{ t: sections[i], d: '' }];
    const type = TEMPLATES[v.type] ? v.type : pickType(sections[i], v.items, i);
    await secPage.setContent(`<!DOCTYPE html><html><head></head><body>${TEMPLATES[type](sections[i], v)}</body></html>`);
    await secPage.evaluate(() => document.fonts.ready);
    await sleep(300);
    const px = await fit(secPage);
    console.log(`  Sec ${i+1} [${type}${given ? '' : ', extracted'}] ${v.items.length} items, base ${px.toFixed(1)}px: ${sections[i].substring(0,25)}`);
    await secPage.screenshot({ path: sp });
    sectionPaths.push(sp);
  }

  art.sectionImages = sectionPaths;
  art.coverImage = coverPath;
  fs.writeFileSync(articlePath, JSON.stringify(art, null, 2));
  console.log(`\nUpdated ${articlePath}`);
  await browser.close();
  console.log("Done!");
}

main().catch(e => { console.error(e); process.exit(1); });
