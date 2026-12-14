// refresh-article.js — give a published note a new title and thumbnail (body, images and tags are kept).
// Usage: node src/refresh-article.js <noteKey> <refresh.json> [--dry]
//   refresh.json: { "title": "新タイトル", "series": "career-stories", "cover": { style, main, em, sub, tag, ... } }
//   (title or cover may be omitted to change only one of them; "hashtags": [...] adds tags)
// Logs every change to data/note-stats/refresh-log.json with the views before the change, so
// fetch-stats.js can report views/day before vs after. --dry renders the cover and stops before saving.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { renderCover } = require('./cover');

const ROOT = path.join(__dirname, '..'), DIR = path.join(ROOT, 'data/note-stats');
const AUTH = path.join(ROOT, 'config/note-auth.json');
const [, , key, jsonPath, flag] = process.argv;
if (!key || !jsonPath) { console.error('Usage: node refresh-article.js <noteKey> <refresh.json> [--dry]'); process.exit(1); }
const req = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
const sleep = ms => new Promise(r => setTimeout(r, ms));
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);

(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ storageState: AUTH, locale: 'ja-JP', viewport: { width: 1280, height: 900 },
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36' });

  // current state (public API) — old title for the log, body text for the number check on the cover
  const cur = (await (await ctx.request.get(`https://note.com/api/v3/notes/${key}`)).json()).data;
  if (!cur || cur.status !== 'published') { console.error('note not found or not published'); process.exit(1); }
  const bodyText = String(cur.body || '').replace(/<[^>]+>/g, ' ');
  const newTitle = (req.title || cur.name).trim();

  // 1) cover
  let coverPath = null;
  if (req.cover) {
    coverPath = path.join(ROOT, 'images', `cover_refresh_${key}.png`);
    fs.mkdirSync(path.dirname(coverPath), { recursive: true });
    const pg = await ctx.newPage();
    const r = await renderCover(pg, { title: newTitle, body: bodyText, series: req.series, cover: req.cover, seriesLabel: req.seriesLabel }, coverPath);
    await pg.close();
    console.log(`Cover [${r.style}] ${coverPath} "${r.copy.lines.join(' / ')}" ${r.fs}px`);
    r.warnings.forEach(w => console.log('  warn: ' + w));
    if (r.errors.length) { r.errors.forEach(e => console.log('  ERROR: ' + e)); await browser.close(); process.exit(2); }
    req.cover.style = r.style;
  }
  if (flag === '--dry') { console.log(`DRY: "${cur.name}" → "${newTitle}"`); await browser.close(); return; }

  // 2) editor
  const page = await ctx.newPage();
  await page.goto(`https://editor.note.com/notes/${key}/edit/`, { waitUntil: 'networkidle', timeout: 60000 });
  await sleep(6000);
  if (!(await page.locator('.ProseMirror').count())) { console.error('editor did not load'); await browser.close(); process.exit(1); }
  const titleArea = page.locator('textarea[placeholder="記事タイトル"]').first();

  if (coverPath) {
    // remove the current eyecatch (the icon button on the image), then upload through the add-image button
    const eye = page.locator('main img[src*="assets.st-note.com"]').first();
    const eyeTop = await eye.evaluate(e => e.getBoundingClientRect().top).catch(() => 9999);
    const titleTop = await titleArea.evaluate(e => e.getBoundingClientRect().top);
    if (eyeTop < titleTop) {
      await eye.locator('xpath=ancestor::*[.//button][1]//button').first().click();
      await sleep(1500);
    }
    const addBtn = page.locator('button').filter({ has: page.locator('svg') }).filter({ hasNot: page.locator('img') });
    // the add-image button is the first icon button above the title inside the article column
    const box = await titleArea.boundingBox();
    let clicked = false;
    for (const b of await addBtn.all()) {
      const r = await b.boundingBox();
      if (r && r.y < box.y && r.y > 60 && r.x >= box.x - 10 && r.x < box.x + 200) { await b.click(); clicked = true; break; }
    }
    if (!clicked) { console.error('add-cover button not found'); await browser.close(); process.exit(1); }
    await sleep(1000);
    const [fc] = await Promise.all([page.waitForEvent('filechooser', { timeout: 10000 }), page.locator('text=画像をアップロード').first().click()]);
    await fc.setFiles(coverPath);
    await sleep(3000);
    const save = page.locator('.ReactModal__Overlay button').filter({ hasText: '保存' }).first();
    if (await save.count()) { await save.click(); await sleep(4000); }
    // the upload can take a while (spinner): poll up to ~20s before deciding
    let ok = false;
    for (let i = 0; i < 10 && !ok; i++) { ok = await page.evaluate(() => { const t = document.querySelector('textarea[placeholder="記事タイトル"]').getBoundingClientRect().top; return [...document.querySelectorAll('img')].some(i => /st-note\.com/.test(i.src) && i.getBoundingClientRect().top < t && i.getBoundingClientRect().width > 300); }); if (!ok) await sleep(2000); }
    if (!ok) { await page.screenshot({ path: path.join(ROOT, 'images', `refresh_fail_${key}.png`) }).catch(() => {}); console.error('cover was not set — nothing saved'); await browser.close(); process.exit(1); }
    console.log('Cover replaced');
  }
  if (req.title && newTitle !== cur.name) { await titleArea.fill(newTitle); await sleep(500); console.log('Title replaced'); }

  // 3) update
  await page.locator('button').filter({ hasText: /公開に進む/ }).first().click();
  await sleep(4000);
  if (req.hashtags?.length) {   // add tags (existing ones stay; note ignores duplicates)
    const tagInput = page.locator('input[placeholder*="タグ"]').first();
    if (await tagInput.count()) {
      const have = await page.evaluate(() => document.body.innerText);
      let n = 0; const room = 30 - (cur.hashtag_notes || []).length;   // note rejects the update above 30 tags
      for (const t of [...new Set(req.hashtags.map(t => String(t).replace(/^[#＃]/, '').trim()).filter(Boolean))]) {
        if (n >= room) break;
        if (have.includes('#' + t + '\n') || have.includes('#' + t + ' ')) continue;
        await tagInput.click(); await tagInput.fill(t); await page.keyboard.press('Enter'); await sleep(400); n++;
      }
      console.log(`Tags added: ${n}`);
    }
  }
  const upd = page.locator('button').filter({ hasText: /更新する|投稿する/ }).first();
  if (!(await upd.count())) { console.error('update button not found'); await browser.close(); process.exit(1); }
  const resp = page.waitForResponse(r => /\/api\/v\d\/(text_)?notes/.test(r.url()) && ['PUT', 'POST'].includes(r.request().method()), { timeout: 15000 }).catch(() => null);
  await upd.click();
  const r0 = await resp;
  if (r0) console.log(`update API: ${r0.status()} ${r0.url().slice(0, 80)} ${r0.ok() ? '' : (await r0.text()).slice(0, 300)}`);
  await sleep(1200);
  if (process.env.REFRESH_SHOT) await page.screenshot({ path: process.env.REFRESH_SHOT.replace('.png', '_early.png') });
  await sleep(8000);
  if (process.env.REFRESH_SHOT) await page.screenshot({ path: process.env.REFRESH_SHOT });

  // 4) verify + log
  const after = (await (await ctx.request.get(`https://note.com/api/v3/notes/${key}`)).json()).data;
  const stats = fs.existsSync(path.join(DIR, 'latest.json')) ? JSON.parse(fs.readFileSync(path.join(DIR, 'latest.json'), 'utf8')).notes.find(n => n.key === key) : null;
  fs.writeFileSync(AUTH, JSON.stringify(await ctx.storageState(), null, 2));
  await browser.close();
  console.log(`Title: ${after.name}`);
  console.log(`Eyecatch changed: ${after.eyecatch !== cur.eyecatch}`);
  console.log(`https://note.com/wise_ivy1277/n/${key}`);
  if ((req.title && after.name !== newTitle) || (coverPath && after.eyecatch === cur.eyecatch)) { console.error('VERIFY FAILED'); process.exit(3); }
  const log = fs.existsSync(path.join(DIR, 'refresh-log.json')) ? JSON.parse(fs.readFileSync(path.join(DIR, 'refresh-log.json'), 'utf8')) : [];
  log.push({ date: today, key, oldTitle: cur.name, newTitle: after.name, oldEyecatch: cur.eyecatch, newEyecatch: after.eyecatch, coverStyle: req.cover?.style || null,
    viewsBefore: stats?.views ?? null, perDayBefore: stats?.perDay ?? null });
  fs.mkdirSync(DIR, { recursive: true });
  fs.writeFileSync(path.join(DIR, 'refresh-log.json'), JSON.stringify(log, null, 1));

})().catch(e => { console.error(e.message); process.exit(1); });
