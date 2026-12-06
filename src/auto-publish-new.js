// auto-publish-new.js — Creates and publishes a NEW note.com article
// Usage: node auto-publish-new.js <path-to-article-json>
// The JSON file should have: { title, body, cta, ctaUrl, ctaSub, ctaSubUrl, hashtags, richImage, sectionImages[] }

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

const art = JSON.parse(fs.readFileSync(articlePath, "utf8"));
const config = JSON.parse(fs.readFileSync(SERIES_CONFIG, "utf8"));
const LP_URL = config.agentListPage || "https://takuya258222-droid.github.io/AI/agents/";
const LINE_URL = config.lineUrl || "https://career-line-bot.career-line-bot.workers.dev/l/note-profile";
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

// Type text, then select it and apply a hyperlink using execCommand
async function typeTextLink(page, anchorText, url) {
  // Type the anchor text
  await page.keyboard.type(anchorText, { delay: 3 });
  await sleep(300);

  // Select the text by pressing Shift+ArrowLeft for each character
  for (let i = 0; i < [...anchorText].length; i++) {
    await page.keyboard.press("Shift+ArrowLeft");
  }
  await sleep(300);

  // Apply the link using execCommand
  const result = await page.evaluate((linkUrl) => {
    return document.execCommand('createLink', false, linkUrl);
  }, url);

  if (result) {
    console.log(`    Text link created: "${anchorText}" -> ${url.substring(0, 50)}...`);
  } else {
    console.log(`    WARN: execCommand failed for "${anchorText}"`);
  }

  // Move cursor to end of link and press Enter
  await page.keyboard.press("End");
  await sleep(100);
  await page.keyboard.press("Enter");
  await sleep(100);
  return result;
}

