// gen-dynamic-images.js — Generate cover, section, CTA, and rich images for a note article
// Usage: node gen-dynamic-images.js <article.json> <output-dir>

const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const sleep = ms => new Promise(r => setTimeout(r, ms));

const articlePath = process.argv[2];
const outputDir = process.argv[3] || "/home/user/AI/images";

if (!articlePath || !fs.existsSync(articlePath)) {
  console.error("Usage: node gen-dynamic-images.js <article.json> <output-dir>");
  process.exit(1);
}

const art = JSON.parse(fs.readFileSync(articlePath, "utf8"));
fs.mkdirSync(outputDir, { recursive: true });

// Extract section titles from body text (■ lines) to ensure image-content match
if (art.body) {
  const bodyLines = art.body.split('\n');
  const extractedSections = bodyLines
    .filter(line => line.startsWith('■'))
    .map(line => line.replace(/^■\s*/, ''));
  if (extractedSections.length > 0) {
    console.log(`  Extracted ${extractedSections.length} sections from body text:`);
    extractedSections.forEach((s, i) => console.log(`    [${i+1}] ${s}`));
    // Limit to max 6 images - pick evenly spaced sections if more
    const MAX_IMG = 6;
    if (extractedSections.length > MAX_IMG) {
      const step = extractedSections.length / MAX_IMG;
      const picked = [];
      for (let j = 0; j < MAX_IMG; j++) picked.push(extractedSections[Math.floor(j * step)]);
      console.log(`  Limited to ${MAX_IMG} images (${extractedSections.length} sections)`);
      art.sections = picked;
    } else {
      art.sections = extractedSections;
    }
  }
}

const COLORS = [
  { bg1: "#1a1a2e", bg2: "#0a0a0a", accent: "#e94560" },
  { bg1: "#0f0c29", bg2: "#302b63", accent: "#6366f1" },
  { bg1: "#0d1b2a", bg2: "#1b263b", accent: "#00b4d8" },
  { bg1: "#1a1a2e", bg2: "#16213e", accent: "#f59e0b" },
  { bg1: "#0a0a0a", bg2: "#1a1a2e", accent: "#10b981" },
];

async function genCanvas(page, width, height, drawFn) {
  return page.evaluate(({ w, h, fn }) => {
    const canvas = document.createElement("canvas");
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext("2d");
    new Function("ctx", "canvas", fn)(ctx, canvas);
    return canvas.toDataURL("image/png");
  }, { w: width, h: height, fn: drawFn });
}

function saveImage(dataUrl, filePath) {
  const base64 = dataUrl.replace(/^data:image\/png;base64,/, "");
  fs.writeFileSync(filePath, Buffer.from(base64, "base64"));
  console.log(`  Generated: ${filePath}`);
}

