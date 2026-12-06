const { chromium } = require("playwright");
const fs = require("fs");

const AUTH_FILE = "/home/user/AI/config/note-auth.json";
const SS = "/home/user/AI/screenshots";

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

async function main() {
  const storageState = JSON.parse(fs.readFileSync(AUTH_FILE, "utf8"));
  const browser = await chromium.launch({ headless: true, args: ["--no-sandbox", "--disable-blink-features=AutomationControlled"] });
  const context = await browser.newContext({
    storageState, locale: "ja-JP",
    viewport: { width: 1280, height: 900 },
    userAgent: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36"
  });
  const page = await context.newPage();

  // Try note.com stats page
  console.log("=== note.com Stats ===");
  await page.goto("https://note.com/nagi_career/dashboard/stats", { waitUntil: "networkidle", timeout: 30000 });
  await sleep(5000);

  // Check if dashboard loaded or got blocked
  const title = await page.title();
  const url = page.url();
  console.log(`Title: ${title}`);
  console.log(`URL: ${url}`);

  if (url.includes("dashboard")) {
    await page.screenshot({ path: `${SS}/weekly_stats.png`, fullPage: true });

    // Try to extract stats
    const stats = await page.evaluate(() => {
      const text = document.body.innerText;
      return {
        pageText: text.substring(0, 2000),
        hasStats: text.includes("ビュー") || text.includes("インプレッション") || text.includes("スキ")
      };
    });
    console.log("Has stats:", stats.hasStats);
    if (stats.hasStats) {
      console.log("Page content:", stats.pageText);
    }
  } else {
    console.log("Dashboard blocked, trying API...");
  }

  // Try API endpoint for stats
  console.log("\n=== API Stats ===");
  try {
    const statsData = await page.evaluate(async () => {
      const resp = await fetch("https://note.com/api/v1/stats/pv", {
        credentials: "include",
        headers: { "Content-Type": "application/json" }
      });
      if (!resp.ok) return { error: resp.status };
      return await resp.json();
    });
    console.log("PV stats:", JSON.stringify(statsData).substring(0, 500));
  } catch(e) {
    console.log("API stats failed:", e.message);
  }

  // Try notes list
  console.log("\n=== My Notes ===");
  try {
    const notes = await page.evaluate(async () => {
      const resp = await fetch("https://note.com/api/v2/creators/nagi_career/contents?kind=note&page=1&per_page=10", {
        credentials: "include"
      });
      if (!resp.ok) return { error: resp.status };
      return await resp.json();
    });
    if (notes.data?.contents) {
      notes.data.contents.forEach(n => {
        console.log(`  "${n.name}" - likes:${n.like_count || 0}, comments:${n.comment_count || 0}, published:${n.publish_at || "draft"}`);
      });
    } else {
      console.log("Notes:", JSON.stringify(notes).substring(0, 500));
    }
  } catch(e) {
    console.log("Notes API failed:", e.message);
  }

  // Try draft list
  console.log("\n=== My Drafts ===");
  try {
    const drafts = await page.evaluate(async () => {
      const resp = await fetch("https://note.com/api/v1/text_notes/drafts?page=1&per_page=20", {
        credentials: "include"
      });
      if (!resp.ok) return { error: resp.status };
      return await resp.json();
    });
    if (drafts.data?.drafts) {
      drafts.data.drafts.forEach(d => {
        const title = d.name || d.body?.substring(0, 30) || "untitled";
        console.log(`  id:${d.id} "${title}" updated:${d.updated_at}`);
      });
      console.log(`  Total drafts: ${drafts.data.drafts.length}`);
    } else {
      console.log("Drafts:", JSON.stringify(drafts).substring(0, 500));
    }
  } catch(e) {
    console.log("Drafts API failed:", e.message);
  }

  const newState = await context.storageState();
  fs.writeFileSync(AUTH_FILE, JSON.stringify(newState, null, 2));
  await browser.close();
}

main().catch(e => { console.error("ERROR:", e.message); process.exit(1); });
