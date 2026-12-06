const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const AUTH_FILE = "/home/user/AI/config/note-auth.json";
const IMAGES_DIR = "/home/user/AI/images";
const SS = "/home/user/AI/screenshots";
const ARTICLES_FILE = "/home/user/AI/src/nagi-articles.json";

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

async function typeText(page, text) {
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    if (lines[i] === "") {
      await page.keyboard.press("Enter");
    } else {
      await page.keyboard.type(lines[i], { delay: 1 });
      if (i < lines.length - 1) await page.keyboard.press("Enter");
    }
    if (i % 80 === 0 && i > 0) await sleep(200);
  }
}

async function uploadCoverImage(page, imgPath) {
  console.log("  [Cover] Clicking icon...");
  const coverSvg = page.locator('svg[aria-label="画像を追加"]');
  if (await coverSvg.count() === 0) { console.log("  [Cover] Icon not found"); return false; }
  await coverSvg.locator('../..').click();
  await sleep(1500);

  const uploadOpt = page.locator('text=画像をアップロード').first();
  if (await uploadOpt.count() === 0) { console.log("  [Cover] Upload option not found"); return false; }

  const [fc] = await Promise.all([
    page.waitForEvent('filechooser', { timeout: 8000 }),
    uploadOpt.click()
  ]);
  await fc.setFiles(imgPath);
  console.log("  [Cover] File set, waiting for cropper...");
  await sleep(4000);

  const saveBtn = page.locator('.ReactModalPortal button').filter({ hasText: '保存' }).first();
  if (await saveBtn.count() > 0) {
    await saveBtn.click({ force: true });
    await sleep(4000);
    console.log("  [Cover] Saved!");
    return true;
  }
  console.log("  [Cover] Save button not found");
  return false;
}

async function insertBodyImage(page, imgPath) {
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await sleep(800);

  const menuBtn = page.locator('.sc-876c5825-1').first();
  if (await menuBtn.count() === 0 || !(await menuBtn.isVisible())) {
    console.log("    [Img] Menu button not found/visible");
    return false;
  }

  await menuBtn.click({ force: true });
  await sleep(1000);

  const imgBtn = page.locator('button').filter({ hasText: /^画像$/ }).first();
  if (await imgBtn.count() === 0) {
    console.log("    [Img] 画像 button not found");
    await page.keyboard.press("Escape");
    return false;
  }

  try {
    const [fc] = await Promise.all([
      page.waitForEvent('filechooser', { timeout: 8000 }),
      imgBtn.click()
    ]);
    await fc.setFiles(imgPath);
    await sleep(5000);

    const hasImg = await page.evaluate(() => {
      const pm = document.querySelector('.ProseMirror');
      return pm ? pm.querySelectorAll('img, figure.image').length : 0;
    });
    console.log("    [Img] Images in editor:", hasImg);

    await page.keyboard.press("ArrowDown");
    await sleep(300);
    await page.keyboard.press("Enter");
    await sleep(300);
    return true;
  } catch (e) {
    console.log("    [Img] Failed:", e.message.substring(0, 80));
    await page.keyboard.press("Escape");
    await sleep(500);
    return false;
  }
}

async function addHashtags(page, hashtags) {
  console.log("  [Tags] Adding", hashtags.length, "hashtags...");

  const input = page.locator('input[placeholder*="ハッシュタグ"]').first();
  if (await input.count() === 0) {
    console.log("  [Tags] Input not found, trying fallback...");
    const anyInput = page.locator('.publish-settings input, [class*="tag"] input, [class*="hash"] input').first();
    if (await anyInput.count() === 0) {
      console.log("  [Tags] No input found");
      return;
    }
    for (const tag of hashtags.slice(0, 15)) {
      await anyInput.click();
      await anyInput.fill(tag);
      await sleep(300);
      await page.keyboard.press("Enter");
      await sleep(500);
    }
  } else {
    for (const tag of hashtags.slice(0, 15)) {
      await input.click();
      await input.fill(tag);
      await sleep(300);
      await page.keyboard.press("Enter");
      await sleep(500);
    }
  }
  console.log("  [Tags] Done");
}

