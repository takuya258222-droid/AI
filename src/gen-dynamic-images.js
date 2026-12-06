// gen-dynamic-images.js — Generate premium cover + section images for a note article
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

// Extract section titles from body text
if (art.body) {
  const extracted = art.body.split('\n')
    .filter(line => line.startsWith('■'))
    .map(line => line.replace(/^■\s*/, ''));
  if (extracted.length > 0) {
    console.log(`  Extracted ${extracted.length} sections from body text`);
    const MAX_IMG = 6;
    if (extracted.length > MAX_IMG) {
      const step = extracted.length / MAX_IMG;
      art.sections = Array.from({ length: MAX_IMG }, (_, j) => extracted[Math.floor(j * step)]);
      console.log(`  Limited to ${MAX_IMG} images`);
    } else {
      art.sections = extracted;
    }
  }
}

const THEMES = [
  { bg: "linear-gradient(135deg, #0c0c1d 0%, #1a1a3e 50%, #0d0d2b 100%)", accent: "#c9a84c", accent2: "#e8d48b", line: "#c9a84c22" },
  { bg: "linear-gradient(135deg, #0a0f1a 0%, #162032 50%, #0d1520 100%)", accent: "#5b9bd5", accent2: "#8bbfef", line: "#5b9bd522" },
  { bg: "linear-gradient(135deg, #0f0a1a 0%, #1e1433 50%, #120d20 100%)", accent: "#a78bfa", accent2: "#c4b5fd", line: "#a78bfa22" },
  { bg: "linear-gradient(135deg, #0a1a14 0%, #0f2e22 50%, #0d2018 100%)", accent: "#34d399", accent2: "#6ee7b7", line: "#34d39922" },
  { bg: "linear-gradient(135deg, #1a0f0a 0%, #2e1a0f 50%, #201510 100%)", accent: "#f59e0b", accent2: "#fbbf24", line: "#f59e0b22" },
];

const title = art.title || "記事タイトル";
const sections = art.sections || [];
const themeIdx = (art.id || 0) % THEMES.length;
const T = THEMES[themeIdx];

