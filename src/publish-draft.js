// publish-draft.js — finish a draft that auto-publish-new.js saved but did not publish
// (e.g. the publish screen did not open). Adds the article's hashtags (≤30) and publishes.
// Usage: node src/publish-draft.js <draftKey> <article.json>
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const AUTH = path.join(__dirname, '../config/note-auth.json');
const [, , key, artPath] = process.argv;
if (!key || !artPath) { console.error('Usage: node publish-draft.js <draftKey> <article.json>'); process.exit(1); }
const art = JSON.parse(fs.readFileSync(artPath, 'utf8'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const b = await chromium.launch({ args: ['--no-sandbox'] });
  const ctx = await b.newContext({ storageState: AUTH, locale: 'ja-JP', viewport: { width: 1280, height: 900 },
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36' });
  const page = await ctx.newPage();
  await page.goto(`https://editor.note.com/notes/${key}/edit/`, { waitUntil: 'networkidle', timeout: 60000 });
  await sleep(6000);
  for (let i = 0; i < 3; i++) {
    const go = page.locator('button').filter({ hasText: /公開に進む/ }).first();
    if (await go.count()) { await go.click(); await sleep(5000); }
    if (await page.locator('input[placeholder*="タグ"]').count()) break;
  }
  const tagInput = page.locator('input[placeholder*="タグ"]').first();
  if (!(await tagInput.count())) { await page.screenshot({ path: '/tmp/publish-draft-fail.png' }); console.error('publish screen did not open'); process.exit(1); }
  const tags = [...new Set((art.hashtags || []).map(t => String(t).replace(/^[#＃]/, '').trim()).filter(Boolean))].slice(0, 30);
  for (const t of tags) { await tagInput.click(); await tagInput.fill(t); await page.keyboard.press('Enter'); await sleep(400); }
  console.log(`tags: ${tags.length}`);
  const resp = page.waitForResponse(r => /\/api\/v\d\/(text_)?notes/.test(r.url()) && ['PUT', 'POST'].includes(r.request().method()), { timeout: 20000 }).catch(() => null);
  await page.locator('button').filter({ hasText: /投稿する|更新する/ }).first().click();
  const r0 = await resp; if (r0) console.log(`API ${r0.status()} ${r0.ok() ? '' : (await r0.text()).slice(0, 200)}`);
  await sleep(9000);
  fs.writeFileSync(AUTH, JSON.stringify(await ctx.storageState(), null, 2));
  await b.close();
  const d = (await (await fetch(`https://note.com/api/v3/notes/${key}`)).json()).data;
  console.log(d?.status, d?.name, (d?.hashtag_notes || []).length);
  if (d?.status !== 'published') process.exit(3);
})().catch(e => { console.error(e.message); process.exit(1); });
