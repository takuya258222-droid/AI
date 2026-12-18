// 表を画像にする: node draft-src/render_tables.js
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
(async () => {
  const pages = JSON.parse(fs.readFileSync(path.join(__dirname, '../note-export/tables.json'), 'utf8'));
  const b = await chromium.launch({ args: ['--lang=ja-JP', '--no-sandbox'] });
  const ctx = await b.newContext({ deviceScaleFactor: 2, viewport: { width: 1240, height: 800 }, locale: 'ja-JP' });
  const pg = await ctx.newPage();
  for (const t of pages) {
    await pg.setContent(`<html><head><style>
body{margin:0;background:#F4F1EA;font-family:"Noto Sans CJK JP",sans-serif;color:#14171C}
.w{padding:28px;display:inline-block;width:1184px;box-sizing:border-box}
table{border-collapse:collapse;width:100%;background:#fff;font-size:${t.cols >= 6 ? 21 : 24}px;line-height:1.55}
th{background:#14171C;color:#fff;text-align:left;padding:12px 14px;font-weight:700;white-space:nowrap}
td{padding:11px 14px;border-bottom:1px solid #E3DED2;vertical-align:top}
tr:nth-child(odd) td{background:#FBFAF6} td:first-child{font-weight:700}
</style></head><body><div class="w">${t.html}</div></body></html>`);
    await (await pg.$('.w')).screenshot({ path: t.path });
  }
  await b.close(); console.log(pages.length, 'tables');
})();
