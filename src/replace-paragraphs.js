// replace-paragraphs.js — rewrite whole paragraphs of a published note (title, images, tags and the rest of the body are kept).
// Usage: node src/replace-paragraphs.js <noteKey> <replace.json> [--dry]
//   replace.json: { "replace": [ { "find": "text that occurs in exactly one paragraph", "text": "new paragraph text" } ] }
// Each "find" must match exactly one top-level paragraph. Plain text only (no bold or links inside the new text).
// --dry opens the editor, checks every "find" matches one paragraph, and stops before changing anything.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const AUTH = path.join(ROOT, 'config/note-auth.json');
const [, , key, jsonPath, flag] = process.argv;
if (!key || !jsonPath) { console.error('Usage: node replace-paragraphs.js <noteKey> <replace.json> [--dry]'); process.exit(1); }
const req = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
const sleep = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ storageState: AUTH, locale: 'ja-JP', viewport: { width: 1280, height: 900 },
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36' });
  const cur = (await (await ctx.request.get(`https://note.com/api/v3/notes/${key}`)).json()).data;
  if (!cur || cur.status !== 'published') { console.error('note not found or not published'); process.exit(1); }

  const page = await ctx.newPage();
  await page.goto(`https://editor.note.com/notes/${key}/edit/`, { waitUntil: 'networkidle', timeout: 60000 });
  await sleep(6000);
  if (!(await page.locator('.ProseMirror').count())) { console.error('editor did not load'); await browser.close(); process.exit(1); }

  for (const r of req.replace) {
    const n = await page.evaluate(f => [...document.querySelectorAll('.ProseMirror > p')].filter(p => p.textContent.includes(f)).length, r.find);
    if (n !== 1) { console.error(`"${r.find}" matches ${n} paragraphs (needs exactly 1) — nothing saved`); await browser.close(); process.exit(2); }
  }
  if (flag === '--dry') { console.log(`DRY: all ${req.replace.length} paragraphs found`); await browser.close(); return; }

  for (const r of req.replace) {
    await page.evaluate(f => {
      const p = [...document.querySelectorAll('.ProseMirror > p')].find(p => p.textContent.includes(f));
      p.scrollIntoView({ block: 'center' });
      p.closest('.ProseMirror').focus();
      const rg = document.createRange(); rg.selectNodeContents(p);
      const s = getSelection(); s.removeAllRanges(); s.addRange(rg);
    }, r.find);
    await sleep(300);
    await page.keyboard.insertText(r.text);
    await sleep(500);
    const ok = await page.evaluate(t => [...document.querySelectorAll('.ProseMirror > p')].some(p => p.textContent === t), r.text);
    if (!ok) { console.error(`paragraph not replaced: "${r.find}" — nothing saved`); await browser.close(); process.exit(3); }
    console.log(`Replaced: "${r.find.slice(0, 20)}…"`);
  }

  await page.locator('button').filter({ hasText: /公開に進む/ }).first().click();
  await sleep(4000);
  const upd = page.locator('button').filter({ hasText: /更新する|投稿する/ }).first();
  if (!(await upd.count())) { console.error('update button not found'); await browser.close(); process.exit(1); }
  await upd.click();
  await sleep(9000);

  const after = (await (await ctx.request.get(`https://note.com/api/v3/notes/${key}`)).json()).data;
  fs.writeFileSync(AUTH, JSON.stringify(await ctx.storageState(), null, 2));
  await browser.close();
  const text = String(after.body || '').replace(/<[^>]+>/g, '');
  const missing = req.replace.filter(r => !text.includes(r.text.replace(/\s+/g, '').slice(0, 40)) && !text.includes(r.text.slice(0, 40)));
  console.log(`https://note.com/wise_ivy1277/n/${key}  status=${after.status}  tags=${(after.hashtag_notes || []).length}`);
  if (missing.length) { console.error(`VERIFY FAILED: ${missing.length} paragraph(s) not in the public body`); process.exit(4); }
  console.log('VERIFY OK');
})();
