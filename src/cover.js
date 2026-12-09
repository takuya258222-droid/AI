// cover.js — thumbnail (見出し画像 1280×670) renderer, v2 "click-first" designs.
// The old cover kept the copy inside a small centre frame; in the note feed (≈360px wide) it read small.
// v2 fills the canvas: one hook (number / question / before→after) at 2-3x the old size, plus who it is for.
//
// art.cover = {
//   style:  "impact" | "light" | "split" | "numeral"   (omit → chosen from the copy, see pickStyle)
//   main:   "主コピー（\nで改行、1行8字前後・2行まで）",
//   em:     "main の中で強調する語（数字）",
//   sub:    "補足 20字以内",
//   tag:    "誰向けか 14字以内（例: 20〜30代の会社員へ）",
//   numeral:"numeral 用の大きな数字（例: 5）", unit: "つ",
//   before: { label: "転職前", value: "514.5万円" }, after: { label: "転職後", value: "533.7万円" }   // split 用
// }
const { icon, SERIES_ICON } = require('./icons');

const SERIES = {
  'career-stories': { label: '転職ケーススタディ', accent: '#FFD23F' },
  'ai-career':      { label: 'AI×キャリア',       accent: '#22D3EE' },
  'industry-news':  { label: '業界研究',           accent: '#FFB86B' },
  'shinsotsu-industry': { label: '新卒・就活', accent: '#7CF29A' },
  'shinsotsu-map': { label: '業界カオスマップ', accent: '#B9A6FF' },
};
const STYLES = ['impact', 'light', 'split', 'numeral'];
const NAVY = '#0B1F3A', INK = '#101828';
const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const bigNum = s => esc(s).split(/([+\-−±]?[0-9０-９][0-9０-９,，.／/]*)/).filter(Boolean)
  .map(x => /[0-9０-９]/.test(x) ? `<b>${x}</b>` : `<span class="u">${x}</span>`).join('');
const sleep = ms => new Promise(r => setTimeout(r, ms));

function coverCopy(art) {
  const c = art.cover || {};
  let main = (c.main || '').trim();
  if (!main) {
    const segs = (art.title || '').split(/[｜|。【】!！?？]/).map(s => s.trim()).filter(Boolean);
    main = segs.find(s => /[0-9０-９]/.test(s) && s.length >= 6 && s.length <= 16)
      || segs.filter(s => s.length >= 6 && s.length <= 16).sort((a, b) => a.length - b.length)[0] || segs[0] || '';
  }
  let lines = main.split('\n').map(s => s.trim()).filter(Boolean);
  if (lines.length === 1 && lines[0].length > 9) {
    const s = lines[0]; let k = Math.ceil(s.length / 2);
    const glue = /[0-9０-９,.万億千百円%％倍年代歳ヶヵか月日人社件時間分]/;
    while (k < s.length - 1 && glue.test(s[k]) && glue.test(s[k - 1])) k++;
    lines = [s.slice(0, k), s.slice(k)];
  }
  const em = c.em || ((main.match(/[+\-−]?[0-9０-９][0-9０-９,.]*\s*(万円|億円|円|%|％|倍|年|ヶ月|か月|社|人|時間|分)?/) || [])[0] || '');
  return { lines: lines.slice(0, 2), em: em.trim(), sub: (c.sub || '').trim(), tag: (c.tag || '').trim() };
}

function pickStyle(art) {
  const c = art.cover || {};
  if (STYLES.includes(c.style)) return c.style;
  if (c.before && c.after) return 'split';
  if (c.numeral) return 'numeral';
  if (/[?？]/.test(c.main || '')) return 'light';
  return 'impact';
}

