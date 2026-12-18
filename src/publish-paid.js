// publish-paid.js — build a long PAID note.com article as a draft, then (separately) publish it.
//
//   node src/publish-paid.js draft <article.json> [--into <emptyDraftKey>]
//       Creates a NEW draft (never touches existing notes), uploads images / cover / file attachments,
//       saves the whole body in one draft_save call, prints the note key + editor URL and verifies
//       the saved draft (API re-read + a look at it in the editor).
//   node src/publish-paid.js publish <noteKey> <article.json> [--dry]
//       Opens the draft, goes to the publish screen, sets hashtags, 有料 + price, 返金, checks the
//       paywall line, and publishes. With --dry it stops BEFORE the final 投稿する click and saves
//       screenshots of every settings screen to SHOT_DIR.
//   node src/publish-paid.js verify <noteKey> <article.json>
//       Read-only: re-reads the draft through the API and compares it with article.json.
//
// article.json: { title, price, refundable, hashtags[], cover, blocks[], magazine? }  (magazine: a key of series-config.json → magazines, e.g. "ai-app")
//   blocks: {t:'h2'|'h3'|'p'|'quote'|'code', text} {t:'ul'|'ol', items[]} {t:'img', path, alt}
//           {t:'hr'} {t:'paywall'} (exactly one) {t:'file', path}
//   inline markup in p / list items / quote: **bold**, [text](https://url), "\n" = soft break.
//
// How it works (found by recording the editor's own requests):
//   POST /api/v1/text_notes {template_key:null}                 -> the editor does this itself on /new/
//   POST /api/v3/images/upload/presigned_post (filename)        -> S3 form fields; POST the file to S3
//   POST /api/v2/attachments/upload                             -> done through the editor's ファイル menu
//   POST /api/v1/text_notes/draft_save?id=<id>&is_temp_saved=true
//        { body: "<p name=uuid id=uuid>…", body_length, name, separator, index, is_lead_form }
//        separator = name of the last block BEFORE the paywall line.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { addToMagazine } = require('./note-magazine');

const AUTH = path.join(__dirname, '../config/note-auth.json');
const SHOT_DIR = process.env.PAID_SHOT_DIR || '/tmp/claude-0/s/166361927065/scratchpad/paid-publish';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36';
const API_HEADERS = { 'x-requested-with': 'XMLHttpRequest', origin: 'https://editor.note.com', referer: 'https://editor.note.com/' };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const uuid = () => crypto.randomUUID();
const die = (msg, code = 1) => { console.error('ERROR: ' + msg); process.exit(code); };