async function typeURL(page, url) {
  await page.keyboard.type(url, { delay: 2 });
  await page.keyboard.press("Enter");
  await sleep(800);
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

  // Create new article
  await page.goto("https://editor.note.com/new/", { waitUntil: "networkidle", timeout: 30000 });
  await sleep(6000);

  const hasPM = await page.evaluate(() => !!document.querySelector('.ProseMirror'));
  if (!hasPM) { console.log("No ProseMirror!"); await browser.close(); return; }

  // Type title
  const titleArea = page.locator('textarea[placeholder="記事タイトル"]').first();
  if (await titleArea.count() > 0) {
    await titleArea.click(); await sleep(200);
    await page.keyboard.type(art.title, { delay: 10 });
    await sleep(300);
  }
  console.log("Title typed");

  // Click into body
  const pm = page.locator('.ProseMirror').first();
  await pm.click(); await sleep(300);

  // === INSERT LP LINK AT THE BEGINNING ===
  console.log("Inserting LP link at beginning...");
  await typeTextLink(page, "👉 おすすめ転職エージェント一覧はこちら", LP_URL);
  await typeLine(page, "");
  await typeLine(page, "━━━━━━━━━━━━━━━━━━━━");
  await typeLine(page, "");

  // Parse body
  const rawLines = art.body.split('\n');
  const paragraphs = [];
  let current = [];
  for (const line of rawLines) {
    if (line.trim() === '') {
      if (current.length > 0) { paragraphs.push(current); current = []; }
      paragraphs.push([]);
    } else {
      current.push(line);
    }
  }
  if (current.length > 0) paragraphs.push(current);

  let sectionIdx = 0;
  let richInserted = false;
  let ctaInserted = false;

  for (let pi = 0; pi < paragraphs.length; pi++) {
    const para = paragraphs[pi];

    if (para.length === 0) {
      await page.keyboard.press("Enter");
      await sleep(10);
      continue;
    }

    // CTA block — now with text links instead of bare URLs
    if (para[0].startsWith('👇') && !ctaInserted) {
      ctaInserted = true;
      if (art.ctaImage && fs.existsSync(art.ctaImage)) {
        console.log(`  Inserting CTA image...`);
        await insertImage(page, art.ctaImage);
        await page.keyboard.press("ArrowDown"); await sleep(500);
        await page.keyboard.press("End"); await sleep(300);
      }

      await typeLine(page, '');
      await typeLine(page, '━━━━━━━━━━━━━━━━━━━━');
      await typeLine(page, '');
      await typeLine(page, '📌 無料で今すぐ相談できます');
      await typeLine(page, '');

      // Primary CTA as text link
      await typeTextLink(page, `👉 ${art.cta}`, art.ctaUrl);
      await typeLine(page, '✅ 完全無料 ／ 相談だけでもOK ／ スマホで3分');
      await typeLine(page, '');

      // Secondary CTA as text link
      if (art.ctaSub && art.ctaSubUrl) {
        await typeTextLink(page, `👉 ${art.ctaSub}`, art.ctaSubUrl);
        await typeLine(page, '');
      }

      // LP link in CTA section
      await typeTextLink(page, "📋 その他のおすすめエージェント一覧はこちら", LP_URL);
      await typeLine(page, '');

      // LINE link in CTA section
      await typeTextLink(page, "📱 公式LINE｜無料キャリア診断はこちら", LINE_URL);
      await typeLine(page, '');

      await typeLine(page, '━━━━━━━━━━━━━━━━━━━━');
      await typeLine(page, '');
      await typeLine(page, '💡 迷ったらまずは無料相談。話すだけで視界が開けます。');
      continue;
    }

    const isSection = para[0].startsWith('■');

    if (isSection) {
      await page.keyboard.type(para[0], { delay: 3 });
      await page.keyboard.press("Enter");
      await sleep(300);

      sectionIdx++;
      const imgPath = art.sectionImages?.[sectionIdx - 1];
      if (imgPath && fs.existsSync(imgPath)) {
        console.log(`  Inserting section image ${sectionIdx}...`);
        await insertImage(page, imgPath);
        await page.keyboard.press("ArrowDown"); await sleep(300);
        await page.keyboard.press("End"); await sleep(200);
      }

      for (let li = 1; li < para.length; li++) {
        await page.keyboard.type(para[li], { delay: 2 });
        if (li < para.length - 1) {
          await page.keyboard.down("Shift");
          await page.keyboard.press("Enter");
          await page.keyboard.up("Shift");
        } else {
          await page.keyboard.press("Enter");
        }
        await sleep(5);
      }
      continue;
    }

    // Rich infographic after first paragraph
    if (!richInserted && pi >= 1) {
      richInserted = true;
      if (art.richImage && fs.existsSync(art.richImage)) {
        console.log(`  Inserting rich infographic...`);
        await insertImage(page, art.richImage);
        await page.keyboard.press("ArrowDown"); await sleep(300);
        await page.keyboard.press("End"); await sleep(200);
      }
    }

    // Regular paragraph
    for (let li = 0; li < para.length; li++) {
      await page.keyboard.type(para[li], { delay: 2 });
      if (li < para.length - 1) {
        await page.keyboard.down("Shift");
        await page.keyboard.press("Enter");
        await page.keyboard.up("Shift");
      } else {
        await page.keyboard.press("Enter");
      }
      await sleep(5);
    }
  }

  // === INSERT LP LINK AND LINE LINK AT THE END ===
  await typeLine(page, "");
  await typeLine(page, "━━━━━━━━━━━━━━━━━━━━");
  console.log("Inserting LP and LINE links at end...");
  await typeTextLink(page, "👉 おすすめ転職エージェント一覧をチェックする", LP_URL);
  await typeLine(page, "");
  await typeTextLink(page, "📱 公式LINE｜無料キャリア診断はこちら", LINE_URL);
  await typeLine(page, "");

  console.log(`\nTotal images: ${totalImgs}`);

  // Save draft first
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
    const linkDetails = Array.from(links).map(a => ({ text: a.textContent?.substring(0, 40), href: a.href?.substring(0, 60) }));
    return { imgs: s3, links: links.length, linkDetails };
  });
  console.log("Verify:", JSON.stringify(verify));

  // Add hashtags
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
    const url = page.url();
    console.log("  URL:", url);
    const match = url.match(/note\.com\/[^/]+\/(n[a-f0-9]+)/);
    if (match) console.log("  NoteKey:", match[1]);
  } else {
    const pubBtn = page.locator('button').filter({ hasText: /公開に進む/ }).first();
    if (await pubBtn.count() > 0) {
      await pubBtn.click();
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

  // Save cookies
  fs.writeFileSync(AUTH, JSON.stringify(await ctx.storageState(), null, 2));
  await browser.close();
  console.log("Done!");
}

main().catch(e => { console.error(e.message); process.exit(1); });
