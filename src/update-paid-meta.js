// update-paid-meta.js — change the title and/or replace the hashtags of a PUBLISHED paid note,
// leaving body, price, refund, paywall line and cover as they are.
// Usage: node src/update-paid-meta.js <noteKey> <meta.json> [--dry]
//   meta.json: { "title": "新タイトル", "hashtags": ["AI活用", ...] }   (hashtags = the complete new set)
// --dry goes through every screen, takes screenshots and stops before 更新する/投稿する (note autosaves the
// new title as an unpublished edit; a later real run accepts that state).
// After updating it checks (logged out): status, price, refund, eyecatch, title, tags, and that the
// public body still ends at the same last free paragraph and reports the same paid length.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const AUTH = path.join(__dirname, '../config/note-auth.json');
const SHOT = process.env.PAID_SHOT_DIR || '/tmp/claude-0/s/166361927065/scratchpad/paid-meta';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36';
const [, , key, metaPath, flag] = process.argv;
const dry = flag === '--dry';
if (!/^n[0-9a-f]{8,}$/.test(key || '') || !metaPath) { console.error('Usage: node src/update-paid-meta.js <noteKey> <meta.json> [--dry]'); process.exit(1); }
const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
const want = meta.hashtags ? [...new Set(meta.hashtags.map(t => String(t).replace(/^[#＃]/, '').trim()).filter(Boolean))] : null;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const plain = h => String(h || '').replace(/<[^>]+>/g, '').replace(/\s/g, '');

async function publicState(browser) {
  const anon = await browser.newContext({ locale: 'ja-JP', userAgent: UA });
  const d = (await (await anon.request.get(`https://note.com/api/v3/notes/${key}?ts=${Date.now()}`)).json()).data || {};
  await anon.close();
  const t = plain(d.body);
  return { status: d.status, name: d.name, price: d.price, refund: d.is_refund, eyecatch: d.eyecatch, remained: d.remained_char_num,
    tags: (d.hashtag_notes || []).map(h => (h.hashtag?.name || '').replace(/^#/, '')), tail: t.slice(-60), len: t.length };
}

(async () => {
  fs.mkdirSync(SHOT, { recursive: true });
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ storageState: AUTH, locale: 'ja-JP', viewport: { width: 1280, height: 900 }, userAgent: UA });
  const page = await ctx.newPage();
  const shot = async n => { const f = path.join(SHOT, `${key}-${n}.png`); await page.screenshot({ path: f, fullPage: n.includes('full') }); console.log(`  screenshot: ${f}`); };
  const bye = async (msg, code) => { if (msg) console.error(msg); try { fs.writeFileSync(AUTH, JSON.stringify(await ctx.storageState(), null, 2)); } catch (e) {} await browser.close(); process.exit(code); };
  try {
    const before = await publicState(browser);
    console.log('Before:', JSON.stringify({ ...before, tags: before.tags.length }));
    if (before.status !== 'published' || !before.price) await bye('not a published paid note — refusing', 1);
    fs.writeFileSync(path.join(SHOT, `${key}-before.json`), JSON.stringify(before, null, 2));

    // 1) editor: title
    await page.goto(`https://editor.note.com/notes/${key}/edit/`, { waitUntil: 'networkidle', timeout: 120000 });
    await page.waitForSelector('.ProseMirror', { timeout: 60000 }); await sleep(6000);
    const titleArea = page.locator('textarea[placeholder="記事タイトル"]').first();
    const curTitle = await titleArea.inputValue();
    if (curTitle !== before.name && curTitle !== meta.title) await bye(`editor title "${curTitle}" differs from the public title — unpublished edits exist, refusing`, 3);
    const edPlain = plain(await page.locator('.ProseMirror').first().innerHTML());
    if (!edPlain.includes(before.tail)) await bye('the editor body does not contain the public free part — refusing', 3);
    if (meta.title && meta.title !== curTitle) { await titleArea.fill(meta.title); await sleep(600); console.log(`Title: ${curTitle} → ${meta.title}`); }

    // 2) publish settings: tags
    for (let i = 0; i < 3 && !/\/publish/.test(page.url()); i++) {
      const go = page.locator('button').filter({ hasText: /公開に進む/ }).first();
      if (await go.count()) await go.click();
      await page.waitForURL(/\/publish/, { timeout: 30000 }).catch(() => {});
    }
    if (!/\/publish/.test(page.url())) await bye('publish settings did not open', 1);
    const tagInput = page.locator('input[placeholder*="ハッシュタグ"]').first();
    await tagInput.waitFor({ timeout: 30000 }); await sleep(4000);
    const applied = () => page.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.querySelector('[aria-label="削除"]')).map(b => b.textContent.trim().replace(/^#/, '')));
    if (want) {
      for (let guard = 0; guard < 60; guard++) {
        const extra = (await applied()).find(t => !want.includes(t));
        if (!extra) break;
        await page.evaluate(t => { const b = [...document.querySelectorAll('button')].find(b => b.querySelector('[aria-label="削除"]') && b.textContent.trim().replace(/^#/, '') === t); (b.querySelector('[aria-label="削除"]').closest('button,span,svg') || b).dispatchEvent(new MouseEvent('click', { bubbles: true })); }, extra);
        await sleep(350);
      }
      for (const t of want) if (!(await applied()).includes(t)) { await tagInput.click(); await tagInput.fill(t); await sleep(250); await page.keyboard.press('Enter'); await sleep(600); }
      const now = await applied();
      console.log(`Tags now (${now.length}): ${now.map(t => '#' + t).join(' ')}`);
      if (now.length !== want.length || want.some(t => !now.includes(t))) { await shot('FAILED-tags'); await bye('tags are not exactly the wanted set — not saving', 3); }
    }
    // paid settings must be untouched
    const paid = await page.locator('#paid').isChecked().catch(() => null);
    const priceNow = (await page.locator('#price').inputValue().catch(() => '')).replace(/[^\d]/g, '');
    console.log(`Paid settings on screen: 有料=${paid} price=${priceNow}`);
    if (!paid || priceNow !== String(before.price)) { await shot('FAILED-paid'); await bye('paid settings on screen differ from the public note — not saving', 3); }
    if (dry) await shot('1-settings-full');

    // 3) 有料エリア設定 → the line must still sit after the same paragraph
    const next = page.locator('button').filter({ hasText: /^有料エリア設定$/ }).first();
    if (await next.count()) {
      await next.click();
      await page.waitForSelector('#paywall-line', { timeout: 60000 }); await sleep(4000);
      const before40 = await page.evaluate(() => { const w = document.querySelector('#paywall-line').closest('.ProseMirror-widget'); let p = w.previousElementSibling; while (p && !(p.innerText || '').trim()) p = p.previousElementSibling; return (p ? p.innerText : '').replace(/\s/g, '').slice(-40); });
      console.log(`Paywall line after: …${before40}`);
      if (!before.tail.endsWith(before40.slice(-20))) { await shot('FAILED-line'); await bye('the paywall line is not after the current last free paragraph — not saving', 3); }
      if (dry) { await page.locator('#paywall-line').evaluate(e => e.scrollIntoView({ block: 'center' })); await sleep(800); await shot('2-paywall'); }
    }
    const upd = page.locator('button').filter({ hasText: /^(更新する|投稿する)$/ }).first();
    if (!(await upd.count())) { await shot('FAILED-button'); await bye('更新する/投稿する button not found', 1); }
    if (dry) { console.log(`DRY RUN: stopped before "${(await upd.innerText()).trim()}". Nothing saved.`); await bye('', 0); }

    await upd.click();
    for (let i = 0; i < 10; i++) {
      await sleep(2000);
      const ok = page.locator('.ReactModal__Overlay button').filter({ hasText: /^(更新する|投稿する|OK|はい)$/ }).first();
      if (await ok.count()) { await ok.click(); console.log('  confirmed the dialog'); }
    }
    await sleep(4000);
    const after = await publicState(browser);
    const checks = {
      status: after.status === 'published', price: after.price === before.price, refund: after.refund === before.refund,
      eyecatch: after.eyecatch === before.eyecatch, title: after.name === (meta.title || before.name),
      tags: !want || (after.tags.length === want.length && want.every(t => after.tags.includes(t))),
      paywall: after.tail === before.tail && after.remained === before.remained,
    };
    console.log('After:', JSON.stringify({ ...after, tags: after.tags }));
    console.log('Checks:', Object.entries(checks).map(([k, v]) => `${k}=${v ? 'ok' : 'NG'}`).join(' '));
    await bye('', Object.values(checks).every(Boolean) ? 0 : 5);
  } catch (e) { console.error(e); await bye('', 1); }
})();