async function postArticle(context, article, articleIndex) {
  const page = await context.newPage();
  console.log(`\n${"=".repeat(60)}`);
  console.log(`ARTICLE ${article.number}: ${article.title}`);
  console.log(`${"=".repeat(60)}`);

  await page.goto("https://note.com/new", { waitUntil: "networkidle", timeout: 30000 });
  await sleep(5000);

  try { await page.waitForSelector('textarea', { timeout: 15000 }); }
  catch(e) { await sleep(10000); }

  // 1. Title
  console.log("  [Title] Filling...");
  const titleEl = page.locator('textarea').first();
  await titleEl.click();
  await titleEl.fill(article.title);
  await sleep(1000);

  // 2. Cover image
  const coverPath = path.join(IMAGES_DIR, `cover_no${article.number}.png`);
  if (fs.existsSync(coverPath)) {
    await uploadCoverImage(page, coverPath);
  }

  // 3. Click into body editor
  console.log("  [Body] Entering editor...");
  const pm = page.locator('.ProseMirror').first();
  await pm.click();
  await sleep(500);

  // 4. Type body text with section images interspersed
  const bodyParts = splitBodyAtSections(article.body);
  const sectionImages = article.sectionImages || [];

  for (let i = 0; i < bodyParts.length; i++) {
    console.log(`  [Body] Section ${i + 1}/${bodyParts.length} (${bodyParts[i].length} chars)...`);
    await typeText(page, bodyParts[i]);
    await sleep(500);

    if (i < sectionImages.length) {
      const imgPath = path.join(IMAGES_DIR, `${sectionImages[i].id}.png`);
      if (fs.existsSync(imgPath)) {
        console.log(`  [Body] Inserting image: ${sectionImages[i].id}`);
        const ok = await insertBodyImage(page, imgPath);
        if (!ok) {
          await page.keyboard.press("Enter");
          await sleep(300);
        }
      }
    }
  }

  // 5. CTA section
  console.log("  [CTA] Adding...");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await typeText(page, article.cta);
  await page.keyboard.press("Enter");
  await typeText(page, article.ctaUrl);
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await typeText(page, article.ctaSub);
  await page.keyboard.press("Enter");
  await typeText(page, article.ctaSubUrl);
  await sleep(500);

  // 6. Screenshot before save
  await page.evaluate(() => window.scrollTo(0, 0));
  await sleep(500);
  await page.screenshot({ path: `${SS}/post_art${article.number}_top.png` });

  // 7. Save as draft
  console.log("  [Save] Saving draft...");
  await page.keyboard.press("Control+s");
  await sleep(3000);

  const saveBtn = page.locator('button').filter({ hasText: '下書き保存' }).first();
  if (await saveBtn.count() > 0) {
    await saveBtn.click({ force: true });
    await sleep(3000);
  }

  // Count images in editor before leaving
  const imgCount = await page.evaluate(() => {
    const pm = document.querySelector('.ProseMirror');
    return pm ? pm.querySelectorAll('img, figure.image').length : 0;
  });
  const charCount = await page.evaluate(() => {
    const m = document.body.innerText.match(/(\d[\d,]*)\s*文字/);
    return m ? m[0] : 'unknown';
  });
  console.log(`  [Editor] Images: ${imgCount}, Chars: ${charCount}`);

  // 8. Add hashtags via publish settings
  console.log("  [Publish] Opening settings...");
  const publishBtn = page.locator('button').filter({ hasText: '公開に進む' }).first();
  if (await publishBtn.count() > 0) {
    await publishBtn.click();
    await sleep(3000);

    await addHashtags(page, article.hashtags);
    await page.screenshot({ path: `${SS}/post_art${article.number}_tags.png` });

    // Go back to editor (click キャンセル)
    const cancelBtn = page.locator('button').filter({ hasText: 'キャンセル' }).first();
    if (await cancelBtn.count() > 0) {
      await cancelBtn.click();
      await sleep(2000);
    }
  }

  // Final save
  await page.keyboard.press("Control+s");
  await sleep(3000);

  await page.screenshot({ path: `${SS}/post_art${article.number}_final.png` });

  // Save updated cookies
  const newState = await context.storageState();
  fs.writeFileSync(AUTH_FILE, JSON.stringify(newState, null, 2));

  await page.close();
  return { number: article.number, images: imgCount, chars: charCount };
}

function splitBodyAtSections(body) {
  const parts = body.split(/(?=\n■ )/);
  if (parts.length <= 3) return parts;
  const result = [];
  const chunkSize = Math.ceil(parts.length / 4);
  for (let i = 0; i < parts.length; i += chunkSize) {
    result.push(parts.slice(i, i + chunkSize).join(""));
  }
  return result.slice(0, 4);
}

async function main() {
  const articleNum = process.argv[2] ? parseInt(process.argv[2]) : null;
  const articles = JSON.parse(fs.readFileSync(ARTICLES_FILE, "utf8"));
  const toPost = articleNum ? articles.filter(a => a.number === articleNum) : articles;

  if (toPost.length === 0) { console.log("No articles to post"); return; }

  fs.mkdirSync(SS, { recursive: true });

  const storageState = JSON.parse(fs.readFileSync(AUTH_FILE, "utf8"));
  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-blink-features=AutomationControlled"]
  });
  const context = await browser.newContext({
    storageState, locale: "ja-JP",
    viewport: { width: 1280, height: 900 },
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36"
  });

  const results = [];
  for (const article of toPost) {
    try {
      const r = await postArticle(context, article, results.length);
      results.push(r);
      console.log(`\n  >>> Article ${article.number} DONE <<<`);
      await sleep(3000);
    } catch (e) {
      console.error(`  !!! Article ${article.number} FAILED: ${e.message}`);
      results.push({ number: article.number, error: e.message.substring(0, 100) });
    }
  }

  console.log("\n\n========== RESULTS ==========");
  results.forEach(r => {
    if (r.error) console.log(`Art ${r.number}: FAILED - ${r.error}`);
    else console.log(`Art ${r.number}: OK (${r.images} images, ${r.chars})`);
  });

  await browser.close();
}

main().catch(e => { console.error("FATAL:", e.message); process.exit(1); });
