// preview-sheet.js — one PNG showing the cover and every section image at phone size, for a visual self-review
// before publishing. Usage: node preview-sheet.js <article.json> [out.png]
// Left column: the cover as it looks in the note feed (~360px wide) and as the square crop used by
// Google/SNS; right: each section image at the width it has in the note app on a phone (390px).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const artPath = process.argv[2];
if (!artPath) { console.error('Usage: node preview-sheet.js <article.json> [out.png]'); process.exit(1); }
const art = JSON.parse(fs.readFileSync(artPath, 'utf8'));
const out = process.argv[3] || path.join(path.dirname(art.coverImage || artPath), `preview_${art.id || 'x'}.png`);
const uri = p => 'data:image/png;base64,' + fs.readFileSync(p).toString('base64');
const secs = [...(art.sectionImages || []), ...(art.extraImages || [])].filter(p => p && fs.existsSync(p));

const html = `<!DOCTYPE html><html><head><style>
body{margin:0;background:#E9ECF1;font-family:sans-serif;padding:24px;display:flex;gap:28px;align-items:flex-start;width:max-content}
.col{display:flex;flex-direction:column;gap:14px}
.lab{font-size:15px;color:#333;font-weight:700}
.feed{width:360px;border-radius:10px;overflow:hidden;box-shadow:0 2px 6px #0003;background:#fff}
.feed img{width:360px;display:block}.feed .t{padding:8px 10px;font-size:14px;font-weight:700;line-height:1.4}
.sq{width:200px;height:200px;overflow:hidden;border-radius:10px;position:relative}
.sq img{height:200px;position:absolute;left:50%;transform:translateX(-50%)}
.grid{display:grid;grid-template-columns:repeat(3,390px);gap:18px}
.grid div{display:flex;flex-direction:column;gap:4px}.grid img{width:390px;border-radius:6px;box-shadow:0 2px 6px #0003}
</style></head><body>
<div class="col"><div class="lab">見出し画像（一覧表示 360px）</div>
<div class="feed"><img src="${uri(art.coverImage)}"><div class="t">${(art.title || '').replace(/</g, '&lt;')}</div></div>
<div class="lab">正方形クロップ（Google/SNS）</div><div class="sq"><img src="${uri(art.coverImage)}"></div></div>
<div class="col"><div class="lab">本文内図解（スマホ幅 390px）</div><div class="grid">
${secs.map((p, i) => `<div><span class="lab">図${i + 1}</span><img src="${uri(p)}"></div>`).join('')}</div></div>
</body></html>`;

(async () => {
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1700, height: 800 } });
  await pg.setContent(html);
  await pg.waitForTimeout(300);
  await pg.screenshot({ path: out, fullPage: true });
  await b.close();
  console.log(out);
})();