const FONT = `@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@500;700;900&display=swap');
*{margin:0;padding:0;box-sizing:border-box}
body{width:1280px;height:670px;font-family:'Noto Sans JP',sans-serif;overflow:hidden;position:relative}
.ln{font-weight:900;line-height:1.16;white-space:nowrap;font-size:var(--fs);letter-spacing:-.01em}
.ln em{font-style:normal}.ln em b{font-size:1.3em}.ln em .u{font-size:.85em}
.top{position:absolute;left:56px;right:56px;top:40px;height:64px;display:flex;align-items:center;gap:16px;white-space:nowrap}
.chip{height:56px;padding:0 20px 0 14px;border-radius:10px;display:flex;align-items:center;gap:10px;font-size:30px;font-weight:900}
.tag{font-size:34px;font-weight:900;padding:6px 18px;border-radius:8px}
.brand{position:absolute;right:56px;bottom:34px;font-size:22px;font-weight:700;letter-spacing:.08em}
.sub{position:absolute;left:56px;right:300px;bottom:44px;font-size:46px;font-weight:900;white-space:nowrap;display:flex;align-items:center;gap:16px}
.sub i{display:block;width:12px;height:52px;flex-shrink:0}`;

const mark = (copy, line) => {
  if (!copy.em || !line.includes(copy.em)) return esc(line);
  const k = line.indexOf(copy.em);
  return `${esc(line.slice(0, k))}<em>${bigNum(copy.em)}</em>${esc(line.slice(k + copy.em.length))}`;
};
const top = (S, copy, fg, chipBg, chipFg, tagCss) => `<div class="top"><span class="chip" style="background:${chipBg};color:${chipFg}">${icon(S.icon, chipFg, '30px', 2.6)}${esc(S.label)}</span>${copy.tag ? `<span class="tag" style="${tagCss}">${esc(copy.tag)}</span>` : ''}</div>`;

