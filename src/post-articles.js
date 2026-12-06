const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const AUTH_FILE = "/home/user/AI/config/note-auth.json";
const IMAGES_DIR = "/home/user/AI/images";
const SS = "/home/user/AI/screenshots";
const ARTICLES_FILE = "/home/user/AI/src/nagi-articles.json";

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

function escapeHtml(text) {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function uuid() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0;
    return (c === "x" ? r : (r & 0x3 | 0x8)).toString(16);
  });
}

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

async function uploadImageViaNewPage(context, imgPath) {
  const page = await context.newPage();
  let productionUrl = null;

  page.on("response", async resp => {
    if (resp.url().includes("note_eyecatch") && resp.request().method() === "POST") {
      try { const j = await resp.json(); productionUrl = j.data?.url; } catch(e) {}
    }
  });

  await page.goto("https://note.com/new", { waitUntil: "networkidle", timeout: 30000 });
  await sleep(5000);
  try { await page.waitForSelector("textarea", { timeout: 15000 }); }
  catch(e) { await sleep(10000); }

  // Type dummy title to create the note
  const titleEl = page.locator("textarea").first();
  await titleEl.click();
  await titleEl.fill("tmp-" + Date.now());
  await sleep(1000);

  // Upload as eyecatch
  const coverSvg = page.locator('svg[aria-label="画像を追加"]');
  if (await coverSvg.count() === 0) { await page.close(); return null; }
  await coverSvg.locator("../..").click();
  await sleep(1500);

  const uploadOpt = page.locator("text=画像をアップロード").first();
  if (await uploadOpt.count() === 0) { await page.close(); return null; }

  const [fc] = await Promise.all([
    page.waitForEvent("filechooser", { timeout: 8000 }),
    uploadOpt.click()
  ]);
  await fc.setFiles(imgPath);
  await sleep(4000);

  const saveBtn = page.locator(".ReactModalPortal button").filter({ hasText: "保存" }).first();
  if (await saveBtn.count() > 0) {
    await saveBtn.click({ force: true });
    await sleep(4000);
  }

  await page.close();
  return productionUrl;
}

function buildBodyHtml(article, sectionImageUrls) {
  const bodyParts = article.body.split(/(?=\n■ )/);
  let html = "";
  let imgIdx = 0;

  for (let i = 0; i < bodyParts.length; i++) {
    const lines = bodyParts[i].split("\n");
    for (const line of lines) {
      if (line.trim() === "") {
        html += `<p name="${uuid()}" id="${uuid()}"><br></p>`;
      } else {
        html += `<p name="${uuid()}" id="${uuid()}">${escapeHtml(line)}</p>`;
      }
    }

    if (imgIdx < sectionImageUrls.length && sectionImageUrls[imgIdx]) {
      const uid = uuid();
      html += `<figure name="${uid}" id="${uid}"><img src="${sectionImageUrls[imgIdx]}" alt="" width="620" height="194"><figcaption></figcaption></figure>`;
      imgIdx++;
    }
  }

  html += `<p name="${uuid()}" id="${uuid()}"><br></p>`;
  html += `<p name="${uuid()}" id="${uuid()}">${escapeHtml(article.cta)}</p>`;
  html += `<p name="${uuid()}" id="${uuid()}">${escapeHtml(article.ctaUrl)}</p>`;
  html += `<p name="${uuid()}" id="${uuid()}"><br></p>`;
  html += `<p name="${uuid()}" id="${uuid()}">${escapeHtml(article.ctaSub)}</p>`;
  html += `<p name="${uuid()}" id="${uuid()}">${escapeHtml(article.ctaSubUrl)}</p>`;

  return html;
}

async function addHashtags(page, hashtags) {
  await sleep(2000);
  const input = page.locator('input[placeholder*="ハッシュタグ"]').first();
  if (await input.count() === 0) {
    console.log("  [Tags] Input not found, waiting more...");
    await sleep(3000);
    if (await input.count() === 0) {
      console.log("  [Tags] Still not found");
      return;
    }
  }
  await input.scrollIntoViewIfNeeded();
  await sleep(500);
  for (const tag of hashtags.slice(0, 15)) {
    await input.click();
    await input.fill(tag);
    await sleep(200);
    await page.keyboard.press("Enter");
    await sleep(400);
  }
  console.log(`  [Tags] Added ${Math.min(hashtags.length, 15)} tags`);
}

