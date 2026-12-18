// append-note-link.js — add a short pointer (a few paragraphs + one text link) at the END of a published note.
// Usage: node src/append-note-link.js <noteKey> <json> [--dry]
//   json: { "lines": ["text", ...], "link": { "text": "anchor text", "url": "https://..." } }
// Title, cover, hashtags and the existing body are left alone: the cursor goes to the very end of the body,
// then a blank line, the lines (one paragraph each) and the anchor text as a real link are typed, and the
// note is updated. The public body is saved first (APPEND_BACKUP_DIR, default data/note-backups) and the
// result is checked against it; the note is not saved when the editor does not show what the public note has.
// --dry stops on the publish settings screen, before the 更新する click (screenshot: APPEND_SHOT or the backup dir).
// A note that already contains the link URL is skipped.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const AUTH = path.join(ROOT, 'config/note-auth.json');
const args = process.argv.slice(2);
const dry = args.includes('--dry');
const [key, jsonPath] = args.filter(a => a !== '--dry');
if (!key || !jsonPath) { console.error('Usage: node append-note-link.js <noteKey> <json> [--dry]'); process.exit(1); }
const req = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
const lines = (req.lines || []).map(String);
const link = req.link;
if (!link?.text || !/^https?:\/\//.test(link?.url || '')) { console.error('json needs link.text and link.url'); process.exit(1); }
const OUT = process.env.APPEND_BACKUP_DIR || path.join(ROOT, 'data/note-backups');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const n = (s, re) => (String(s).match(re) || []).length;
const plain = html => String(html).replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, '');
const facts = d => ({ status: d.status, title: d.name, tags: (d.hashtag_notes || []).length, eyecatch: d.eyecatch, price: d.price,
  img: n(d.body, /<img[\s>]/g), a: n(d.body, /<\/a>/g), pr: n(d.body, /（PR）/g), text: plain(d.body) });
const added = plain(lines.join('') + link.text);