// impact: dark, left-aligned, the number in the accent colour. The default.
function impact(copy, S) {
  return `<style>${FONT}
body{background:${NAVY}}
.bg{position:absolute;inset:0;background:radial-gradient(ellipse 900px 520px at 1180px 120px, ${S.accent}38, transparent 70%),linear-gradient(135deg,#0B1F3A 55%,#132F57)}
.bar{position:absolute;left:0;top:0;bottom:0;width:20px;background:${S.accent}}
.wm{position:absolute;right:30px;top:200px;opacity:.06}
.main{position:absolute;left:56px;width:1168px;top:128px;height:400px;display:flex;flex-direction:column;justify-content:center}
.ln{color:#fff}.ln em{color:${S.accent}}
.sub{color:#E2E8F0}.sub i{background:${S.accent}}.brand{color:#94A3B8}
</style><div class="bg"></div><div class="bar"></div><div class="wm">${icon(S.icon, S.accent, '380px', 1.4)}</div>
${top(S, copy, '#fff', S.accent, NAVY, `color:#fff;border:3px solid #ffffff88`)}
<div class="main fitbox" style="--fs:150px">${copy.lines.map(l => `<div class="ln">${mark(copy, l)}</div>`).join('')}</div>
${copy.sub ? `<div class="sub"><i></i>${esc(copy.sub)}</div>` : ''}<div class="brand">NAGI CAREER</div>`;
}

// light: off-white with ink text and a marker under the hook. Stands out between dark thumbnails; good for questions.
function light(copy, S) {
  return `<style>${FONT}
body{background:#FBF7EC}
.edge{position:absolute;inset:0;border:16px solid ${NAVY}}
.main{position:absolute;left:72px;width:1136px;top:136px;height:380px;display:flex;flex-direction:column;justify-content:center}
.ln{color:${INK}}.ln em{background:linear-gradient(transparent 62%, #FFD23F 62%, #FFD23F 94%, transparent 94%);color:${INK}}
.top{left:72px;top:48px}.sub{left:72px;bottom:52px;color:${NAVY}}.sub i{background:#E5484D}.brand{right:72px;bottom:44px;color:#667085}
</style><div class="edge"></div>
${top(S, copy, INK, NAVY, '#fff', `color:#fff;background:#E5484D`)}
<div class="main fitbox" style="--fs:150px">${copy.lines.map(l => `<div class="ln">${mark(copy, l)}</div>`).join('')}</div>
${copy.sub ? `<div class="sub"><i></i>${esc(copy.sub)}</div>` : ''}<div class="brand">NAGI CAREER</div>`;
}

// split: before → after. The two values carry the image; main is a one-line headline above them.
function split(copy, S, c) {
  const b = c.before || {}, a = c.after || {};
  return `<style>${FONT}
body{background:${NAVY}}
.head{position:absolute;left:56px;width:1168px;top:116px;height:120px;display:flex;align-items:center}
.ln{color:#fff}.ln em{color:${S.accent}}
.pan{position:absolute;top:250px;height:300px;width:520px;border-radius:14px;display:flex;flex-direction:column;justify-content:center;padding:0 36px;overflow:hidden}
.pb{left:56px;background:#243B5E}.pa{right:56px;background:${S.accent}}
.pl{font-size:36px;font-weight:900}.pb .pl{color:#CBD5E1}.pa .pl{color:${NAVY}}
.pv{font-weight:900;white-space:nowrap;font-size:var(--fs);line-height:1.1}.pb .pv{color:#fff}.pa .pv{color:${NAVY}}
.pv b{font-size:1.25em}.pv .u{font-size:.6em}
.arr{position:absolute;left:592px;top:352px;width:96px;height:96px;border-radius:50%;background:#fff;display:flex;align-items:center;justify-content:center}
.sub{color:#E2E8F0;bottom:36px;font-size:40px}.sub i{background:${S.accent};height:44px}.brand{color:#94A3B8}
</style>
${top(S, copy, '#fff', S.accent, NAVY, `color:#fff;border:3px solid #ffffff88`)}
<div class="head fitbox" style="--fs:88px"><div class="ln">${mark(copy, copy.lines.join(''))}</div></div>
<div class="pan pb fitbox" style="--fs:110px"><div class="pl">${esc(b.label || 'Before')}</div><div class="pv">${bigNum(b.value || '')}</div></div>
<div class="pan pa fitbox" style="--fs:110px"><div class="pl">${esc(a.label || 'After')}</div><div class="pv">${bigNum(a.value || '')}</div></div>
<div class="arr">${icon('arrow-right', NAVY, '60px', 3)}</div>
${copy.sub ? `<div class="sub"><i></i>${esc(copy.sub)}</div>` : ''}<div class="brand">NAGI CAREER</div>`;
}

// numeral: one giant digit on an accent panel (lists, "5つの数字", "3ステップ"), copy on the right.
function numeral(copy, S, c) {
  return `<style>${FONT}
body{background:${NAVY}}
.np{position:absolute;left:0;top:0;bottom:0;width:430px;background:${S.accent};display:flex;align-items:center;justify-content:center;overflow:hidden}
.nn{font-weight:900;color:${NAVY};line-height:1;white-space:nowrap;font-size:var(--fs);letter-spacing:-.04em}
.nn .u{font-size:.3em;letter-spacing:0}
.top{left:478px}
.main{position:absolute;left:478px;width:750px;top:128px;height:400px;display:flex;flex-direction:column;justify-content:center}
.ln{color:#fff}.ln em{color:${S.accent}}
.sub{left:478px;right:56px;color:#E2E8F0;font-size:40px}.sub i{background:${S.accent};height:44px}.brand{display:none}
</style>
<div class="np fitbox" style="--fs:430px"><div class="nn">${esc(c.numeral || '')}<span class="u">${esc(c.unit || '')}</span></div></div>
${top(S, copy, '#fff', '#ffffff22', '#fff', `color:${NAVY};background:#fff`)}
<div class="main fitbox" style="--fs:120px">${copy.lines.map(l => `<div class="ln">${mark(copy, l)}</div>`).join('')}</div>
${copy.sub ? `<div class="sub"><i></i>${esc(copy.sub)}</div>` : ''}`;
}

const TPL = { impact, light, split, numeral };

async function renderCover(page, art, coverPath) {
  const copy = coverCopy(art), style = pickStyle(art), c = art.cover || {};
  const S = { icon: SERIES_ICON[art.series] || 'briefcase', ...(SERIES[art.series] || { label: '転職・キャリア', accent: '#FFD23F' }),
    ...(c.icon ? { icon: c.icon } : {}), ...(art.seriesLabel ? { label: art.seriesLabel } : {}) };
  await page.setViewportSize({ width: 1280, height: 670 });
  await page.setContent(`<!DOCTYPE html><html lang="ja"><head><meta charset="utf-8"></head><body>${TPL[style](copy, S, c)}</body></html>`);
  await page.evaluate(() => document.fonts.ready);
  await sleep(300);
  const res = await page.evaluate(() => {
    const errors = [], warnings = []; let mainFs = 0;
    for (const box of document.querySelectorAll('.fitbox')) {
      let fs = parseFloat(box.style.getPropertyValue('--fs'));
      const pad = parseFloat(getComputedStyle(box).paddingLeft) + parseFloat(getComputedStyle(box).paddingRight);
      const fits = () => box.scrollHeight <= box.clientHeight + 1 && [...box.querySelectorAll('.ln,.pv,.nn')].every(l => l.scrollWidth <= box.clientWidth - pad + 1);
      while (fs > 40 && (box.style.setProperty('--fs', fs + 'px'), !fits())) fs -= 2;
      if (box.classList.contains('main') || box.classList.contains('head')) mainFs = fs;
    }
    for (const e of document.querySelectorAll('.top,.sub')) if (e.scrollWidth > e.clientWidth + 1) errors.push(`${e.className} is too long: "${e.textContent.trim().slice(0, 14)}"`);
    const min = document.querySelector('.head') ? 64 : 88;
    if (mainFs < min) errors.push(`main copy ${mainFs}px < ${min}px (shorten cover.main)`);
    else if (mainFs < min + 16) warnings.push(`main copy shrunk to ${mainFs}px (shorten cover.main to ≤ 8 chars per line)`);
    return { fs: mainFs, errors, warnings };
  });
  const text = copy.lines.join('') + copy.sub + copy.tag;
  const len = copy.lines.join('').length;
  if (len < 6 || len > 18) res.warnings.push(`main copy is ${len} chars (target 8-16)`);
  if (/[【】●★！!]|最強|必ず|絶対|ヤバい|オワコン|手遅れ/.test(text)) res.errors.push('hype symbol/word in cover copy');
  const body = (art.title || '') + (art.body || '');
  const shown = copy.lines.join('') + copy.sub + (c.numeral || '') + (c.before?.value || '') + (c.after?.value || '');
  for (const n of shown.match(/[0-9０-９][0-9０-９,.]*/g) || []) if (!body.includes(n)) res.warnings.push(`number "${n}" on cover not found in title/body`);
  if (!copy.tag) res.warnings.push('cover.tag is empty (say who it is for, ≤14 chars)');
  await page.screenshot({ path: coverPath });
  return { copy, style, ...res };
}

module.exports = { renderCover, coverCopy, pickStyle, STYLES };

// CLI: node cover.js <article.json> <out.png>   (re-render only the cover; writes art.coverImage)
if (require.main === module) {
  const fs = require('fs'), { chromium } = require('playwright');
  const [, , artPath, out] = process.argv;
  if (!artPath || !out) { console.error('Usage: node cover.js <article.json> <out.png>'); process.exit(1); }
  (async () => {
    const art = JSON.parse(fs.readFileSync(artPath, 'utf8'));
    const b = await chromium.launch({ args: ['--no-sandbox'] }), pg = await b.newPage();
    const r = await renderCover(pg, art, out);
    await b.close();
    console.log(`Cover [${r.style}] ${out} "${r.copy.lines.join(' / ')}" ${r.fs}px`);
    r.warnings.forEach(w => console.log('  warn: ' + w)); r.errors.forEach(e => console.log('  ERROR: ' + e));
    art.coverImage = out; art.cover = { ...(art.cover || {}), style: r.style };
    fs.writeFileSync(artPath, JSON.stringify(art, null, 2));
    if (r.errors.length) process.exit(2);
  })();
}