// ---------- article → HTML ----------
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const escAttr = s => esc(s).replace(/"/g, '&quot;');

// **bold**, [text](url), \n → <br>. Bold may wrap a link; anything else is literal text.
function inline(text) {
  const link = s => {
    let out = '', last = 0, m;
    const re = /\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g;
    while ((m = re.exec(s))) {
      out += esc(s.slice(last, m.index)) + `<a href="${escAttr(m[2])}">${esc(m[1])}</a>`;
      last = re.lastIndex;
    }
    return out + esc(s.slice(last));
  };
  const parts = String(text).split(/\*\*([^*\n]+?)\*\*/);
  let html = '';
  for (let i = 0; i < parts.length; i++) {
    if (!parts[i]) continue;
    html += i % 2 ? `<strong>${link(parts[i])}</strong>` : link(parts[i]);
  }
  return html.replace(/\r?\n/g, '<br>');
}
const plain = text => String(text).replace(/\*\*([^*\n]+?)\*\*/g, '$1').replace(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g, '$1');

function imageSize(file) {
  const b = fs.readFileSync(file);
  if (b.slice(1, 4).toString() === 'PNG') return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  if (b[0] === 0xff && b[1] === 0xd8) {
    let o = 2;
    while (o < b.length) {
      if (b[o] !== 0xff) { o++; continue; }
      const mk = b[o + 1];
      if (mk >= 0xc0 && mk <= 0xcf && mk !== 0xc4 && mk !== 0xc8 && mk !== 0xcc) return { w: b.readUInt16BE(o + 7), h: b.readUInt16BE(o + 5) };
      o += 2 + b.readUInt16BE(o + 2);
    }
  }
  if (b.slice(0, 3).toString() === 'GIF') return { w: b.readUInt16LE(6), h: b.readUInt16LE(8) };
  return null;
}

// Returns { html, separator, expect } — expect holds the counts used for verification.
function buildBody(art, imgUrls, fileEmbeds) {
  const out = [];
  let separator = null, lastName = null, afterPaywallText = null, beforePaywallText = null, wantAfter = false;
  const exp = { h2: 0, h3: 0, images: 0, code: 0, codeLines: 0, li: 0, links: 0, bold: 0, quotes: 0, files: 0, hr: 0, text: '', codeTexts: [] };
  const wrap = (tag, inner, extra = '') => { const n = uuid(); lastName = n; return `<${tag}${extra} name="${n}" id="${n}">${inner}</${tag}>`; };
  const note = (b, txt) => {
    exp.text += txt;
    if (wantAfter && txt.trim()) { afterPaywallText = txt.trim().split('\n')[0].slice(0, 40); wantAfter = false; }
    if (txt.trim() && separator === null) beforePaywallText = txt.trim().split('\n').pop().slice(-40);
  };
  const countInline = t => { exp.links += (String(t).match(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g) || []).length; exp.bold += (String(t).match(/\*\*([^*\n]+?)\*\*/g) || []).length; };
  for (const [i, b] of art.blocks.entries()) {
    switch (b.t) {
      case 'h2': case 'h3': exp[b.t]++; out.push(wrap(b.t, esc(plain(b.text)))); note(b, plain(b.text)); break;
      case 'p': countInline(b.text); out.push(wrap('p', inline(b.text))); note(b, plain(b.text)); break;
      case 'ul': case 'ol': {
        const items = b.items.map(it => { countInline(it); exp.li++; const n = uuid(); return `<li><p name="${n}" id="${n}">${inline(it)}</p></li>`; }).join('');
        out.push(wrap(b.t, items, b.t === 'ol' ? ' data-start="1"' : '')); note(b, b.items.map(plain).join('\n')); break;
      }
      case 'quote': { countInline(b.text); exp.quotes++; const n = uuid(); out.push(wrap('figure', `<blockquote><p name="${n}" id="${n}">${inline(b.text)}</p></blockquote><figcaption></figcaption>`)); note(b, plain(b.text)); break; }
      case 'code': exp.code++; exp.codeTexts.push(b.text); exp.codeLines += b.text.split('\n').length; out.push(wrap('pre', `<code>${esc(b.text)}</code>`)); note(b, b.text); break;
      case 'hr': { exp.hr++; const n = uuid(); lastName = n; out.push(`<hr name="${n}" id="${n}">`); break; }
      case 'img': {
        exp.images++;
        const u = imgUrls[b.path]; if (!u) die(`image not uploaded: ${b.path}`);
        const sz = imageSize(b.path) || { w: 620, h: 0 };
        const w = Math.min(620, sz.w), h = sz.h ? Math.round(sz.h * w / sz.w) : 0;
        out.push(wrap('figure', `<img src="${escAttr(u)}" alt="${escAttr(b.alt || '')}" width="${w}"${h ? ` height="${h}"` : ''} contenteditable="false" draggable="false"><figcaption></figcaption>`));
        break;
      }
      case 'file': {
        exp.files++;
        const e = fileEmbeds[b.path]; if (!e) die(`file not uploaded: ${b.path}`);
        out.push(wrap('figure', e.html_for_embed, ` embedded-service="attachment" embedded-content-key="${escAttr(e.embedded_content_key)}"`));
        break;
      }
      case 'paywall':
        if (separator !== null) die('more than one paywall block');
        if (!lastName) die('paywall cannot be the first block');
        separator = lastName; wantAfter = true; exp.paywallIndex = i; break;
      default: die(`unknown block type "${b.t}" at index ${i}`);
    }
  }
  if (separator === null) die('article.json has no {"t":"paywall"} block');
  exp.beforePaywallText = beforePaywallText; exp.afterPaywallText = afterPaywallText;
  exp.textLen = [...exp.text.replace(/\s/g, '')].length;
  return { html: out.join(''), separator, expect: exp };
}

function loadArticle(p) {
  if (!p || !fs.existsSync(p)) die(`article.json not found: ${p}`);
  const art = JSON.parse(fs.readFileSync(p, 'utf8'));
  if (!art.title || !Array.isArray(art.blocks)) die('article.json needs title and blocks');
  if (art.blocks.filter(b => b.t === 'paywall').length !== 1) die('article.json must contain exactly one {"t":"paywall"} block');
  if (!Number.isInteger(art.price) || art.price < 100 || art.price > 50000) die(`price ${art.price} is outside 100–50000`);
  for (const b of art.blocks) if ((b.t === 'img' || b.t === 'file') && !fs.existsSync(b.path)) die(`missing file: ${b.path}`);
  if (art.cover && !fs.existsSync(art.cover)) die(`missing cover: ${art.cover}`);
  const pw = art.blocks.findIndex(b => b.t === 'paywall');
  for (const [i, b] of art.blocks.entries()) if (b.t === 'file' && i < pw) console.log(`  warn: file attachment at block ${i} is in the FREE part`);
  return art;
}

// ---------- browser helpers ----------
async function openBrowser() {
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const ctx = await browser.newContext({ storageState: AUTH, locale: 'ja-JP', viewport: { width: 1280, height: 900 }, userAgent: UA });
  const page = await ctx.newPage();
  return { browser, ctx, page };
}
async function closeBrowser({ browser, ctx }) {
  try { fs.writeFileSync(AUTH, JSON.stringify(await ctx.storageState(), null, 2)); } catch (e) {}
  await browser.close();
}
async function retry(label, fn, tries = 4) {
  let err;
  for (let i = 0; i < tries; i++) {
    try { return await fn(i); } catch (e) { err = e; console.log(`  ${label}: attempt ${i + 1} failed (${String(e.message).slice(0, 120)})`); await sleep(3000 * 2 ** i); }
  }
  throw new Error(`${label} failed after ${tries} attempts: ${err.message}`);
}
async function getDraft(ctx, key) {
  return retry('read draft', async () => {
    const r = await ctx.request.get(`https://note.com/api/v3/notes/${key}?draft=true&draft_reedit=false&ts=${Date.now()}`, { headers: API_HEADERS });
    if (!r.ok()) throw new Error(`GET note ${r.status()} ${(await r.text()).slice(0, 200)}`);
    return (await r.json()).data;
  });
}

async function uploadImage(ctx, file) {
  const filename = path.basename(file).replace(/[^\w.\-]/g, '_');
  return retry(`upload ${path.basename(file)}`, async () => {
    const r = await ctx.request.post('https://note.com/api/v3/images/upload/presigned_post', { headers: API_HEADERS, multipart: { filename } });
    if (!r.ok()) throw new Error(`presigned_post ${r.status()} ${(await r.text()).slice(0, 200)}`);
    const d = (await r.json()).data;
    const ext = path.extname(file).toLowerCase();
    const mimeType = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp' }[ext] || 'application/octet-stream';
    const s3 = await ctx.request.post(d.action, { multipart: { ...d.post, file: { name: filename, mimeType, buffer: fs.readFileSync(file) } } });
    if (s3.status() >= 300) throw new Error(`S3 ${s3.status()} ${(await s3.text()).slice(0, 200)}`);
    const head = await ctx.request.get(d.url, { headers: { referer: 'https://editor.note.com/', accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8' } });   // the CDN answers 403 without these
    if (!head.ok()) throw new Error(`uploaded image not readable: ${head.status()}`);
    return d.url;
  });
}

// "+" menu of the empty line the caret is on → click the entry called `name`.
async function plusMenu(page, name) {
  const caretY = await page.evaluate(() => { const r = getSelection().getRangeAt(0); const el = r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentElement; return el.getBoundingClientRect().top; });
  let best = null, bestD = Infinity;
  for (const b of await page.locator('.sc-876c5825-1').all()) { const bb = await b.boundingBox(); if (bb && Math.abs(bb.y - caretY) < bestD) { bestD = Math.abs(bb.y - caretY); best = b; } }
  if (!best) throw new Error('editor "+" button not found');
  await best.click({ force: true }); await sleep(1200);
  const btn = page.locator('button').filter({ hasText: new RegExp('^' + name + '$') }).first();
  if (!(await btn.count())) { await page.keyboard.press('Escape'); throw new Error(`menu entry "${name}" not found`); }
  return btn;
}

// Files go to the file chooser as in-memory payloads: with a path, a non-ASCII file name
// (配布用_….zip) is silently dropped by the headless browser and the editor never uploads it.
const MIME = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp', '.zip': 'application/zip', '.pdf': 'application/pdf' };
const asPayload = f => ({ name: path.basename(f), mimeType: MIME[path.extname(f).toLowerCase()] || 'application/octet-stream', buffer: fs.readFileSync(f) });

async function setCover(page, cover) {
  const coverBtn = page.locator('.sc-bd7e047a-0 button').first();
  if (!(await coverBtn.count())) throw new Error('cover button not found');
  await coverBtn.click(); await sleep(1000);
  const [fc] = await Promise.all([page.waitForEvent('filechooser', { timeout: 10000 }), page.locator('text=画像をアップロード').first().click()]);
  const resp = page.waitForResponse(r => /image_upload\/note_eyecatch/.test(r.url()), { timeout: 60000 });
  await fc.setFiles(asPayload(cover)); await sleep(3000);
  const save = page.locator('.ReactModal__Overlay button').filter({ hasText: '保存' }).first();
  if (await save.count()) await save.click();
  const r = await resp;
  if (!r.ok()) throw new Error(`eyecatch upload ${r.status()} ${(await r.text()).slice(0, 200)}`);
  await sleep(3000);
  return (await r.json()).data.url;
}

// ---------- verification ----------
const unesc = s => s.replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
// Saved body → list of top-level blocks { tag, name, html, text } (file cards have no text).
function splitBlocks(html) {
  const blocks = []; const re = /<(\/?)(p|h2|h3|ul|ol|figure|pre|hr)(?=[\s>])[^>]*>/g;
  let depth = 0, start = 0, m;
  while ((m = re.exec(html))) {
    if (m[2] === 'hr') { if (depth === 0) blocks.push({ tag: 'hr', html: m[0] }); continue; }
    if (!m[1]) { if (depth === 0) start = m.index; depth++; }
    else if (--depth === 0) blocks.push({ tag: m[2], html: html.slice(start, re.lastIndex) });
  }
  for (const b of blocks) {
    b.name = (b.html.match(/^<[a-z0-9]+[^>]*? name="([^"]+)"/) || [])[1] || null;
    b.file = /^<figure[^>]*embedded-service="attachment"/.test(b.html);
    b.text = b.file ? '' : unesc(b.html.replace(/<br[^>]*>/g, '\n').replace(/<\/(p|li)>/g, '\n').replace(/<[^>]+>/g, '')).replace(/\n+$/, '');
  }
  return blocks;
}
const clen = s => [...s.replace(/\s/g, '')].length;
function countHtml(html) {
  const blocks = splitBlocks(html);
  const body = blocks.filter(b => !b.file).map(b => b.html).join('');
  const n = re => (body.match(re) || []).length;
  const codes = blocks.filter(b => b.tag === 'pre').map(b => b.text);
  const text = blocks.map(b => b.text).join('\n');
  return {
    h2: n(/<h2[\s>]/g), h3: n(/<h3[\s>]/g), images: n(/<img[\s>]/g), code: codes.length, codeLines: codes.reduce((a, c) => a + c.split('\n').length, 0),
    li: n(/<li[\s>]/g), links: n(/<a [^>]*href="https?:/g), bold: n(/<strong[\s>]/g), quotes: n(/<blockquote[\s>]/g),
    files: blocks.filter(b => b.file).length, hr: n(/<hr[\s>]/g), textLen: clen(text), text, blocks: blocks.length,
  };
}
function compare(label, got, exp) {
  let ok = true;
  const rows = [];
  for (const k of ['h2', 'h3', 'images', 'code', 'codeLines', 'li', 'links', 'bold', 'quotes', 'files', 'hr', 'textLen']) {
    const same = got[k] === exp[k]; if (!same) ok = false;
    rows.push(`${k}=${got[k]}${same ? '' : ` (expected ${exp[k]}) ✗`}`);
  }
  console.log(`${label}: ${rows.join('  ')}`);
  return ok;
}
// Where the paywall is in a saved body: the block named `separator` is the last free block.
function paywallInfo(html, separator) {
  if (!separator) return { stored: false };
  const blocks = splitBlocks(html);
  const i = blocks.findIndex(b => b.name === separator);
  if (i < 0) return { stored: true, found: false };
  const free = blocks.slice(0, i + 1), paid = blocks.slice(i + 1);
  const lastText = [...free].reverse().find(b => b.text.trim()), firstText = paid.find(b => b.text.trim());
  return { stored: true, found: true, index: i + 1, total: blocks.length,
    freeLen: clen(free.map(b => b.text).join('')), paidLen: clen(paid.map(b => b.text).join('')),
    freeImages: (free.map(b => b.html).join('').match(/<img[\s>]/g) || []).length, paidImages: (paid.map(b => b.html).join('').match(/<img[\s>]/g) || []).length,
    paidFiles: paid.filter(b => b.file).length, freeFiles: free.filter(b => b.file).length,
    before: lastText ? lastText.text.trim().split('\n').pop().slice(-40) : '', after: firstText ? firstText.text.trim().split('\n')[0].slice(0, 40) : '' };
}
function checkDraftAgainst(art, d, exp) {
  const got = countHtml(d.body || '');
  let ok = compare('Saved draft', got, exp);
  const norm = s => s.replace(/\s/g, '');
  if (norm(got.text) !== norm(exp.text)) {
    ok = false; const a = norm(got.text), b = norm(exp.text); let i = 0; while (i < a.length && a[i] === b[i]) i++;
    console.log(`  text differs at char ${i}: saved "…${a.slice(Math.max(0, i - 20), i + 30)}" vs article "…${b.slice(Math.max(0, i - 20), i + 30)}"`);
  } else console.log('  text content is identical to article.json (whitespace-insensitive)');
  const savedCodes = splitBlocks(d.body || '').filter(b => b.tag === 'pre').map(b => b.text);
  const badCode = exp.codeTexts.findIndex((c, i) => c.replace(/\n+$/, '') !== savedCodes[i]);
  if (badCode >= 0) { ok = false; console.log(`  code block ${badCode + 1} is NOT byte-identical: ${JSON.stringify((savedCodes[badCode] || '').slice(0, 80))} vs ${JSON.stringify(exp.codeTexts[badCode].slice(0, 80))}`); }
  else console.log(`  all ${exp.codeTexts.length} code blocks are character-for-character identical (line breaks, blank lines, indentation)`);
  if (d.name !== art.title) { ok = false; console.log(`  title differs: "${d.name}"`); }
  const pw = paywallInfo(d.body || '', d.separator);
  if (!pw.stored || !pw.found) { ok = false; console.log(`  paywall: NOT stored in the draft (separator=${d.separator})`); }
  else {
    const good = pw.before === exp.beforePaywallText && pw.after === exp.afterPaywallText; if (!good) ok = false;
    console.log(`  paywall: stored in the draft, after top-level block ${pw.index} of ${pw.total}; free part ${pw.freeLen} chars / ${pw.freeImages} images / ${pw.freeFiles} files, paid part ${pw.paidLen} chars / ${pw.paidImages} images / ${pw.paidFiles} files ${good ? '✓' : '✗ (expected before "' + exp.beforePaywallText + '" / after "' + exp.afterPaywallText + '")'}`);
    console.log(`    last free text : …${pw.before}`);
    console.log(`    first paid text: ${pw.after}…`);
  }
  console.log(`  cover: ${d.eyecatch ? 'set' : 'NOT set'}   status: ${d.status}   price(now): ${d.price}`);
  if (art.cover && !d.eyecatch) ok = false;
  return ok;
}
// Recompute the expected counts without uploading anything.
function expectedOf(art) {
  const fakeImgs = {}, fakeFiles = {};
  for (const b of art.blocks) { if (b.t === 'img') fakeImgs[b.path] = 'x'; if (b.t === 'file') fakeFiles[b.path] = { html_for_embed: '', embedded_content_key: 'x' }; }
  return buildBody(art, fakeImgs, fakeFiles).expect;
}

async function editorLook(page, key, exp, shotName) {
  await page.goto(`https://editor.note.com/notes/${key}/edit/`, { waitUntil: 'networkidle', timeout: 120000 });
  await page.waitForSelector('.ProseMirror', { timeout: 60000 });
  await sleep(6000);
  // let lazy images load
  await page.evaluate(async () => { for (const img of document.querySelectorAll('.ProseMirror figure img')) { img.loading = 'eager'; } });
  for (let i = 0; i < 20; i++) {
    const pending = await page.evaluate(() => [...document.querySelectorAll('.ProseMirror figure img')].filter(i => !(i.complete && i.naturalWidth > 0)).length);
    if (!pending) break;
    await page.evaluate(() => { const p = [...document.querySelectorAll('.ProseMirror figure img')].find(i => !(i.complete && i.naturalWidth > 0)); p && p.scrollIntoView(); });
    await sleep(1500);
  }
  const dom = await page.evaluate(() => {
    const pm = document.querySelector('.ProseMirror');
    const pw = pm.querySelector('paywall-line');
    const txt = el => (el && !el.hasAttribute('embedded-service') ? el.innerText.trim() : '');   // a file card is not text
    let prev = pw && pw.previousElementSibling, next = pw && pw.nextElementSibling;
    while (next && !txt(next)) next = next.nextElementSibling;
    while (prev && !txt(prev)) prev = prev.previousElementSibling;
    const imgs = [...pm.querySelectorAll('figure img')];
    return {
      h2: pm.querySelectorAll('h2').length, h3: pm.querySelectorAll('h3').length, images: imgs.length,
      imagesLoaded: imgs.filter(i => i.complete && i.naturalWidth > 0).length,
      code: pm.querySelectorAll('pre').length, codeLines: [...pm.querySelectorAll('pre code')].reduce((a, c) => a + c.textContent.split('\n').length, 0),
      li: pm.querySelectorAll('li').length, ul: pm.querySelectorAll('ul').length, ol: pm.querySelectorAll('ol').length,
      links: pm.querySelectorAll('a[href]:not(.file-widget__link)').length, bold: pm.querySelectorAll('strong:not(.file-widget__filename)').length,
      quotes: pm.querySelectorAll('blockquote').length, files: pm.querySelectorAll('figure[embedded-service="attachment"] .file-widget').length,
      fileNames: [...pm.querySelectorAll('.file-widget__filename')].map(e => e.textContent),
      hr: pm.querySelectorAll('hr').length, topBlocks: pm.children.length, paywallLines: pm.querySelectorAll('paywall-line').length,
      paywallIndex: pw ? [...pm.children].indexOf(pw) : -1, paywallPrev: txt(prev).split('\n').pop().slice(-40), paywallNext: txt(next).split('\n')[0].slice(0, 40),
      title: document.querySelector('textarea[placeholder="記事タイトル"]')?.value, cover: !!document.querySelector('.sc-bd7e047a-0 img[alt="eyecatch"]'),
    };
  });
  let ok = true;
  const rows = [];
  for (const k of ['h2', 'h3', 'images', 'code', 'codeLines', 'li', 'links', 'bold', 'quotes', 'files', 'hr']) { const same = dom[k] === exp[k]; if (!same) ok = false; rows.push(`${k}=${dom[k]}${same ? '' : ` (expected ${exp[k]}) ✗`}`); }
  console.log(`Editor render: ${rows.join('  ')}`);
  console.log(`  images loaded ${dom.imagesLoaded}/${dom.images}  file cards: ${JSON.stringify(dom.fileNames)}  ul=${dom.ul} ol=${dom.ol}  top-level blocks=${dom.topBlocks}  cover shown=${dom.cover}`);
  const pwOk = dom.paywallLines === 1 && dom.paywallPrev === exp.beforePaywallText && dom.paywallNext === exp.afterPaywallText;
  console.log(`  paywall line in editor: ${dom.paywallLines} at child index ${dom.paywallIndex}  ${pwOk ? '✓' : '✗'}\n    above: …${dom.paywallPrev}\n    below: ${dom.paywallNext}…`);
  if (dom.imagesLoaded !== dom.images || !pwOk) ok = false;
  if (shotName) {
    fs.mkdirSync(SHOT_DIR, { recursive: true });
    await page.evaluate(() => scrollTo(0, 0)); await sleep(500);
    await page.screenshot({ path: path.join(SHOT_DIR, `${shotName}-top.png`) });
    for (const [n, sel] of [['paywall', 'paywall-line'], ['code', '.ProseMirror pre'], ['file', 'figure[embedded-service="attachment"]'], ['list', '.ProseMirror ol']]) {
      const el = page.locator(sel).first();
      if (await el.count()) { await el.evaluate(e => e.scrollIntoView({ block: 'center' })); await sleep(900); await page.screenshot({ path: path.join(SHOT_DIR, `${shotName}-${n}.png`) }); }
    }
  }
  return ok;
}

// ---------- draft ----------
async function cmdDraft(articlePath, intoKey) {
  const art = loadArticle(articlePath);
  const cachePath = articlePath + '.upload-cache.json';   // image path+size+mtime → uploaded URL, so a re-run does not upload again
  const cache = fs.existsSync(cachePath) ? JSON.parse(fs.readFileSync(cachePath, 'utf8')) : {};
  const B = await openBrowser(); const { ctx, page } = B;
  try {
    // 1) inline images
    const imgs = [...new Set(art.blocks.filter(b => b.t === 'img').map(b => b.path))];
    const imgUrls = {};
    console.log(`Uploading ${imgs.length} images…`);
    for (const [i, p] of imgs.entries()) {
      const st = fs.statSync(p); const ck = `${p}|${st.size}|${st.mtimeMs}`;
      if (st.size > 20 * 1024 * 1024) die(`image larger than note's 20MB limit: ${p}`);
      if (cache[ck]) { imgUrls[p] = cache[ck]; continue; }
      imgUrls[p] = await uploadImage(ctx, p);
      cache[ck] = imgUrls[p]; fs.writeFileSync(cachePath, JSON.stringify(cache, null, 1));
      console.log(`  [${i + 1}/${imgs.length}] ${path.basename(p)}`);
      await sleep(900);
    }

    // 2) new draft (the editor creates it itself when /new/ is opened).
    //    --into <key> resumes an earlier run of this script that stopped before the body was saved:
    //    it is accepted only for an unpublished draft whose body is still empty.
    if (intoKey) await page.goto(`https://editor.note.com/notes/${intoKey}/edit/`, { waitUntil: 'networkidle', timeout: 60000 });
    else await page.goto('https://editor.note.com/new/', { waitUntil: 'networkidle', timeout: 60000 });
    await page.waitForURL(/\/notes\/n[0-9a-f]+\/edit/, { timeout: 60000 });
    await page.waitForSelector('.ProseMirror', { timeout: 60000 });
    await sleep(5000);
    const key = page.url().match(/notes\/(n[0-9a-f]+)/)[1];
    if (intoKey && key !== intoKey) die(`editor opened ${key}, not ${intoKey}`);
    const d0 = await getDraft(ctx, key);
    if (d0.status === 'published' || d0.is_published || splitBlocks(d0.body || '').some(b => b.text.trim() || b.file || /<img/.test(b.html))) die(`refusing to write: ${key} is not an empty unpublished draft`);
    const id = d0.id;
    console.log(`New draft: key=${key} id=${id}`);

    // 3) title, cover and file attachments through the editor UI (their upload endpoints are driven by the editor)
    const titleArea = page.locator('textarea[placeholder="記事タイトル"]').first();
    await titleArea.fill(art.title); await sleep(500);
    if (art.cover && !d0.eyecatch) { await retry('cover', () => setCover(page, art.cover), 2); console.log('  cover uploaded'); }
    const fileEmbeds = {};
    for (const p of [...new Set(art.blocks.filter(b => b.t === 'file').map(b => b.path))]) {
      await page.locator('.ProseMirror').first().click(); await page.keyboard.press('Control+End'); await sleep(400);
      const btn = await plusMenu(page, 'ファイル');
      const resp = page.waitForResponse(r => /\/api\/v2\/attachments\/upload/.test(r.url()), { timeout: 180000 }).catch(() => null);
      const [fc] = await Promise.all([page.waitForEvent('filechooser', { timeout: 15000 }), btn.click()]);
      await fc.setFiles(asPayload(p));
      const r = await resp;
      if (!r) die(`the editor never uploaded ${path.basename(p)} (no request within 180s) — the draft ${key} has no body yet; re-run with: draft <article.json> --into ${key}`);
      const txt = await r.text();
      if (!r.ok()) die(`note refused the file attachment ${path.basename(p)}: HTTP ${r.status()} ${txt.slice(0, 300)}`);
      fileEmbeds[p] = JSON.parse(txt).data;
      console.log(`  file uploaded: ${fileEmbeds[p].filename} (${fileEmbeds[p].size})`);
      await sleep(3000);
      await page.keyboard.press('Control+End'); await page.keyboard.press('Enter'); await sleep(500);
    }
    // let the editor finish its own saves, then leave it so it cannot overwrite the body we save next
    await page.keyboard.press('Control+s'); await sleep(5000);
    await page.goto('about:blank'); await sleep(1500);

    // 4) whole body in one save
    const { html, separator, expect } = buildBody(art, imgUrls, fileEmbeds);
    const payload = { body: html, body_length: expect.textLen, name: art.title, separator, index: false, is_lead_form: false };
    console.log(`Saving body: ${html.length} bytes of HTML, ${expect.textLen} characters, ${art.blocks.length} blocks…`);
    await retry('draft_save', async () => {
      const r = await ctx.request.post(`https://note.com/api/v1/text_notes/draft_save?id=${id}&is_temp_saved=true`, { headers: API_HEADERS, data: payload, timeout: 120000 });
      const t = await r.text();
      if (!r.ok()) throw new Error(`draft_save HTTP ${r.status()} ${t.slice(0, 300)}`);
      if (!JSON.parse(t).data?.result) throw new Error(`draft_save answered ${t.slice(0, 300)}`);
    }, 3);

    console.log(`\nNOTE KEY : ${key}`);
    console.log(`EDITOR   : https://editor.note.com/notes/${key}/edit/\n`);

    // 5) verify: API re-read, then how the editor renders it (nothing is edited or saved there)
    const d = await getDraft(ctx, key);
    let ok = checkDraftAgainst(art, d, expect);
    ok = (await editorLook(page, key, expect, `draft-${key}`)) && ok;
    console.log(ok ? '\nDRAFT OK' : '\nDRAFT SAVED BUT VERIFICATION FOUND DIFFERENCES (see ✗ above)');
    await closeBrowser(B);
    process.exit(ok ? 0 : 3);
  } catch (e) { await closeBrowser(B); throw e; }
}

async function cmdVerify(key, articlePath) {
  const art = loadArticle(articlePath); const exp = expectedOf(art);
  const B = await openBrowser();
  try {
    const d = await getDraft(B.ctx, key);
    let ok = checkDraftAgainst(art, d, exp);
    ok = (await editorLook(B.page, key, exp, `verify-${key}`)) && ok;
    await closeBrowser(B); process.exit(ok ? 0 : 3);
  } catch (e) { await closeBrowser(B); throw e; }
}

// ---------- publish ----------
async function cmdPublish(key, articlePath, dry) {
  if (!/^n[0-9a-f]{8,}$/.test(key || '')) die('publish needs the note key of the draft (n…)');
  const art = loadArticle(articlePath); const exp = expectedOf(art);
  const tags = [...new Set((art.hashtags || []).map(t => String(t).replace(/^[#＃]/, '').trim()).filter(Boolean))].slice(0, 30);   // note's limit is 30
  fs.mkdirSync(SHOT_DIR, { recursive: true });
  const shot = async (page, name, opt = {}) => { const f = path.join(SHOT_DIR, `${key}-${name}.png`); await page.screenshot({ path: f, ...opt }); console.log(`  screenshot: ${f}`); };
  const B = await openBrowser(); const { ctx, page } = B;
  const fail = async (msg, code = 1) => { await shot(page, 'FAILED').catch(() => {}); await closeBrowser(B); die(msg, code); };
  try {
    // 0) the draft must be the one built from this article.json, and must not be published yet
    const d0 = await getDraft(ctx, key);
    if (d0.status !== 'draft') await fail(`${key} is "${d0.status}", not a draft — refusing to touch it`);
    console.log(`Draft "${d0.name}"`);
    if (!checkDraftAgainst(art, d0, exp)) await fail('the draft does not match article.json (see ✗ above) — not publishing', 3);

    // 1) editor → publish settings
    await page.goto(`https://editor.note.com/notes/${key}/edit/`, { waitUntil: 'networkidle', timeout: 120000 });
    await page.waitForSelector('.ProseMirror', { timeout: 60000 }); await sleep(6000);
    for (let i = 0; i < 3 && !/\/publish/.test(page.url()); i++) {
      const go = page.locator('button').filter({ hasText: /公開に進む/ }).first();
      if (await go.count()) await go.click();
      await page.waitForURL(/\/publish/, { timeout: 30000 }).catch(() => {});
    }
    if (!/\/publish/.test(page.url())) await fail('the publish settings screen did not open');
    const tagInput = page.locator('input[placeholder*="ハッシュタグ"]').first();
    await tagInput.waitFor({ timeout: 30000 }); await sleep(4000);

    // 2) hashtags (the grey suggestions under the box are not applied; applied tags carry a 削除 icon)
    const applied = () => page.evaluate(() => [...document.querySelectorAll('button')].filter(b => b.querySelector('[aria-label="削除"]')).map(b => b.textContent.trim().replace(/^#/, '')));
    for (const t of tags) {
      if ((await applied()).includes(t)) continue;
      await tagInput.click(); await tagInput.fill(t); await sleep(250); await page.keyboard.press('Enter'); await sleep(600);
    }
    const tagsNow = await applied();
    const missing = tags.filter(t => !tagsNow.includes(t));
    console.log(`Hashtags applied (${tagsNow.length}): ${tagsNow.map(t => '#' + t).join(' ')}`);
    if (missing.length) await fail(`hashtags not accepted: ${missing.join(', ')}`);

    // 3) 有料 + price + 返金
    if (!(await page.locator('#paid').isChecked())) { await page.locator('label[for="paid"]').click(); await sleep(800); }
    if (!(await page.locator('#paid').isChecked())) await fail('could not select 有料');
    const price = page.locator('#price');
    await price.fill(String(art.price)); await price.blur(); await sleep(800);
    const priceNow = (await price.inputValue()).replace(/[^\d]/g, '');
    const priceErr = await price.getAttribute('data-has-error');
    if (priceNow !== String(art.price) || priceErr === 'true') {
      const msg = await page.evaluate(() => { const s = document.querySelector('#price')?.closest('section,div[class]')?.parentElement; return s ? s.innerText.slice(0, 300) : ''; });
      await fail(`price was not accepted (field shows "${priceNow}", error=${priceErr}): ${msg}`);
    }
    const refund = page.locator('xpath=//*[text()[contains(.,"返金申請の受け付け")]]/ancestor::*[.//input[@type="checkbox"]][1]//input[@type="checkbox"]').first();
    if (!(await refund.count())) await fail('返金申請の受け付け switch not found');
    const wantRefund = !!art.refundable;
    if ((await refund.isChecked()) !== wantRefund) {
      await refund.evaluate(el => (el.closest('label') || el).click()); await sleep(1000);
      // the first time it is switched on note may show an explanation dialog
      const modalBtn = page.locator('.ReactModal__Overlay button').filter({ hasText: /^(OK|設定する|受け付ける|同意する|閉じる)$/ }).first();
      if (await modalBtn.count()) { console.log(`  refund dialog: ${(await page.locator('.ReactModal__Overlay').first().innerText()).slice(0, 200).replace(/\n/g, ' / ')}`); await modalBtn.click(); await sleep(800); }
    }
    const refundNow = await refund.isChecked();
    const saleNone = await page.locator('input[name="sale_setting"]#none').isChecked().catch(() => null);
    console.log(`Paid settings: 有料=${await page.locator('#paid').isChecked()}  price=${priceNow}  返金申請の受け付け=${refundNow ? 'ON' : 'OFF'}  セール=${saleNone ? '設定しない' : '?'}`);
    if (refundNow !== wantRefund) await fail(`refund switch is ${refundNow}, wanted ${wantRefund}`);
    // magazine (optional): article.json "magazine" (a key of series-config.json → magazines) or "series"; never blocks
    if (art.magazine || art.series) await addToMagazine(page, JSON.parse(fs.readFileSync(path.join(__dirname, 'series-config.json'), 'utf8')), art.magazine || art.series, { dry });
    if (dry) {
      await page.evaluate(() => scrollTo(0, 0)); await sleep(400);
      await shot(page, '1-settings-full', { fullPage: true });
      await tagInput.evaluate(e => e.scrollIntoView({ block: 'center' })); await sleep(400); await shot(page, '2-hashtags');
      await price.evaluate(e => e.scrollIntoView({ block: 'center' })); await sleep(400); await shot(page, '3-paid-price-refund');
    }

    // 4) 有料エリア設定: the line must sit right after the last free block
    const next = page.locator('button').filter({ hasText: /^有料エリア設定$/ }).first();
    if (!(await next.count())) await fail('有料エリア設定 button not found (is 有料 selected?)');
    await next.click();
    await page.waitForSelector('#paywall-line, .ProseMirror-widget button', { timeout: 60000 }); await sleep(4000);
    const lineState = () => page.evaluate(() => {
      const line = document.querySelector('#paywall-line');
      if (!line) return null;
      const w = line.closest('.ProseMirror-widget');
      const txt = el => (el && !el.classList.contains('ProseMirror-widget') && !el.hasAttribute('embedded-service') ? el.innerText.trim() : '');
      let prev = w.previousElementSibling, nx = w.nextElementSibling;
      while (prev && !txt(prev)) prev = prev.previousElementSibling;
      while (nx && !txt(nx)) nx = nx.nextElementSibling;
      const blocks = [...w.parentElement.children].filter(e => !e.classList.contains('ProseMirror-widget'));
      return { separator: line.getAttribute('data-separator'), prevName: w.previousElementSibling?.getAttribute('name'), before: txt(prev).split('\n').pop().slice(-40), after: txt(nx).split('\n')[0].slice(0, 40),
        blocksBefore: blocks.filter(e => e.compareDocumentPosition(w) & Node.DOCUMENT_POSITION_FOLLOWING).length, blocks: blocks.length, lines: document.querySelectorAll('#paywall-line').length };
    });
    if (dry && process.env.PAID_TEST_MISPLACE) { await page.locator('.ProseMirror-widget button').first().click(); await sleep(1000); }   // test hook: exercise the move-the-line path
    let ls = await lineState();
    const lineOk = l => l && l.before === exp.beforePaywallText && l.after === exp.afterPaywallText;
    if (!lineOk(ls)) {
      // move it: click "ラインをこの場所に変更" in the widget that follows the saved separator block
      console.log(`  paywall line is not where article.json wants it (${JSON.stringify(ls)}), moving it…`);
      const sep = (await getDraft(ctx, key)).separator;
      const moved = await page.evaluate(sep => { const b = document.querySelector(`[name="${sep}"]`); const w = b && b.nextElementSibling; const btn = w && w.classList.contains('ProseMirror-widget') && w.querySelector('button'); if (!btn) return false; btn.scrollIntoView({ block: 'center' }); btn.click(); return true; }, sep);
      await sleep(1500); ls = await lineState();
      if (!moved || !lineOk(ls)) await fail(`could not put the paywall line in place: ${JSON.stringify(ls)}`);
    }
    console.log(`Paywall line: after block ${ls.blocksBefore} of ${ls.blocks} ✓\n    last free text : …${ls.before}\n    first paid text: ${ls.after}…`);
    const post = page.locator('button').filter({ hasText: /^投稿する$/ }).first();
    if (!(await post.count())) await fail('投稿する button not found on the 有料エリア設定 screen');
    if (dry) {
      await page.evaluate(() => scrollTo(0, 0)); await sleep(400); await shot(page, '4-paid-area-top');
      await page.locator('#paywall-line').evaluate(e => e.scrollIntoView({ block: 'center' })); await sleep(1200); await shot(page, '5-paid-area-line');
      console.log(`\nDRY RUN: stopped before clicking 投稿する (button present, enabled=${await post.isEnabled()}). Nothing was published.`);
      const d1 = await getDraft(ctx, key);
      console.log(`After dry run: status=${d1.status}`);
      const ok = checkDraftAgainst(art, d1, exp);
      await closeBrowser(B); process.exit(ok && d1.status === 'draft' ? 0 : 3);
    }

    // 5) publish (NOT exercised in testing — a paid note cannot be test-published)
    const apiResp = [];
    page.on('response', async r => { const q = r.request(); if (/note\.com\/api\/v\d\/(text_)?notes/.test(r.url()) && ['PUT', 'POST'].includes(q.method())) { let t = ''; try { t = (await r.text()).slice(0, 400); } catch (e) {} apiResp.push(`${q.method()} ${r.url().replace(/\?.*/, '')} → ${r.status()} ${r.ok() ? '' : t}`); } });
    await post.click();
    let published = false;
    for (let i = 0; i < 30 && !published; i++) {
      await sleep(2000);
      const modal = page.locator('.ReactModal__Overlay').first();
      if (await modal.count() && i % 5 === 0) {
        const txt = (await modal.innerText().catch(() => '')).slice(0, 300).replace(/\n/g, ' / ');
        if (txt) console.log(`  dialog: ${txt}`);
        const okBtn = modal.locator('button').filter({ hasText: /^(投稿する|公開する|有料で公開する|OK|はい)$/ }).first();
        if (await okBtn.count()) { await okBtn.click(); console.log('  confirmed the dialog'); }
      }
      const d = await getDraft(ctx, key).catch(() => null);
      published = d && d.status === 'published';
    }
    apiResp.forEach(l => console.log('  ' + l));
    if (!published) await fail('NOT PUBLISHED: note did not report status "published" within 60s (see screenshot and API lines above)', 4);

    // 6) verify: owner view, then the public (logged-out) view must stop at the paywall
    const d = await getDraft(ctx, key);
    const anon = await B.browser.newContext({ locale: 'ja-JP', userAgent: UA });
    const pub = (await (await anon.request.get(`https://note.com/api/v3/notes/${key}`)).json()).data || {};
    await anon.close();
    const pubText = splitBlocks(pub.body || '').map(b => b.text).join('\n');
    const norm = s => s.replace(/\s/g, '');
    const cut = norm(pubText).includes(norm(exp.beforePaywallText)) && !norm(pubText).includes(norm(exp.afterPaywallText));
    const pw = paywallInfo(d.body || '', d.separator);
    console.log(`\nPUBLISHED: https://note.com/${d.user?.urlname || ''}/n/${key}`);
    console.log(`  status=${pub.status}  price=${pub.price}  is_limited=${pub.is_limited}  refund=${pub.is_refund}  hashtags=${(pub.hashtag_notes || []).length}`);
    console.log(`  public body: ${clen(pubText)} chars (free part should be ${pw.freeLen}); ends before the paid part: ${cut ? 'yes ✓' : 'NO ✗'}; remaining paid chars reported: ${pub.remained_char_num}`);
    const ok = pub.status === 'published' && pub.price === art.price && cut;
    if (!ok) console.log('  ✗ CHECK THE NOTE BY HAND: price or paywall is not as expected');
    await closeBrowser(B); process.exit(ok ? 0 : 5);
  } catch (e) { await shot(page, 'FAILED').catch(() => {}); await closeBrowser(B); throw e; }
}

module.exports = { inline, buildBody, countHtml, paywallInfo, splitBlocks, loadArticle, expectedOf, openBrowser, closeBrowser, getDraft, checkDraftAgainst, editorLook, retry, sleep, die, SHOT_DIR };
if (require.main === module) {
  const [, , cmd, a1, a2, a3] = process.argv;
  const run = cmd === 'draft' && (a2 === undefined || (a2 === '--into' && a3)) ? () => cmdDraft(a1, a2 === '--into' ? a3 : null)
    : cmd === 'verify' ? () => cmdVerify(a1, a2)
    : cmd === 'publish' && (a3 === undefined || a3 === '--dry') ? () => cmdPublish(a1, a2, a3 === '--dry')
    : null;
  if (!run) die('Usage:\n  node src/publish-paid.js draft <article.json> [--into <emptyDraftKey>]\n  node src/publish-paid.js verify <noteKey> <article.json>\n  node src/publish-paid.js publish <noteKey> <article.json> [--dry]');
  run().catch(e => { console.error(e.stack || e.message); process.exit(1); });
}