async function main() {
  const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
  const coverPage = await browser.newPage({ viewport: { width: 1280, height: 670 } });
  const secPage = await browser.newPage({ viewport: { width: 1280, height: 900 } });

  // === COVER IMAGE (1280x670) ===
  const coverPath = path.join(outputDir, `cover_article${art.id || 'x'}.png`);
  await coverPage.setContent(`<!DOCTYPE html><html><head><style>
@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;700;900&display=swap');
*{margin:0;padding:0;box-sizing:border-box}
body{width:1280px;height:670px;background:${T.bg};font-family:'Noto Sans JP',sans-serif;overflow:hidden;position:relative}
.grid{position:absolute;inset:0;background-image:linear-gradient(${T.line} 1px,transparent 1px),linear-gradient(90deg,${T.line} 1px,transparent 1px);background-size:60px 60px}
.glow{position:absolute;width:600px;height:600px;border-radius:50%;background:radial-gradient(circle,${T.accent}08,transparent 70%);top:-100px;right:-100px}
.glow2{position:absolute;width:400px;height:400px;border-radius:50%;background:radial-gradient(circle,${T.accent}06,transparent 70%);bottom:-50px;left:-50px}
.border-top{position:absolute;top:0;left:0;right:0;height:3px;background:linear-gradient(90deg,transparent,${T.accent},transparent)}
.border-bot{position:absolute;bottom:0;left:0;right:0;height:1px;background:linear-gradient(90deg,transparent,${T.accent}40,transparent)}
.content{position:relative;z-index:1;padding:60px 80px;height:100%;display:flex;flex-direction:column;justify-content:center}
.brand{display:flex;align-items:center;gap:12px;margin-bottom:40px}
.brand-line{width:40px;height:2px;background:${T.accent}}
.brand-text{font-size:13px;font-weight:700;color:${T.accent};letter-spacing:6px;text-transform:uppercase}
h1{font-size:46px;font-weight:900;color:#fff;line-height:1.4;max-width:900px;letter-spacing:1px}
h1 em{font-style:normal;color:${T.accent2}}
.sub{margin-top:30px;font-size:15px;color:#ffffff60;letter-spacing:2px}
.corner{position:absolute;width:30px;height:30px}
.corner-tl{top:20px;left:20px;border-top:2px solid ${T.accent}40;border-left:2px solid ${T.accent}40}
.corner-br{bottom:20px;right:20px;border-bottom:2px solid ${T.accent}40;border-right:2px solid ${T.accent}40}
.dots{position:absolute;bottom:40px;right:80px;display:flex;gap:8px}
.dot{width:8px;height:8px;border-radius:50%;background:${T.accent}30}
.dot.active{background:${T.accent}}
</style></head><body>
<div class="grid"></div><div class="glow"></div><div class="glow2"></div>
<div class="border-top"></div><div class="border-bot"></div>
<div class="corner corner-tl"></div><div class="corner corner-br"></div>
<div class="content">
  <div class="brand"><div class="brand-line"></div><div class="brand-text">nagi career</div></div>
  <h1>${title.replace(/【/g,'<em>').replace(/】/g,'</em>')}</h1>
  <div class="sub">転職・キャリア戦略メディア</div>
</div>
<div class="dots">${sections.slice(0,6).map((_,i)=>`<div class="dot${i===0?' active':''}"></div>`).join('')}</div>
</body></html>`);
  await sleep(500);
  await coverPage.screenshot({ path: coverPath });
  console.log(`  Cover: ${coverPath}`);

  // === SECTION IMAGES (1280x900 each) ===
  const sectionPaths = [];
  for (let i = 0; i < sections.length; i++) {
    const secPath = path.join(outputDir, `sec${art.id || 'x'}_${i + 1}.png`);
    await secPage.setContent(`<!DOCTYPE html><html><head><style>
@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;700;900&display=swap');
*{margin:0;padding:0;box-sizing:border-box}
body{width:1280px;height:900px;background:${T.bg};font-family:'Noto Sans JP',sans-serif;overflow:hidden;position:relative}
.accent-bar{position:absolute;left:0;top:0;width:5px;height:100%;background:linear-gradient(180deg,${T.accent},transparent)}
.grid{position:absolute;inset:0;background-image:linear-gradient(${T.line} 1px,transparent 1px),linear-gradient(90deg,${T.line} 1px,transparent 1px);background-size:80px 80px}
.num-bg{position:absolute;right:60px;bottom:30px;font-size:360px;font-weight:900;color:${T.accent}08;line-height:1;font-family:sans-serif}
.border-top{position:absolute;top:0;left:0;right:0;height:3px;background:linear-gradient(90deg,${T.accent},transparent 60%)}
.content{position:relative;z-index:1;padding:120px 120px;height:100%;display:flex;flex-direction:column;justify-content:center}
.section-label{display:flex;align-items:center;gap:16px;margin-bottom:40px}
.section-num{font-size:16px;font-weight:700;color:${T.accent};letter-spacing:5px;border:1px solid ${T.accent}40;padding:8px 20px;border-radius:4px}
.section-line{flex:1;height:1px;background:linear-gradient(90deg,${T.accent}40,transparent)}
h1{font-size:60px;font-weight:900;color:#fff;line-height:1.35;max-width:900px}
.brand{position:absolute;bottom:40px;left:120px;font-size:13px;color:${T.accent}50;letter-spacing:5px;font-weight:700}
.dots{position:absolute;bottom:40px;right:80px;display:flex;gap:10px}
.dot{width:10px;height:10px;border-radius:50%;background:${T.accent}20;border:1px solid ${T.accent}30}
.dot.active{background:${T.accent};border-color:${T.accent}}
.corner{position:absolute;width:30px;height:30px}
.corner-tr{top:20px;right:20px;border-top:2px solid ${T.accent}30;border-right:2px solid ${T.accent}30}
.corner-bl{bottom:20px;left:20px;border-bottom:2px solid ${T.accent}30;border-left:2px solid ${T.accent}30}
</style></head><body>
<div class="accent-bar"></div><div class="grid"></div>
<div class="border-top"></div>
<div class="num-bg">0${i+1}</div>
<div class="corner corner-tr"></div><div class="corner corner-bl"></div>
<div class="content">
  <div class="section-label"><span class="section-num">SECTION 0${i+1}</span><div class="section-line"></div></div>
  <h1>${sections[i]}</h1>
</div>
<div class="brand">NAGI CAREER</div>
<div class="dots">${sections.map((_,j)=>`<div class="dot${j===i?' active':''}"></div>`).join('')}</div>
</body></html>`);
    await sleep(300);
    await secPage.screenshot({ path: secPath });
    console.log(`  Section ${i+1}: ${secPath}`);
    sectionPaths.push(secPath);
  }

  // Update article JSON
  art.sectionImages = sectionPaths;
  art.coverImage = coverPath;
  fs.writeFileSync(articlePath, JSON.stringify(art, null, 2));
  console.log(`\nUpdated ${articlePath} with image paths`);

  await browser.close();
  console.log("Done!");
}

main().catch(e => { console.error(e); process.exit(1); });
