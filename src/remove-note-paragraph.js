// remove-note-paragraph.js — delete ONE paragraph (found by its id) from a published note and update it.
// Usage: node src/remove-note-paragraph.js <noteKey> <paragraphId> <exactText> [--dry]
// The paragraph must contain exactly <exactText>. Everything else (title, cover, hashtags, other blocks) is
// checked to be unchanged after the update. Backups go to data/note-backups (<key>-before/-after-remove.html).
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const AUTH = path.join(ROOT, 'config/note-auth.json');
const args = process.argv.slice(2);
const dry = args.includes('--dry');
const [key, pid, want] = args.filter(a => a !== '--dry');
if (!key || !pid || !want) { console.error('Usage: node remove-note-paragraph.js <noteKey> <paragraphId> <exactText> [--dry]'); process.exit(1); }
const OUT = process.env.APPEND_BACKUP_DIR || path.join(ROOT, 'data/note-backups');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const n = (s, re) => (String(s).match(re) || []).length;
const plain = html => String(html).replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, '');
const facts = d => ({ status: d.status, title: d.name, tags: (d.hashtag_notes || []).length, eyecatch: d.eyecatch, price: d.price,
  img: n(d.body, /<img[\s>]/g), a: n(d.body, /<\/a>/g), pr: n(d.body, /（PR）/g), text: plain(d.body) });

(async () => {
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ storageState: AUTH, locale: 'ja-JP', viewport: { width: 1280, height: 900 },
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36' });
  const fail = async (msg, code = 1) => { console.error(msg); await browser.close(); process.exit(code); };
  const getNote = async () => (await (await ctx.request.get(`https://note.com/api/v3/notes/${key}`)).json()).data;

  // 0) public state + backup
  const cur = await getNote();
  if (!cur || cur.status !== 'published') await fail('note not found or not published');
  const m = String(cur.body).match(new RegExp(`<p[^>]*id="${pid}"[^>]*>([\\s\\S]*?)</p>`));
  if (!m) { console.log(`SKIP: paragraph ${pid} is not in ${key}`); await browser.close(); return; }
  if (plain(m[1]) !== plain(want)) await fail(`paragraph text is "${plain(m[1])}", not "${want}" — nothing changed`, 2);
  const removedLinks = n(m[1], /<\/a>/g), removed = plain(m[1]);
  const expText = plain(String(cur.body).replace(m[0], ''));   // position-exact: the same words may appear elsewhere
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, `${key}-before-remove.html`), cur.body);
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
  const dom = () => page.evaluate(() => { const pm = document.querySelector('.ProseMirror');
    return { img: pm.querySelectorAll('figure img').length, a: pm.querySelectorAll('a[href]').length, text: pm.innerText,
      title: document.querySelector('textarea[placeholder="記事タイトル"]')?.value }; });
  const d0 = await dom();
  // an earlier --dry run leaves the removal behind as an unpublished draft: accept exactly that state
  const resumed = d0.title === b.title && d0.img === b.img && d0.a === b.a - removedLinks && plain(d0.text) === expText;
  if (resumed) console.log('Editor already holds the removal (draft from an earlier --dry run)');
  else if (!(d0.title === b.title && d0.img === b.img && d0.a === b.a && plain(d0.text) === b.text)) {
    await shot('editor-mismatch');
    await fail(`editor content differs from the public note — nothing saved (editor a=${d0.a} textLen=${plain(d0.text).length}; public a=${b.a} textLen=${b.text.length})`, 2);
  }
  // 2) select the paragraph's text, delete it, then remove the now-empty paragraph
  if (!resumed) {
  const ok = await page.evaluate(id => { const el = document.querySelector(`.ProseMirror [id="${id}"], .ProseMirror [name="${id}"]`);
    if (!el) return false; el.scrollIntoView({ block: 'center' }); const r = document.createRange(); r.selectNodeContents(el);
    const s = getSelection(); s.removeAllRanges(); s.addRange(r); return true; }, pid);
  if (!ok) await fail('paragraph not found in the editor — nothing saved', 2);
  await sleep(400); await page.keyboard.press('Backspace'); await sleep(400); await page.keyboard.press('Backspace'); await sleep(600);
  }
  const d1 = await dom();
  await shot('editor-removed');
  const exp = expText;
  if (!(d1.img === b.img && d1.a === b.a - removedLinks && plain(d1.text) === exp)) {
    await fail(`the editor does not show exactly one paragraph removed (a=${d1.a}, expected ${b.a - removedLinks}; textLen=${plain(d1.text).length}, expected ${exp.length}) — nothing saved`, 2);
  }
  console.log(`Removed in editor: "${removed}" (${removedLinks} link)`);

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
  fs.writeFileSync(path.join(OUT, `${key}-after-remove.html`), after.body);
  fs.writeFileSync(AUTH, JSON.stringify(await ctx.storageState(), null, 2));
  await browser.close();
  const a = facts(after);
  const checks = {
    status: a.status === 'published', title: a.title === b.title, hashtags: a.tags === b.tags, eyecatch: a.eyecatch === b.eyecatch, price: a.price === b.price,
    images: a.img === b.img, links: a.a === b.a - removedLinks, pr: a.pr === b.pr, text: a.text === expText, gone: !String(after.body).includes(`id="${pid}"`),
  };
  console.log(`After:  status=${a.status} tags=${a.tags} img=${a.img} a=${a.a} PR=${a.pr} textLen=${a.text.length} (${a.text.length - b.text.length}, expected -${removed.length})`);
  console.log('Checks: ' + Object.entries(checks).map(([k, v]) => `${k}=${v ? 'ok' : 'FAILED'}`).join(' '));
  console.log(`https://note.com/wise_ivy1277/n/${key}`);
  if (Object.values(checks).some(v => !v)) { console.error('VERIFY FAILED — compare the -before.html and -after.html files'); process.exit(3); }
})().catch(e => { console.error(e.message); process.exit(1); });
