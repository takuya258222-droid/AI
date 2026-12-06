const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");

const AUTH_FILE = path.join(__dirname, "..", "config", "note-auth.json");
const ARTICLES_FILE = path.join(__dirname, "note-articles.json");
const SCREENSHOT_DIR = path.join(__dirname, "..", "screenshots");
const IMAGES_DIR = path.join(__dirname, "..", "images");

fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
fs.mkdirSync(IMAGES_DIR, { recursive: true });

// --- Config ---
const MODE = process.env.NOTE_MODE || "draft"; // "draft" or "publish"
const ARTICLE_NUMBERS = process.env.NOTE_ARTICLES
  ? process.env.NOTE_ARTICLES.split(",").map(Number)
  : null; // null = all

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function randomDelay(min, max) {
  return sleep(min + Math.random() * (max - min));
}

async function screenshot(page, name) {
  const filepath = path.join(SCREENSHOT_DIR, `note_${name}.png`);
  await page.screenshot({ path: filepath, fullPage: false });
  console.log(`  📸 ${name}`);
}

async function generateCoverImage(page, article) {
  const imgPath = path.join(IMAGES_DIR, `cover_no${article.number}.png`);
  const { line1, line2, line3, subtitle } = article.imageText;

  const colorSchemes = {
    7: { bg: "#1a5632", accent: "#4ade80" },
    8: { bg: "#1e3a5f", accent: "#60a5fa" },
    9: { bg: "#5b21b6", accent: "#c084fc" },
    10: { bg: "#7c2d12", accent: "#fb923c" },
    11: { bg: "#164e63", accent: "#22d3ee" },
    12: { bg: "#831843", accent: "#f472b6" },
  };
  const colors = colorSchemes[article.number] || {
    bg: "#1a1a2e",
    accent: "#e94560",
  };

  const dataUrl = await page.evaluate(
    ({ line1, line2, line3, subtitle, colors }) => {
      const canvas = document.createElement("canvas");
      canvas.width = 1280;
      canvas.height = 670;
      const ctx = canvas.getContext("2d");

      const grad = ctx.createLinearGradient(0, 0, 1280, 670);
      grad.addColorStop(0, colors.bg);
      grad.addColorStop(1, "#0a0a0a");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1280, 670);

      ctx.fillStyle = colors.accent + "15";
      ctx.beginPath();
      ctx.arc(1100, 100, 300, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(200, 600, 200, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = colors.accent + "30";
      ctx.lineWidth = 1;
      for (let i = 0; i < 1280; i += 40) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, 670);
        ctx.stroke();
      }
      for (let j = 0; j < 670; j += 40) {
        ctx.beginPath();
        ctx.moveTo(0, j);
        ctx.lineTo(1280, j);
        ctx.stroke();
      }

      ctx.fillStyle = colors.accent;
      ctx.fillRect(60, 50, 6, 80);

      ctx.font =
        "bold 22px 'Noto Sans JP', 'Hiragino Kaku Gothic ProN', sans-serif";
      ctx.fillStyle = colors.accent;
      ctx.fillText(subtitle, 80, 85);

      ctx.font =
        "bold 52px 'Noto Sans JP', 'Hiragino Kaku Gothic ProN', sans-serif";
      ctx.fillStyle = "#ffffff";
      ctx.fillText(line1, 60, 220);

      ctx.font =
        "bold 60px 'Noto Sans JP', 'Hiragino Kaku Gothic ProN', sans-serif";
      ctx.fillStyle = colors.accent;
      ctx.fillText(line2, 60, 330);

      ctx.font =
        "bold 48px 'Noto Sans JP', 'Hiragino Kaku Gothic ProN', sans-serif";
      ctx.fillStyle = "#ffffff";
      ctx.fillText(line3, 60, 430);

      ctx.fillStyle = colors.accent + "40";
      ctx.fillRect(60, 550, 400, 4);

      ctx.font =
        "18px 'Noto Sans JP', 'Hiragino Kaku Gothic ProN', sans-serif";
      ctx.fillStyle = "#ffffff99";
      ctx.fillText(
        "転職エージェントが語る、リアルな転職ストーリー",
        60,
        600
      );

      return canvas.toDataURL("image/png");
    },
    { line1, line2, line3, subtitle, colors }
  );

  const base64 = dataUrl.replace(/^data:image\/png;base64,/, "");
  fs.writeFileSync(imgPath, Buffer.from(base64, "base64"));
  console.log(`  🎨 カバー画像生成: cover_no${article.number}.png`);
  return imgPath;
}

