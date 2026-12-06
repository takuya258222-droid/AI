// auto-publish-new.js — Creates and publishes a NEW note.com article
// Usage: node auto-publish-new.js <path-to-article-json>
// JSON: { title, body, hashtags, sectionImages[], affiliateLinks[{text,url}] }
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
const GEN_IMAGES_SCRIPT = path.join(__dirname, "gen-dynamic-images.js");
if (fs.existsSync(GEN_IMAGES_SCRIPT) && art.body) {
  console.log("Auto-generating images from article body content...");
  try {
    execSync(`node "${GEN_IMAGES_SCRIPT}" "${articlePath}" "/home/user/AI/images"`, {
      stdio: "inherit", timeout: 60000
    });
    art = JSON.parse(fs.readFileSync(articlePath, "utf8"));
    console.log("Images regenerated from body content.");
  } catch(e) {
    console.warn("Image generation failed, using existing images:", e.message);
  }
}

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

async function typeLine(page, text) {
  await page.keyboard.type(text, { delay: 3 });
  await page.keyboard.press("Enter");
  await sleep(10);
}

async function typeTextLink(page, anchorText, url) {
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
  await page.keyboard.press("Enter");
  await sleep(100);
  return result;
}

function extractSections(body) {
  return body.split('\n')
    .filter(line => line.startsWith('■'))
    .map(line => line.replace(/^■\s*/, ''));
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

  await page.goto("https://editor.note.com/new/", { waitUntil: "networkidle", timeout: 30000 });
  await sleep(6000);

  const hasPM = await page.evaluate(() => !!document.querySelector('.ProseMirror'));
  if (!hasPM) { console.log("No ProseMirror!"); await browser.close(); return; }

  // === COVER IMAGE (見出し画像) ===
  if (art.coverImage && fs.existsSync(art.coverImage)) {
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
  if (await titleArea.count() > 0) {
    await titleArea.click(); await sleep(200);
    await page.keyboard.type(art.title, { delay: 10 });
  } else {
    const anyTA = page.locator('textarea').first();
    if (await anyTA.count() > 0) { await anyTA.click(); await sleep(200); await anyTA.fill(art.title); }
  }
  console.log("Title typed");
  await sleep(300);

  // === BODY ===
  const pm = page.locator('.ProseMirror').first();
  await pm.click(); await sleep(300);

  const hasAffiliates = art.affiliateLinks && art.affiliateLinks.length > 0;

  // Stealth-marketing rules treat an end-only disclosure as unclear, so it also goes first.
  if (hasAffiliates) {
    await typeLine(page, "※この記事にはアフィリエイト広告（PR）を含みます。");
    await typeLine(page, "");
  }

  // --- 1. Table of Contents (目次) ---
  const sections = extractSections(art.body);
  if (sections.length > 0) {
    console.log("Writing table of contents...");
    await typeLine(page, "▼ 目次");
    await typeLine(page, "");
    for (const sec of sections) {
      await typeLine(page, `・${sec}`);
    }
    await typeLine(page, "");
    await typeLine(page, "━━━━━━━━━━━━━━━━━━━━");
    await typeLine(page, "");
  }

  // --- 2. Body content (sections with images) ---
  const rawLines = art.body.split('\n');
  let sectionIdx = 0;

  // Skip PR line at beginning if present (will be added at end)
  let startIdx = 0;
  for (let i = 0; i < rawLines.length; i++) {
    const trimmed = rawLines[i].trim();
    if (trimmed.includes('アフィリエイト広告') || trimmed.includes('（PR）') || trimmed.includes('【PR】')) {
      startIdx = i + 1;
      while (startIdx < rawLines.length && rawLines[startIdx].trim() === '') startIdx++;
      break;
    }
    if (trimmed !== '' && !trimmed.includes('PR')) break;
  }

  // Also find where the footer/CTA section starts (LP/LINE links at bottom of body)
  let endIdx = rawLines.length;
  for (let i = rawLines.length - 1; i >= 0; i--) {
    const line = rawLines[i].trim();
    if (line.startsWith('■')) break;
    if (line.includes(LP_URL) || line.includes(LINE_URL) || line.includes('おすすめ転職エージェント一覧') || line.startsWith('👉') || line.startsWith('📋') || line.startsWith('📱')) {
      endIdx = i;
    }
  }

  for (let i = startIdx; i < endIdx; i++) {
    const line = rawLines[i];

    if (line.trim() === '') {
      await page.keyboard.press("Enter");
      await sleep(10);
      continue;
    }

    if (line.startsWith('■')) {
      await page.keyboard.type(line, { delay: 3 });
      await page.keyboard.press("Enter");
      await sleep(300);

      const imgPath = art.sectionImages?.[sectionIdx];
      const MAX_IMAGES = 6;
      if (imgPath && fs.existsSync(imgPath) && totalImgs < MAX_IMAGES) {
        console.log(`  Inserting section image ${sectionIdx + 1}...`);
        await insertImage(page, imgPath);
        await page.keyboard.press("ArrowDown"); await sleep(300);
        await page.keyboard.press("End"); await sleep(200);
      }
      sectionIdx++;
      continue;
    }

    // Regular line
    await page.keyboard.type(line, { delay: 2 });
    await page.keyboard.press("Enter");
    await sleep(5);
  }

  // --- 3. Affiliate links as text links (skip if no affiliates) ---
  if (hasAffiliates) {
    await typeLine(page, "");
    await typeLine(page, "━━━━━━━━━━━━━━━━━━━━");
    await typeLine(page, "");
    await typeLine(page, "【PR】以下はアフィリエイト広告のリンクです。");
    console.log("Inserting affiliate text links...");
    for (const link of art.affiliateLinks) {
      await typeTextLink(page, link.text, link.url);
      await sleep(200);
    }
    await typeLine(page, "");
  }

  // LP and LINE links
  await typeLine(page, "");
  console.log("Inserting LP and LINE links...");
  await typeTextLink(page, "おすすめ転職エージェント一覧をチェックする", LP_URL);
  await typeLine(page, "");
  await typeTextLink(page, "公式LINE｜無料キャリア相談はこちら", LINE_URL);
  await typeLine(page, "");

  // --- 4. PR disclaimer at the very end (only if affiliates) ---
  if (hasAffiliates) {
    await typeLine(page, "━━━━━━━━━━━━━━━━━━━━");
    await typeLine(page, "本記事にはアフィリエイト広告（PR）を含みます。");
  }

  console.log(`\nTotal images: ${totalImgs}`);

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
    return { imgs: s3, links: links.length, textLen: pm.innerText.length };
  });
  console.log("Verify:", JSON.stringify(verify));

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

  if (art.hashtags && art.hashtags.length > 0) {
    const tagInput = page.locator('input[placeholder*="タグ"]').first();
    if (await tagInput.count() > 0) {
      for (const tag of art.hashtags) {
        await tagInput.click();
        await tagInput.fill(tag);
        await page.keyboard.press("Enter");
        await sleep(500);
      }
      console.log(`  Added ${art.hashtags.length} hashtags`);
    }
  }

  // Publish
  console.log("\nPublishing...");
  const publishBtn = page.locator('button').filter({ hasText: /投稿する/ }).first();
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
      const finalBtn = page.locator('button').filter({ hasText: /投稿する/ }).first();
      if (await finalBtn.count() > 0) {
        await finalBtn.click();
        await sleep(10000);
        console.log("  Published!");
        console.log("  URL:", page.url());
      }
    }
  }

  fs.writeFileSync(AUTH, JSON.stringify(await ctx.storageState(), null, 2));
  await browser.close();
  console.log("Done!");
}

main().catch(e => { console.error(e.message); process.exit(1); });
