// auto-publish-new.js — Creates and publishes a NEW note.com article
// Usage: node auto-publish-new.js <path-to-article-json>
// JSON: { title, body, hashtags, sectionImages[], affiliateLinks[{text,url}] }
// JSON "series" also picks the magazine the note joins on the publish screen (series-config.json → magazines; see note-magazine.js).
// Format: 目次 → 本文(■セクション+画像5-6枚) → アフィリンク(文字リンク) → PR表記

const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const AUTH = "/home/user/AI/config/note-auth.json";
const SERIES_CONFIG = "/home/user/AI/src/series-config.json";
const sleep = ms => new Promise(r => setTimeout(r, ms));

const articlePath = process.argv[2];
if (!articlePath || !fs.existsSync(articlePath)) {
  console.error("Usage: node auto-publish-new.js <article.json>");
  process.exit(1);
}

let art = JSON.parse(fs.readFileSync(articlePath, "utf8"));
const config = JSON.parse(fs.readFileSync(SERIES_CONFIG, "utf8"));
const LP_URL = config.agentListPage || "https://takuya258222-droid.github.io/AI/agents/";
const LINE_URL = config.lineUrl || "https://lin.ee/suBuQC6";

const { execSync } = require("child_process");
const { addToMagazine } = require("./note-magazine");
const GEN_IMAGES_SCRIPT = path.join(__dirname, "gen-dynamic-images.js");
if (fs.existsSync(GEN_IMAGES_SCRIPT) && art.body) {
  console.log("Auto-generating images from article body content...");
  try {
    execSync(`node "${GEN_IMAGES_SCRIPT}" "${articlePath}" "/home/user/AI/images"`, {
      stdio: "inherit", timeout: 60000
    });
    art = JSON.parse(fs.readFileSync(articlePath, "utf8"));
    console.log("Images regenerated from body content.");
    if (Array.isArray(art.sectionOverride) && art.sectionOverride.every(f => fs.existsSync(f))) { art.sectionImages = art.sectionOverride; console.log(`  Section images: ${art.sectionOverride.length} custom`); }
    if (art.customCover && fs.existsSync(art.customCover)) { art.coverImage = art.customCover; console.log(`  Cover: custom ${art.customCover}`); }
  } catch(e) {
    console.warn("Image generation failed, using existing images:", e.message);
  }
}

// Optional: rewrite the body of an already-published article (cover, title and tags are kept).
const EDIT_KEY = process.argv[3] || art.noteKey || null;
let totalImgs = 0;

async function insertImage(page, imgPath) {
  if (!fs.existsSync(imgPath)) { console.log(`    File not found: ${imgPath}`); return false; }
  await sleep(500);
  const menuBtn = page.locator('.sc-876c5825-1').first();
  if (await menuBtn.count() === 0) { console.log("    No + menu"); return false; }
  await menuBtn.click({ force: true });
  await sleep(2000);
  const imgBtn = page.locator('button').filter({ hasText: /^画像$/ }).first();
  if (await imgBtn.count() === 0) { await page.keyboard.press("Escape"); return false; }
  try {
    const prevCount = await page.evaluate(() => {
      let c = 0;
      for (const img of document.querySelector('.ProseMirror')?.querySelectorAll('figure img') || [])
        if (img.src?.includes('assets.st-note.com')) c++;
      return c;
    });
    const [fc] = await Promise.all([
      page.waitForEvent('filechooser', { timeout: 15000 }),
      imgBtn.click()
    ]);
    await fc.setFiles(imgPath);
    for (let w = 0; w < 45; w++) {
      await sleep(1000);
      const curCount = await page.evaluate(() => {
        let c = 0;
        for (const img of document.querySelector('.ProseMirror')?.querySelectorAll('figure img') || [])
          if (img.src?.includes('assets.st-note.com')) c++;
        return c;
      });
      if (curCount > prevCount) { console.log(`    S3 OK (${w+1}s)`); totalImgs++; return true; }
    }
    return false;
  } catch(e) { console.log("    Err: " + e.message); return false; }
}