async function main() {
  const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
  const page = await (await browser.newContext()).newPage();
  await page.goto("about:blank");

  const colorIdx = (art.id || 0) % COLORS.length;
  const { bg1, bg2, accent } = COLORS[colorIdx];
  const title = art.title || "記事タイトル";
  const sections = art.sections || [];

  // 1. Cover image (1280x670)
  const coverPath = path.join(outputDir, `cover_article${art.id || 'x'}.png`);
  const titleLines = [];
  let remaining = title;
  while (remaining.length > 0) {
    if (remaining.length <= 14) { titleLines.push(remaining); break; }
    let cut = 14;
    titleLines.push(remaining.substring(0, cut));
    remaining = remaining.substring(cut);
  }

  const coverFn = `
    const grad = ctx.createLinearGradient(0, 0, 1280, 670);
    grad.addColorStop(0, "${bg1}"); grad.addColorStop(1, "${bg2}");
    ctx.fillStyle = grad; ctx.fillRect(0, 0, 1280, 670);
    ctx.strokeStyle = "${accent}20"; ctx.lineWidth = 1;
    for (let i = 0; i < 1280; i += 40) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 670); ctx.stroke(); }
    for (let j = 0; j < 670; j += 40) { ctx.beginPath(); ctx.moveTo(0, j); ctx.lineTo(1280, j); ctx.stroke(); }
    ctx.fillStyle = "${accent}"; ctx.fillRect(60, 50, 6, 80);
    ctx.font = "bold 22px 'Noto Sans JP', sans-serif"; ctx.fillStyle = "${accent}";
    ctx.fillText("nagi_career", 80, 85);
    const lines = ${JSON.stringify(titleLines)};
    let y = 220;
    for (const line of lines) {
      ctx.font = "bold 52px 'Noto Sans JP', sans-serif";
      ctx.fillStyle = lines.indexOf(line) === 0 ? "#ffffff" : "${accent}";
      ctx.fillText(line, 60, y); y += 80;
    }
    ctx.font = "18px 'Noto Sans JP', sans-serif"; ctx.fillStyle = "#ffffff99";
    ctx.fillText("20・30代のキャリア戦略 | nagi_career", 60, 620);
  `;
  const coverData = await genCanvas(page, 1280, 670, coverFn);
  saveImage(coverData, coverPath);

  // 2. Section images (640x360 each)
  const sectionPaths = [];
  for (let i = 0; i < sections.length; i++) {
    const secPath = path.join(outputDir, `sec${art.id || 'x'}_${i + 1}.png`);
    const secFn = `
      ctx.fillStyle = "${bg1}"; ctx.fillRect(0, 0, 640, 360);
      ctx.fillStyle = "${accent}"; ctx.fillRect(0, 0, 640, 4);
      ctx.fillStyle = "${accent}30"; ctx.beginPath(); ctx.arc(500, 50, 100, 0, Math.PI*2); ctx.fill();
      ctx.font = "bold 100px sans-serif"; ctx.fillStyle = "${accent}30";
      ctx.fillText("${i + 1}", 500, 300);
      ctx.font = "bold 28px 'Noto Sans JP', sans-serif"; ctx.fillStyle = "#ffffff";
      const text = ${JSON.stringify(sections[i])};
      if (text.length > 16) {
        ctx.fillText(text.substring(0, 16), 30, 180);
        ctx.fillText(text.substring(16), 30, 220);
      } else {
        ctx.fillText(text, 30, 200);
      }
    `;
    const secData = await genCanvas(page, 640, 360, secFn);
    saveImage(secData, secPath);
    sectionPaths.push(secPath);
  }

  // 3. CTA image (640x200)
  const ctaPath = path.join(outputDir, `cta${art.id || 'x'}.png`);
  const ctaFn = `
    const grad = ctx.createLinearGradient(0, 0, 640, 200);
    grad.addColorStop(0, "${accent}"); grad.addColorStop(1, "${bg1}");
    ctx.fillStyle = grad; ctx.fillRect(0, 0, 640, 200);
    ctx.font = "bold 24px 'Noto Sans JP', sans-serif"; ctx.fillStyle = "#ffffff";
    ctx.fillText("無料で今すぐ相談", 30, 80);
    ctx.font = "18px 'Noto Sans JP', sans-serif"; ctx.fillStyle = "#ffffffcc";
    ctx.fillText("完全無料 ／ 相談だけでもOK ／ スマホで3分", 30, 130);
    ctx.fillStyle = "#ffffff"; ctx.fillRect(30, 160, 200, 3);
  `;
  const ctaData = await genCanvas(page, 640, 200, ctaFn);
  saveImage(ctaData, ctaPath);

  // 4. Rich infographic (800x500)
  const richPath = path.join(outputDir, `rich${art.id || 'x'}.png`);
  const richFn = `
    ctx.fillStyle = "${bg1}"; ctx.fillRect(0, 0, 800, 500);
    ctx.strokeStyle = "${accent}40"; ctx.lineWidth = 1;
    for (let i = 0; i < 800; i += 30) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 500); ctx.stroke(); }
    ctx.fillStyle = "${accent}"; ctx.fillRect(20, 20, 4, 40);
    ctx.font = "bold 20px 'Noto Sans JP', sans-serif"; ctx.fillStyle = "#ffffff";
    ctx.fillText(${JSON.stringify(title.substring(0, 30))}, 35, 50);
    const items = ${JSON.stringify(sections.slice(0, 5))};
    items.forEach((item, i) => {
      const y = 100 + i * 75;
      ctx.fillStyle = "${accent}30"; ctx.fillRect(30, y, 740, 55);
      ctx.fillStyle = "${accent}"; ctx.fillRect(30, y, 4, 55);
      ctx.font = "bold 16px 'Noto Sans JP', sans-serif"; ctx.fillStyle = "${accent}";
      ctx.fillText((i+1).toString(), 50, y + 35);
      ctx.font = "16px 'Noto Sans JP', sans-serif"; ctx.fillStyle = "#ffffffcc";
      ctx.fillText(item, 80, y + 35);
    });
  `;
  const richData = await genCanvas(page, 800, 500, richFn);
  saveImage(richData, richPath);

  // Update article JSON with paths
  art.richImage = richPath;
  art.sectionImages = sectionPaths;
  art.ctaImage = ctaPath;
  art.coverImage = coverPath;
  fs.writeFileSync(articlePath, JSON.stringify(art, null, 2));
  console.log(`\nUpdated ${articlePath} with image paths`);

  await browser.close();
  console.log("Done!");
}

main().catch(e => { console.error(e); process.exit(1); });