(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ storageState: AUTH, locale: 'ja-JP', viewport: { width: 1280, height: 900 },
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36' });
  const fail = async (msg, code = 1) => { console.error(msg); await browser.close(); process.exit(code); };
  const getNote = async () => (await (await ctx.request.get(`https://note.com/api/v3/notes/${key}`)).json()).data;

  // 0) public state + backup
  const cur = await getNote();
  if (!cur || cur.status !== 'published') await fail('note not found or not published');
  if (String(cur.body).includes(link.url)) { console.log(`SKIP: ${key} already contains ${link.url}`); await browser.close(); return; }
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, `${key}-before.html`), cur.body);
  const b = facts(cur);
  console.log(`Before: "${b.title}" tags=${b.tags} img=${b.img} a=${b.a} PR=${b.pr} textLen=${b.text.length}`);

  // 1) editor: it must show the same body as the public note (or that body plus this exact block, left
  //    behind as an unpublished draft by an earlier --dry run)
  const page = await ctx.newPage();
  const shot = name => page.screenshot({ path: process.env.APPEND_SHOT && name === 'dry' ? process.env.APPEND_SHOT : path.join(OUT, `${key}-${name}.png`) }).catch(() => {});
  await page.goto(`https://editor.note.com/notes/${key}/edit/`, { waitUntil: 'networkidle', timeout: 120000 });
  await page.waitForSelector('.ProseMirror', { timeout: 60000 }).catch(() => {});
  await sleep(6000);
  if (!(await page.locator('.ProseMirror').count())) await fail('editor did not load');
  const dom = () => page.evaluate(url => { const pm = document.querySelector('.ProseMirror');
    const blocks = [...pm.children].filter(e => !e.classList.contains('ProseMirror-widget'));
    return { img: pm.querySelectorAll('figure img').length, a: pm.querySelectorAll('a[href]').length, text: pm.innerText,
      title: document.querySelector('textarea[placeholder="記事タイトル"]')?.value,
      ours: [...pm.querySelectorAll('a[href]')].filter(x => x.getAttribute('href') === url).map(x => x.textContent),
      tail: blocks.slice(-8).map(e => ({ tag: e.tagName, text: e.innerText.trim(), links: [...e.querySelectorAll('a[href]')].map(x => x.getAttribute('href')) })) }; }, link.url);
  const tailOk = d => {   // the last blocks are: (empty p), one p per line without a link, one p that is only our link
    const t = d.tail.slice(-(lines.length + 2));
    return t.length === lines.length + 2 && t.every(x => x.tag === 'P') && t[0].text === '' &&
      lines.every((l, i) => t[i + 1].text === l && t[i + 1].links.length === 0) &&
      t[t.length - 1].text === link.text && t[t.length - 1].links.length === 1 && t[t.length - 1].links[0] === link.url &&
      d.ours.length === 1 && d.ours[0] === link.text;
  };
  const d0 = await dom();
  const same = (d, extra) => d.title === b.title && d.img === b.img && d.a === b.a + (extra ? 1 : 0) && plain(d.text) === b.text + (extra ? added : '');
  let resumed = false;
  if (same(d0, true) && tailOk(d0)) { resumed = true; console.log('Editor already holds the block (unpublished draft from an earlier run) — not typing it again'); }
  else if (!same(d0, false)) {
    await shot('editor-mismatch');
    await fail(`editor content differs from the public note — nothing saved (editor: img=${d0.img} a=${d0.a} textLen=${plain(d0.text).length} title="${d0.title}"; public: img=${b.img} a=${b.a} textLen=${b.text.length})`, 2);
  }
  console.log(`Editor ${resumed ? "= public note + the block" : "matches the public note"}: img=${d0.img} a=${d0.a} textLen=${plain(d0.text).length}`);

  // 2) type the block at the very end
  if (!resumed) {
    const last = page.locator('.ProseMirror > *:not(.ProseMirror-widget)').last();
    await last.scrollIntoViewIfNeeded(); await last.click(); await sleep(300);
    await page.keyboard.press('Control+End'); await sleep(300);
    // In note's editor one Enter at the end of a paragraph may only add a line break (a second one turns it
    // into a new paragraph), so press until the number of blocks grows.
    const blocks = () => page.evaluate(() => [...document.querySelector('.ProseMirror').children].filter(e => !e.classList.contains('ProseMirror-widget')).length);
    const newPara = async () => { const c = await blocks(); for (let i = 0; i < 2 && (await blocks()) === c; i++) { await page.keyboard.press('Enter'); await sleep(250); } return (await blocks()) === c + 1; };
    if (!(await newPara())) await fail('could not open a new paragraph at the end — nothing saved', 2);   // leaves the old last block
    if (!(await newPara())) await fail('could not add the blank line — nothing saved', 2);                  // the empty paragraph stays as the blank line
    for (const l of lines) { await page.keyboard.type(l, { delay: 3 }); await sleep(150); if (!(await newPara())) await fail('could not open a new paragraph — nothing saved', 2); }
    await page.keyboard.type(link.text, { delay: 3 }); await sleep(300);
    for (let i = 0; i < [...link.text].length; i++) await page.keyboard.press('Shift+ArrowLeft');
    await sleep(300);
    await page.evaluate(u => document.execCommand('createLink', false, u), link.url);
    await sleep(500);
    await page.keyboard.press('End'); await sleep(300);
  }
  const d1 = await dom();
  await page.locator('.ProseMirror > *:not(.ProseMirror-widget)').last().scrollIntoViewIfNeeded(); await sleep(400);
  await shot('editor-end');
  if (!(same(d1, true) && tailOk(d1))) {
    console.error(JSON.stringify(d1.tail.slice(-(lines.length + 3)), null, 1));
    console.error(await page.evaluate(() => [...document.querySelector('.ProseMirror').children].slice(-3).map(e => e.outerHTML).join('\n')));
    await fail(`the typed block is not what was asked (img=${d1.img} a=${d1.a}, expected a=${b.a + 1}) — nothing saved`, 2);
  }
  console.log(`Block typed: ${lines.length} paragraph(s) + link "${link.text}" → ${link.url}`);

  // 3) publish settings: hashtags must still be the same number
  for (let i = 0; i < 3 && !/\/publish/.test(page.url()); i++) {
    const go = page.locator('button').filter({ hasText: /公開に進む/ }).first();
    if (await go.count()) await go.click();
    await page.waitForURL(/\/publish/, { timeout: 30000 }).catch(() => {});
  }
  if (!/\/publish/.test(page.url())) await fail('the publish settings screen did not open');
  await page.locator('input[placeholder*="ハッシュタグ"]').first().waitFor({ timeout: 30000 }).catch(() => {}); await sleep(4000);
  const tagsNow = await page.evaluate(() => [...document.querySelectorAll('button')].filter(x => x.querySelector('[aria-label="削除"]')).length);
  console.log(`Publish settings: hashtags=${tagsNow} (public: ${b.tags})`);
  if (tagsNow !== b.tags) { await shot('settings-mismatch'); await fail('hashtag count on the settings screen differs from the public note — nothing saved', 2); }
  const upd = page.locator('button').filter({ hasText: /^(更新する|投稿する)$/ }).first();
  if (!(await upd.count())) await fail('update button not found');
  if (dry) { await shot('dry'); console.log(`DRY: stopped before "${(await upd.innerText()).trim()}"`); await browser.close(); return; }

  // 4) update
  const resp = page.waitForResponse(r => /\/api\/v\d\/(text_)?notes/.test(r.url()) && ['PUT', 'POST'].includes(r.request().method()), { timeout: 20000 }).catch(() => null);
  await upd.click();
  const r0 = await resp;
  if (r0) console.log(`update API: ${r0.status()} ${r0.url().slice(0, 80)} ${r0.ok() ? '' : (await r0.text()).slice(0, 300)}`);
  await sleep(9000);
  await shot('after-update');

  // 5) verify against the backup
  const after = await getNote();
  fs.writeFileSync(path.join(OUT, `${key}-after.html`), after.body);
  fs.writeFileSync(AUTH, JSON.stringify(await ctx.storageState(), null, 2));
  await browser.close();
  const a = facts(after);
  const tail = String(after.body).slice(String(after.body).lastIndexOf('<a '));
  const checks = {
    status: a.status === 'published', title: a.title === b.title, hashtags: a.tags === b.tags, eyecatch: a.eyecatch === b.eyecatch, price: a.price === b.price,
    images: a.img === b.img, links: a.a === b.a + 1, pr: a.pr === b.pr, text: a.text === b.text + added,
    linkLast: tail.includes(`href="${link.url}"`) && plain(tail) === plain(link.text),
  };
  console.log(`After:  status=${a.status} tags=${a.tags} img=${a.img} a=${a.a} PR=${a.pr} textLen=${a.text.length} (+${a.text.length - b.text.length}, expected +${added.length})`);
  console.log('Checks: ' + Object.entries(checks).map(([k, v]) => `${k}=${v ? 'ok' : 'FAILED'}`).join(' '));
  console.log(`https://note.com/wise_ivy1277/n/${key}`);
  if (Object.values(checks).some(v => !v)) { console.error('VERIFY FAILED — compare the -before.html and -after.html files'); process.exit(3); }
})().catch(e => { console.error(e.message); process.exit(1); });