function buildArticleBody(article) {
  const empathyList = article.empathy.map((e) => `✔ ${e}`).join("\n");

  let salarySection;
  if (article.salary.hourlyRate) {
    salarySection = `■ 給与の変化\n\n${article.salary.breakdown}`;
  } else {
    salarySection = `■ 給与の内訳（税込）\n\n${article.salary.breakdown}`;
  }

  return `本記事にはアフィリエイト広告（PR）を含みます。

${article.hook}

---

## こんな悩み、ありませんか？

${empathyList}

一つでも当てはまるなら、最後まで読んでみてください。

---

## 相談に来たときの状況

${article.background.age}歳、${article.background.qualification}。

${article.background.before}で働いていた${article.background.job}さん。

${article.background.reason}

---

## 転職活動のリアル

${article.selectionReality}

---

▼ 同じような悩みを持つ方へ。まずは無料で相談できます。

👉 ${article.cta}
${article.ctaUrl}

---

## 結果：給与はどう変わった？

${salarySection}

---

## 入職後・1年後のリアル

${article.oneYearLater}

---

## エージェントとしての一言

${article.agentComment}

---

## 最後に

${article.closing}

👉 ${article.cta}
${article.ctaUrl}

---

${article.hashtags.map((t) => `#${t}`).join(" ")}`;
}

async function checkAuth() {
  if (!fs.existsSync(AUTH_FILE)) {
    console.error("❌ 認証情報が見つかりません。");
    console.error("   先に認証を行ってください: npm run note:auth\n");
    console.error("   または手動でCookieを設定: node src/note-auth.js");
    process.exit(1);
  }

  const state = JSON.parse(fs.readFileSync(AUTH_FILE, "utf8"));
  const noteCookies = state.cookies.filter((c) =>
    c.domain.includes("note.com")
  );

  if (noteCookies.length === 0) {
    console.error("❌ note.comのCookieが含まれていません。");
    console.error("   再度ログインしてください: npm run note:auth");
    process.exit(1);
  }

  console.log(`✅ 認証情報を検出（Cookie ${noteCookies.length}個）`);
  return state;
}

async function verifyLogin(page) {
  await page.goto("https://note.com/dashboard", {
    waitUntil: "domcontentloaded",
    timeout: 30000,
  });
  await sleep(3000);

  const url = page.url();
  if (url.includes("/login")) {
    console.error("❌ セッションが期限切れです。再ログインしてください。");
    console.error("   npm run note:auth");
    return false;
  }

  console.log(`✅ ログイン確認OK: ${url}`);
  return true;
}

async function typeInEditor(page, text) {
  const lines = text.split("\n");
  for (let i = 0; i < lines.length; i++) {
    if (lines[i] === "") {
      await page.keyboard.press("Enter");
    } else {
      await page.keyboard.type(lines[i], { delay: 3 });
      if (i < lines.length - 1) {
        await page.keyboard.press("Enter");
      }
    }
    if (i % 20 === 0 && i > 0) {
      await sleep(300);
    }
  }
}