async function typeTextLink(page, anchorText, url, { newline = true } = {}) {
  await page.keyboard.type(anchorText, { delay: 3 });
  await sleep(300);
  for (let i = 0; i < [...anchorText].length; i++) {
    await page.keyboard.press("Shift+ArrowLeft");
  }
  await sleep(300);
  const result = await page.evaluate((linkUrl) => {
    return document.execCommand('createLink', false, linkUrl);
  }, url);
  if (result) {
    console.log(`    Text link: "${anchorText.substring(0,30)}..." -> ${url.substring(0, 50)}`);
  }
  await page.keyboard.press("End");
  await sleep(100);
  if (newline) { await page.keyboard.press("Enter"); await sleep(100); }
  return result;
}

async function main() {
  console.log(`=== Publishing: ${art.title} ===`);
  const st = JSON.parse(fs.readFileSync(AUTH, "utf8"));
  const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
  const ctx = await browser.newContext({
    storageState: st, locale: "ja-JP",
    viewport: { width: 1280, height: 900 },
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36"
  });
  const page = await ctx.newPage();

  await page.goto(EDIT_KEY ? `https://editor.note.com/notes/${EDIT_KEY}/edit/` : "https://editor.note.com/new/", { waitUntil: "networkidle", timeout: 60000 });
  await sleep(6000);

  const hasPM = await page.evaluate(() => !!document.querySelector('.ProseMirror'));
  if (!hasPM) { console.log("No ProseMirror!"); await browser.close(); return; }

  // === COVER IMAGE (見出し画像) ===
  if (!EDIT_KEY && art.coverImage && fs.existsSync(art.coverImage)) {
    console.log("Setting cover image...");
    const coverBtn = page.locator('.sc-bd7e047a-0 button').first();
    if (await coverBtn.count() > 0) {
      await coverBtn.click();
      await sleep(1000);
      try {
        const [fc] = await Promise.all([
          page.waitForEvent('filechooser', { timeout: 10000 }),
          page.locator('text=画像をアップロード').first().click()
        ]);
        await fc.setFiles(art.coverImage);
        await sleep(3000);
        const saveModalBtn = page.locator('.ReactModal__Overlay button').filter({ hasText: '保存' }).first();
        if (await saveModalBtn.count() > 0) {
          await saveModalBtn.click();
          await sleep(3000);
          console.log("  Cover image set!");
        }
      } catch(e) {
        console.warn("  Cover image upload failed:", e.message.substring(0, 60));
      }
    }
  }

  // === TITLE ===
  const titleArea = page.locator('textarea[placeholder="記事タイトル"]').first();
  if (EDIT_KEY) {
    // keep the published title
  } else if (await titleArea.count() > 0) {
    await titleArea.click(); await sleep(200);
    await page.keyboard.type(art.title, { delay: 10 });
  } else {
    const anyTA = page.locator('textarea').first();
    if (await anyTA.count() > 0) { await anyTA.click(); await sleep(200); await anyTA.fill(art.title); }
  }
  console.log("Title typed");
  await sleep(300);

  // === BODY ===
  // Body markup: "■ " = 大見出し(h2), "▶ " = bold sub-heading line, "・"/"- " = bullet list,
  // "1. " = numbered list, **text** = bold, blank line = new paragraph.
  // In note's editor one Enter is a soft break; two Enters start a new block, and
  // the "## " / "- " / "1. " shortcuts only work at the start of a fresh block.
  const pm = page.locator('.ProseMirror').first();
  await pm.click(); await sleep(300);
  if (EDIT_KEY) {
    await page.keyboard.press("Control+a"); await page.keyboard.press("Delete"); await sleep(800);
  }

  const hasAffiliates = art.affiliateLinks && art.affiliateLinks.length > 0;
  const enter = async () => { await page.keyboard.press("Enter"); await sleep(40); };
  const typeRich = async text => {
    const parts = text.split(/\*\*(.+?)\*\*/);
    for (let k = 0; k < parts.length; k++) {
      if (!parts[k]) continue;
      if (k % 2) { await page.keyboard.press("Control+b"); await page.keyboard.type(parts[k], { delay: 2 }); await page.keyboard.press("Control+b"); }
      else await page.keyboard.type(parts[k], { delay: 2 });
    }
  };

  // Inline affiliate text link inside a sentence: "[[LINK:n|アンカー]]" (n = 1-based affiliateLinks index).
  // The whole line is typed first, then the anchor is selected from the end and linked, so text typed
  // after the link never inherits the link mark. "（PR）" is added right after each anchor.
  // Internal link to another note of this account: "[[NOTE:<noteKey>|アンカー]]" (no （PR）).
  const LINK_TOKEN = /\[\[(LINK|NOTE):([^|\]]+)\|([^\]]+)\]\]/g;
  const typeWithLinks = async text => {
    const spans = []; let plain = '', last = 0, mm;
    const vis = t => [...t.replace(/\*\*/g, '')].length;
    LINK_TOKEN.lastIndex = 0;
    while ((mm = LINK_TOKEN.exec(text))) {
      plain += text.slice(last, mm.index);
      const isNote = mm[1] === 'NOTE';
      const url = isNote ? `https://note.com/wise_ivy1277/n/${mm[2]}` : art.affiliateLinks?.[+mm[2] - 1]?.url;
      const start = vis(plain);
      plain += mm[3];
      if (url) spans.push({ start, end: vis(plain), url });
      if (url && !isNote) plain += '（PR）';
      last = LINK_TOKEN.lastIndex;
    }
    plain += text.slice(last);
    await typeRich(plain);
    const total = vis(plain);
    for (const sp of spans.reverse()) {
      for (let k = 0; k < total - sp.end; k++) await page.keyboard.press('ArrowLeft');
      for (let k = 0; k < sp.end - sp.start; k++) await page.keyboard.press('Shift+ArrowLeft');
      await sleep(200);
      const ok = await page.evaluate(u => document.execCommand('createLink', false, u), sp.url);
      console.log(`    Inline link ${ok ? 'OK' : 'FAILED'}: ${sp.url.substring(0, 50)}`);
      // Ctrl+End, not End: End stops at the visual line end of a wrapped paragraph.
      await page.keyboard.press('Control+End'); await sleep(100);
    }
  };
  let state = 'fresh';
  const ensureFresh = async () => {
    if (state === 'para' || state === 'ul' || state === 'ol' || state === 'cta') { await enter(); await enter(); }
    state = 'fresh';
  };

  // Stealth-marketing rules treat an end-only disclosure as unclear, so it also goes first.
  if (hasAffiliates) { await typeRich("※この記事にはアフィリエイト広告（PR）を含みます。"); state = 'para'; await ensureFresh(); }

  const rawLines = art.body.split('\n');
  let endIdx = rawLines.length;
  for (let i = rawLines.length - 1; i >= 0; i--) {
    const line = rawLines[i].trim();
    if (line.startsWith('■')) break;
    if (line.includes(LP_URL) || line.includes(LINE_URL) || line.includes('おすすめ転職エージェント一覧') || line.startsWith('👉') || line.startsWith('📋') || line.startsWith('📱')) endIdx = i;
  }

  // Mid-article affiliate links: a body line "[[PR:n]]" (n = 1-based index into affiliateLinks,
  // or "[[PR]]" for the next unused one). With no marker in the body, links go in automatically
  // at the end of sections 3 and 4 (never right after the lead).
  const PR_MARK = /^\[\[PR(?::(\d+))?\]\]$/;
  if (hasAffiliates && !rawLines.slice(0, endIdx).some(l => PR_MARK.test(l.trim()))) {
    const heads = rawLines.map((l, k) => l.trim().startsWith('■') ? k : -1).filter(k => k >= 0 && k < endIdx);
    const spots = [heads[3], heads[4]].filter(k => k !== undefined).slice(0, art.affiliateLinks.length);
    for (const k of spots.reverse()) rawLines.splice(k, 0, '[[PR]]', '');
    endIdx += spots.length * 2;
  }
  let nextPr = 0;

  const CIRCLED = "①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳";
  const isNum = k => /^\d+[.．]\s/.test((rawLines[k] || '').trim());
  const isListNeighbour = k => isNum(k - 1) || isNum(k + 1);

  let sectionIdx = 0;
  for (let i = 0; i < endIdx; i++) {
    const line = rawLines[i].trim();
    let m;
    // "[[IMG:/abs/path.png]]" on its own line puts that image here (screens, extra figures).
    if ((m = line.match(/^\[\[IMG:(.+)\]\]$/))) {
      await ensureFresh();
      console.log(`  Inserting image ${path.basename(m[1])}...`);
      if (await insertImage(page, m[1].trim())) { await sleep(800); await enter(); }
      state = 'fresh';
      continue;
    }
    if ((m = line.match(PR_MARK))) {
      const link = art.affiliateLinks?.[m[1] ? +m[1] - 1 : nextPr];
      if (m[1]) nextPr = Math.max(nextPr, +m[1]); else nextPr++;
      if (!link) continue;
      await ensureFresh();
      await page.keyboard.type("【PR】👉 ", { delay: 3 });
      await typeTextLink(page, link.text, link.url, { newline: false });
      state = 'cta';
      continue;
    }
    if (!line || /アフィリエイト広告|【PR】|（PR）/.test(line)) { await ensureFresh(); continue; }
    if (line.startsWith('■')) {
      await ensureFresh();
      await page.keyboard.type("## " + line.replace(/^■\s*/, ''), { delay: 3 });
      await enter(); state = 'fresh';
      const imgPath = art.sectionImages?.[sectionIdx];
      if (imgPath && fs.existsSync(imgPath) && totalImgs < (art.maxImages ?? 6)) {
        console.log(`  Inserting section image ${sectionIdx + 1}...`);
        // After upload the caret is in the image caption; Enter leaves it for a new paragraph below.
        if (await insertImage(page, imgPath)) { await sleep(800); await enter(); }
      }
      sectionIdx++;
    } else if (line.startsWith('▶')) {
      // Bold line rather than h3, so the 目次 lists only the main headings.
      await ensureFresh();
      await typeRich("**" + line.replace(/^▶\s*/, '') + "**"); state = 'para';
    } else if ((m = line.match(/^(?:・|-\s|•\s?)\s*(.+)$/))) {
      if (state === 'ul') await enter(); else { await ensureFresh(); await page.keyboard.type("- ", { delay: 3 }); }
      await typeWithLinks(m[1]); state = 'ul';
    } else if ((m = line.match(/^(\d+)[.．]\s*(.+)$/)) && !isListNeighbour(i)) {
      // A numbered point followed by its own explanation: separate one-item lists all render as "1." on note.
      await ensureFresh();
      await typeRich("**" + (CIRCLED[+m[1] - 1] || m[1] + ".") + " " + m[2].replace(/\*\*/g, '') + "**"); state = 'para';
    } else if ((m = line.match(/^(\d+)[.．]\s*(.+)$/))) {
      if (state === 'ol') await enter(); else { await ensureFresh(); await page.keyboard.type(`${m[1]}. `, { delay: 3 }); }
      await typeRich(m[2]); state = 'ol';
    } else {
      if (state === 'para') await enter(); else if (state !== 'fresh') await ensureFresh();
      await typeWithLinks(line); state = 'para';
    }
  }
  await ensureFresh();

  // --- Affiliate links ---
  if (hasAffiliates) {
    await page.keyboard.type("━━━━━━━━━━━━━━━━━━━━", { delay: 2 }); await enter(); await enter();
    await typeRich("**【PR】以下はアフィリエイト広告のリンクです。**"); await enter(); await enter();
    console.log("Inserting affiliate text links...");
    for (const link of art.affiliateLinks) {
      await typeTextLink(page, link.text, link.url);
      await enter();
      await sleep(200);
    }
  }

  // --- LP and LINE links (article.footerLinks === false skips them, e.g. for a personal essay) ---
  // Articles that lead to a paid note on sale keep one goal: no career LP/LINE links under them (reports/有料noteの販売動線.md).
  const onSale = (() => { try { return require('./paid-products.json').products.filter(p => p.status === 'on_sale'); } catch (e) { return []; } })();
  const funnelArticle = onSale.some(p => p.id === art.paidUpsell || (p.series || []).includes(art.series));
  if (art.footerLinks !== false && !funnelArticle) {
    console.log("Inserting LP and LINE links...");
    await typeTextLink(page, "おすすめ転職エージェント一覧をチェックする", LP_URL);
    await enter();
    await typeTextLink(page, "公式LINE｜無料キャリア相談はこちら", LINE_URL);
  }

  // Images land after an empty line under their heading; remove that line.
  for (let k = 0; k < 10; k++) {
    const gap = page.locator('.ProseMirror > h2 + p:has(+ figure)').filter({ hasNotText: /\S/ }).first();
    if (await gap.count() === 0) break;
    await gap.scrollIntoViewIfNeeded(); await gap.click(); await page.keyboard.press("Backspace"); await sleep(400);
  }
  const gapsLeft = await page.locator('.ProseMirror > h2 + p:has(+ figure)').filter({ hasNotText: /\S/ }).count();
  if (gapsLeft) console.log(`  WARNING: ${gapsLeft} empty line(s) left above images`);

  // --- 目次 (note's own table of contents block, placed just before the first heading) ---
  const firstH2 = page.locator('.ProseMirror > h2').first();
  if (await firstH2.count() > 0) {
    const prevEl = (await firstH2.evaluateHandle(h => h.previousElementSibling)).asElement();
    if (prevEl) { await prevEl.scrollIntoViewIfNeeded(); await sleep(400); }
    if (prevEl) {
      // Put the caret at the very end of the block above the first heading (a mouse click
      // is unreliable here when something overlays the editor).
      await prevEl.evaluate(el => {
        el.closest('.ProseMirror').focus();
        const r = document.createRange(); r.selectNodeContents(el); r.collapse(false);
        const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r);
      });
      await sleep(300);
      await page.keyboard.press("End"); await enter(); await enter(); await sleep(500);
      // Several "+" buttons can exist (one per empty line); use the one level with the caret.
      const caretY = await page.evaluate(() => { const r = getSelection().getRangeAt(0); const el = r.startContainer.nodeType === 1 ? r.startContainer : r.startContainer.parentElement; return el.getBoundingClientRect().top; });
      const plusBtns = await page.locator('.sc-876c5825-1').all();
      let best = null, bestD = Infinity;
      for (const b of plusBtns) { const bb = await b.boundingBox(); if (bb && Math.abs(bb.y - caretY) < bestD) { bestD = Math.abs(bb.y - caretY); best = b; } }
      if (process.env.DEBUG_TOC) console.log("  toc debug caretY", caretY, "plus", await Promise.all(plusBtns.map(async b => JSON.stringify(await b.boundingBox()))));
      await (best || page.locator('.sc-876c5825-1').first()).click({ force: true }); await sleep(1500);
      const tocBtn = page.locator('button').filter({ hasText: /^目次$/ }).first();
      if (await tocBtn.count() > 0) {
        await tocBtn.click(); await sleep(1500);
        const ok = await page.evaluate(() => { const t = document.querySelector('.ProseMirror > table-of-contents'); const h = document.querySelector('.ProseMirror > h2'); return !!(t && h && (t.compareDocumentPosition(h) & Node.DOCUMENT_POSITION_FOLLOWING)); });
        console.log(ok ? "  Table of contents inserted" : "  WARNING: table of contents is not above the first heading");
      }
      else { await page.keyboard.press("Escape"); console.log("  No 目次 button"); }
    }
  }

  console.log(`\nTotal images: ${totalImgs}`);
  if (process.env.DRY_RUN) {
    const pm2 = await page.evaluate(() => { const pm = document.querySelector('.ProseMirror');
      return { h2: pm.querySelectorAll('h2').length, h3: pm.querySelectorAll('h3').length, ul: pm.querySelectorAll('ul').length, ol: [...pm.querySelectorAll('ol')].map(o => o.getAttribute('data-start') + ':' + o.children.length), toc: pm.querySelector('table-of-contents')?.getAttribute('toc')?.slice(0, 120), order: [...pm.children].slice(0, 6).map(n => n.tagName).join(','), captions: [...pm.querySelectorAll('figcaption')].map(c => c.innerText.trim()).filter(Boolean), gaps: pm.querySelectorAll('h2 + p:empty + figure').length, figs: pm.querySelectorAll('figure img').length, links: pm.querySelectorAll('a[href]').length }; });
    console.log("DRY RUN:", JSON.stringify(pm2));
    await page.setViewportSize({ width: 800, height: 900 });
    for (const [n, sel] of [["top", '.ProseMirror > p'], ["toc", 'table-of-contents'], ["list", '.ProseMirror > ol'], ["sec4", '.ProseMirror > h2 >> nth=3'], ["end", 'a[href*="lin.ee"]']]) {
      await page.locator(sel).first().scrollIntoViewIfNeeded().catch(() => {}); await sleep(500);
      await page.screenshot({ path: `${process.env.DRY_RUN}/dry-${n}.png` });
    }
    await browser.close(); return;
  }

  // Save draft
  await page.keyboard.press("Control+s");
  await sleep(5000);

  // Verify
  const verify = await page.evaluate(() => {
    const pm = document.querySelector('.ProseMirror');
    if (!pm) return { error: 'no PM' };
    const links = pm.querySelectorAll('a[href]');
    const figs = pm.querySelectorAll('figure img');
    let s3 = 0;
    for (const f of figs) if (f.src?.includes('assets.st-note.com')) s3++;
    return { imgs: s3, links: links.length, h2: pm.querySelectorAll('h2').length, toc: !!pm.querySelector('table-of-contents'), textLen: pm.innerText.length };
  });
  console.log("Verify:", JSON.stringify(verify));

  // DRAFT_ONLY=1: stop here and leave a draft (publish it later with: node src/publish-draft.js <draftKey> <article.json>)
  if (process.env.DRAFT_ONLY && !EDIT_KEY) {
    const save = page.locator('button').filter({ hasText: /下書き保存/ }).first();
    if (await save.count()) { await save.click(); await sleep(5000); } else { await page.keyboard.press('Control+s'); await sleep(5000); }
    const dk = (page.url().match(/notes\/(n[0-9a-f]+)/) || [])[1];
    console.log(`\nDRAFT SAVED (not published): ${dk}\n  editor: https://editor.note.com/notes/${dk}/edit/\n  publish later: node src/publish-draft.js ${dk} ${articlePath}`);
    await browser.close();
    process.exit(0);
  }

  // Hashtags and publish
  console.log("\nSetting hashtags...");
  const hashtagInput = page.locator('input[placeholder*="タグ"], input[placeholder*="ハッシュタグ"]').first();
  if (await hashtagInput.count() === 0) {
    const pubBtn = page.locator('button').filter({ hasText: /公開に進む/ }).first();
    if (await pubBtn.count() > 0) {
      await pubBtn.click();
      await sleep(4000);
    }
  }

  if (!EDIT_KEY && art.hashtags && art.hashtags.length > 0) {
    const tagInput = page.locator('input[placeholder*="タグ"]').first();
    if (await tagInput.count() > 0) {
      const tags = [...new Set(art.hashtags.map(t => String(t).replace(/^[#＃]/, '').trim()).filter(Boolean))].slice(0, 30);   // note's limit is 30
      for (const tag of tags) {
        await tagInput.click();
        await tagInput.fill(tag);
        await page.keyboard.press("Enter");
        await sleep(500);
      }
      console.log(`  Added ${tags.length} hashtags`);
    }
  }

  // Magazine: 記事の追加 → マガジン → 追加 for the magazine of this series (series-config.json → magazines).
  // Only reachable once the settings screen is open; any failure is logged and publishing goes on.
  let magDone = false;
  if (page.url().includes('/publish')) { await addToMagazine(page, config, art.series); magDone = true; }

  // Publish
  let published = true;
  console.log("\nPublishing...");
  const publishBtn = page.locator('button').filter({ hasText: /投稿する|更新する/ }).first();
  if (await publishBtn.count() > 0) {
    await publishBtn.click();
    await sleep(10000);
    console.log("  Published!");
    console.log("  URL:", page.url());
  } else {
    const pubBtn2 = page.locator('button').filter({ hasText: /公開に進む/ }).first();
    if (await pubBtn2.count() > 0) {
      await pubBtn2.click();
      await sleep(4000);
      if (!magDone) await addToMagazine(page, config, art.series);
      const finalBtn = page.locator('button').filter({ hasText: /投稿する|更新する/ }).first();
      if (await finalBtn.count() > 0) {
        await finalBtn.click();
        await sleep(10000);
        console.log("  Published!");
        console.log("  URL:", page.url());
      } else published = false;
    } else published = false;
  }
  if (!published) {
    const draftKey = (page.url().match(/notes\/(n[0-9a-f]+)/) || [])[1] || '?';
    fs.writeFileSync(AUTH, JSON.stringify(await ctx.storageState(), null, 2));
    await browser.close();
    console.error(`NOT PUBLISHED: the publish screen did not open. The draft is saved (${draftKey}). Finish it with: node src/publish-draft.js ${draftKey} <article.json>`);
    process.exit(4);
  }

  fs.writeFileSync(AUTH, JSON.stringify(await ctx.storageState(), null, 2));
  await browser.close();
  console.log("Done!");
}

main().catch(e => { console.error(e.message); process.exit(1); });