async function postArticle(context, article) {
  console.log(`\n${"=".repeat(60)}`);
  console.log(`ARTICLE ${article.number}: ${article.title}`);
  console.log(`${"=".repeat(60)}`);

  // Phase 1: Upload all images via separate pages to get production URLs
  console.log("  [Phase 1] Uploading images...");
  const sectionImages = article.sectionImages || [];
  const sectionPaths = sectionImages.map(si => path.join(IMAGES_DIR, `${si.id}.png`)).filter(p => fs.existsSync(p));
  const coverPath = path.join(IMAGES_DIR, `cover_no${article.number}.png`);

  // Upload section images first
  const sectionUrls = [];
  for (let i = 0; i < sectionPaths.length; i++) {
    console.log(`    Section ${i+1}/${sectionPaths.length}: ${path.basename(sectionPaths[i])}`);
    const url = await uploadImageViaNewPage(context, sectionPaths[i]);
    sectionUrls.push(url);
    if (url) console.log(`      OK: ${url.substring(60, 120)}...`);
    else console.log(`      FAILED`);
  }
  console.log(`  [Phase 1] Got ${sectionUrls.filter(Boolean).length}/${sectionPaths.length} section URLs`);

  // Phase 2: Create the actual article
  console.log("  [Phase 2] Creating article...");
  const page = await context.newPage();

  page.on("response", async resp => {
    if (resp.url().includes("note_eyecatch") && resp.request().method() === "POST") {
      try { const j = await resp.json(); console.log(`    Cover uploaded: ${j.data?.url?.substring(60, 120)}...`); } catch(e) {}
    }
  });

  await page.goto("https://note.com/new", { waitUntil: "networkidle", timeout: 30000 });
  await sleep(5000);
  try { await page.waitForSelector("textarea", { timeout: 15000 }); }
  catch(e) { await sleep(10000); }

  // Title
  const titleEl = page.locator("textarea").first();
  await titleEl.click();
  await titleEl.fill(article.title);
  await sleep(1500);

  // Cover image
  if (fs.existsSync(coverPath)) {
    console.log("  [Cover] Uploading...");
    const coverSvg = page.locator('svg[aria-label="画像を追加"]');
    if (await coverSvg.count() > 0) {
      await coverSvg.locator("../..").click();
      await sleep(1500);
      const [fc] = await Promise.all([
        page.waitForEvent("filechooser", { timeout: 8000 }),
        page.locator("text=画像をアップロード").first().click()
      ]);
      await fc.setFiles(coverPath);
      await sleep(4000);
      const saveBtn = page.locator(".ReactModalPortal button").filter({ hasText: "保存" }).first();
      if (await saveBtn.count() > 0) {
        await saveBtn.click({ force: true });
        await sleep(4000);
      }
      console.log("  [Cover] Done");
    }
  }

  // Enter minimal text into editor body
  const pm = page.locator(".ProseMirror").first();
  await pm.click();
  await sleep(500);
  await page.keyboard.type(".", { delay: 2 });
  await sleep(500);

  // Initial save to get note ID
  await page.keyboard.press("Control+s");
  await sleep(5000);

  // Phase 3: Hashtags FIRST (before body injection so final save doesn't overwrite)
  console.log("  [Phase 3] Hashtags...");
  const publishBtn = page.locator("button").filter({ hasText: "公開に進む" }).first();
  if (await publishBtn.count() > 0) {
    await publishBtn.click();
    await sleep(3000);
    await addHashtags(page, article.hashtags);
    const cancelBtn = page.locator("button").filter({ hasText: "キャンセル" }).first();
    if (await cancelBtn.count() > 0) {
      await cancelBtn.click();
      await sleep(2000);
    }
  }

  // Phase 4: Intercept save and inject full body with production image URLs (LAST step)
  console.log("  [Phase 4] Injecting body with images...");
  const bodyHtml = buildBodyHtml(article, sectionUrls);

  let intercepted = false;
  await page.route("**/api/**/draft_save**", async route => {
    try {
      const body = JSON.parse(route.request().postData());
      body.body = bodyHtml;
      body.name = article.title;
      intercepted = true;
      await route.continue({ postData: JSON.stringify(body) });
    } catch(e) { await route.continue(); }
  });

  // Trigger save
  await pm.click();
  await sleep(300);
  await page.keyboard.type("x");
  await sleep(500);
  await page.keyboard.press("Control+s");
  await sleep(8000);
  await page.unroute("**/api/**/draft_save**");

  if (!intercepted) {
    console.log("  [Warning] First intercept failed, retrying...");
    await page.route("**/api/**/draft_save**", async route => {
      try {
        const body = JSON.parse(route.request().postData());
        body.body = bodyHtml;
        body.name = article.title;
        intercepted = true;
        await route.continue({ postData: JSON.stringify(body) });
      } catch(e) { await route.continue(); }
    });
    await page.keyboard.type("y");
    await sleep(300);
    await page.keyboard.press("Control+s");
    await sleep(8000);
    await page.unroute("**/api/**/draft_save**");
  }

  console.log(`  [Save] Intercepted: ${intercepted}`);

  // Phase 5: Verify
  const editUrl = page.url();
  await page.goto(editUrl, { waitUntil: "networkidle", timeout: 30000 });
  await sleep(5000);

  const result = await page.evaluate(() => {
    const pm = document.querySelector(".ProseMirror");
    return {
      imgCount: pm?.querySelectorAll("img").length || 0,
      figCount: pm?.querySelectorAll("figure").length || 0,
      charCount: document.body.innerText.match(/(\d[\d,]*)\s*文字/)?.[0] || "unknown"
    };
  });

  console.log(`  [Done] Images: ${result.imgCount}, Figures: ${result.figCount}, Chars: ${result.charCount}`);
  await page.screenshot({ path: `${SS}/post_art${article.number}_verified.png` });

  const newState = await context.storageState();
  fs.writeFileSync(AUTH_FILE, JSON.stringify(newState, null, 2));
  await page.close();

  return { number: article.number, images: result.imgCount, chars: result.charCount, intercepted };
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
      const r = await postArticle(context, article);
      results.push(r);
      console.log(`\n  >>> Article ${article.number} DONE <<<`);
      await sleep(5000);
    } catch (e) {
      console.error(`  !!! Article ${article.number} FAILED: ${e.message}`);
      results.push({ number: article.number, error: e.message.substring(0, 100) });
    }
  }

  console.log("\n\n========== RESULTS ==========");
  results.forEach(r => {
    if (r.error) console.log(`Art ${r.number}: FAILED - ${r.error}`);
    else console.log(`Art ${r.number}: OK (${r.images} images, ${r.chars}, intercepted: ${r.intercepted})`);
  });

  await browser.close();
}

main().catch(e => { console.error("FATAL:", e.message); process.exit(1); });