async function createArticle(page, article, coverImagePath) {
  console.log(`\n${"=".repeat(50)}`);
  console.log(`📝 記事No.${article.number}: ${article.title.substring(0, 50)}...`);
  console.log(`${"=".repeat(50)}`);

  await page.goto("https://note.com/new", {
    waitUntil: "domcontentloaded",
    timeout: 30000,
  });
  await sleep(4000);
  await screenshot(page, `article${article.number}_01_editor`);

  // --- Title ---
  const titleSelectors = [
    'textarea[placeholder*="タイトル"]',
    'div[data-placeholder*="タイトル"]',
    'textarea[placeholder*="title"]',
    '[class*="title"] textarea',
    "textarea:first-of-type",
  ];

  let titleFound = false;
  for (const sel of titleSelectors) {
    const el = page.locator(sel).first();
    if ((await el.count()) > 0) {
      await el.click();
      await el.fill(article.title);
      console.log(`  ✅ タイトル入力完了（${sel}）`);
      titleFound = true;
      break;
    }
  }

  if (!titleFound) {
    console.log("  ⚠️ タイトル欄が見つかりません。キーボード入力を試行...");
    await page.keyboard.type(article.title, { delay: 5 });
  }

  await sleep(1000);

  // --- Body ---
  const bodySelectors = [
    'div[contenteditable="true"][role="textbox"]',
    'div[data-placeholder*="本文"]',
    'div[data-placeholder*="ここに"]',
    ".ProseMirror",
    'div[contenteditable="true"]',
  ];

  let bodyFound = false;
  for (const sel of bodySelectors) {
    const els = page.locator(sel);
    const count = await els.count();
    if (count > 0) {
      // contenteditable might match title too; try last one or the one that isn't title
      const el = count > 1 ? els.nth(1) : els.first();
      await el.click();
      await sleep(500);
      console.log(`  本文入力欄を検出（${sel}）`);
      bodyFound = true;
      break;
    }
  }

  if (!bodyFound) {
    console.log("  ⚠️ 本文欄が見つかりません。Tab→入力を試行...");
    await page.keyboard.press("Tab");
    await sleep(500);
  }

  const articleBody = buildArticleBody(article);
  console.log("  ⏳ 本文入力中...");
  await typeInEditor(page, articleBody);
  console.log("  ✅ 本文入力完了");

  await sleep(2000);
  await screenshot(page, `article${article.number}_02_body`);

  // --- Cover Image ---
  if (coverImagePath && fs.existsSync(coverImagePath)) {
    console.log("  🖼️ カバー画像アップロード中...");
    try {
      const fileInput = page
        .locator('input[type="file"][accept*="image"]')
        .first();
      if ((await fileInput.count()) > 0) {
        await fileInput.setInputFiles(coverImagePath);
        await sleep(3000);
        console.log("  ✅ カバー画像アップロード完了");
      } else {
        const coverBtns = [
          'button:has-text("見出し画像")',
          'button:has-text("カバー画像")',
          '[class*="cover"] button',
        ];
        for (const sel of coverBtns) {
          const btn = page.locator(sel).first();
          if ((await btn.count()) > 0) {
            await btn.click();
            await sleep(1000);
            const fi = page.locator('input[type="file"]').first();
            if ((await fi.count()) > 0) {
              await fi.setInputFiles(coverImagePath);
              await sleep(3000);
              console.log("  ✅ カバー画像アップロード完了");
            }
            break;
          }
        }
      }
    } catch (err) {
      console.log(`  ⚠️ カバー画像アップロード失敗: ${err.message}`);
    }
  }

  await sleep(1000);

  // --- Save Draft (auto-save should handle this, but try explicit) ---
  console.log("  💾 下書き保存中...");
  await page.keyboard.press("Control+s");
  await sleep(3000);

  const saveBtns = [
    'button:has-text("下書き保存")',
    'button:has-text("保存")',
  ];
  for (const sel of saveBtns) {
    const btn = page.locator(sel).first();
    if ((await btn.count()) > 0) {
      await btn.click();
      await sleep(2000);
      console.log("  ✅ 明示的に下書き保存完了");
      break;
    }
  }

  await screenshot(page, `article${article.number}_03_saved`);

  // --- Publish (only if MODE=publish) ---
  if (MODE === "publish") {
    console.log("  🚀 公開処理中...");
    const publishBtns = [
      'button:has-text("公開")',
      'button:has-text("投稿")',
      'button:has-text("公開設定")',
    ];
    for (const sel of publishBtns) {
      const btn = page.locator(sel).first();
      if ((await btn.count()) > 0) {
        await btn.click();
        await sleep(2000);
        break;
      }
    }

    // Handle publish confirmation dialog if present
    const confirmBtns = [
      'button:has-text("投稿する")',
      'button:has-text("公開する")',
      'button:has-text("投稿")',
    ];
    for (const sel of confirmBtns) {
      const btn = page.locator(sel).first();
      if ((await btn.count()) > 0) {
        await btn.click();
        await sleep(3000);
        console.log("  ✅ 公開完了");
        break;
      }
    }

    await screenshot(page, `article${article.number}_04_published`);
  } else {
    console.log("  📋 下書きモード: 公開はスキップ");
  }

  console.log(`✅ 記事No.${article.number} 完了\n`);
}

async function main() {
  const articles = JSON.parse(fs.readFileSync(ARTICLES_FILE, "utf8"));
  const targetArticles = ARTICLE_NUMBERS
    ? articles.filter((a) => ARTICLE_NUMBERS.includes(a.number))
    : articles;

  console.log("=== note.com 記事自動投稿 ===");
  console.log(`モード: ${MODE === "publish" ? "🚀 公開" : "📋 下書き保存"}`);
  console.log(`対象記事: ${targetArticles.map((a) => `No.${a.number}`).join(", ")}`);
  console.log(`記事数: ${targetArticles.length}\n`);

  const storageState = await checkAuth();

  const browser = await chromium.launch({
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
  });

  const context = await browser.newContext({
    storageState,
    locale: "ja-JP",
    viewport: { width: 1280, height: 900 },
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  });

  const page = await context.newPage();

  try {
    // Verify login
    const loggedIn = await verifyLogin(page);
    if (!loggedIn) {
      await browser.close();
      process.exit(1);
    }

    // Generate cover images
    console.log("\n🎨 カバー画像を生成中...");
    await page.goto("about:blank");
    const coverPaths = {};
    for (const article of targetArticles) {
      coverPaths[article.number] = await generateCoverImage(page, article);
    }
    console.log("✅ 全カバー画像生成完了\n");

    // Create articles with human-like delays
    for (let i = 0; i < targetArticles.length; i++) {
      const article = targetArticles[i];
      await createArticle(page, article, coverPaths[article.number]);

      if (i < targetArticles.length - 1) {
        const delay = 5000 + Math.random() * 10000;
        console.log(`⏳ 次の記事まで ${Math.round(delay / 1000)}秒待機...\n`);
        await sleep(delay);
      }
    }

    // Save updated auth state (cookies may have been refreshed)
    const newState = await context.storageState();
    fs.writeFileSync(AUTH_FILE, JSON.stringify(newState, null, 2));
    console.log("🔄 認証情報を更新保存しました");

    console.log("\n=== 完了 ===");
    console.log(`📁 スクリーンショット: screenshots/`);
    console.log(`📁 カバー画像: images/`);
    if (MODE === "draft") {
      console.log("\n💡 公開するには: NOTE_MODE=publish npm run note:post");
    }
  } catch (error) {
    console.error(`\n❌ エラー: ${error.message}`);
    await screenshot(page, "error").catch(() => {});
    throw error;
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
