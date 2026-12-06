// gen-dynamic-images.js — Generate rich infographic + 5 section images for any article
// Usage: node gen-dynamic-images.js <article-json-path> <output-dir>
// Article JSON needs: title, sections[{heading, items}], imageType, accentColor

const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const sleep = ms => new Promise(r => setTimeout(r, ms));

const articlePath = process.argv[2];
const outputDir = process.argv[3] || "/home/user/AI/images";

if (!articlePath) { console.error("Usage: node gen-dynamic-images.js <article.json> [output-dir]"); process.exit(1); }
const art = JSON.parse(fs.readFileSync(articlePath, "utf8"));
if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });

const COLORS = [
  { accent: '#E53935', bg: '#FFF5F5', border: '#FFCDD2', text: '#B71C1C' },
  { accent: '#00897B', bg: '#F0FFF4', border: '#B2DFDB', text: '#004D40' },
  { accent: '#7B1FA2', bg: '#FFF5FF', border: '#E1BEE7', text: '#4A148C' },
  { accent: '#D81B60', bg: '#FFF5F8', border: '#F8BBD0', text: '#880E4F' },
  { accent: '#EF6C00', bg: '#FFF8F0', border: '#FFE0B2', text: '#E65100' },
];

const ICONS = ['📊', '🎯', '💡', '🔥', '✅', '📈', '🚀', '💰', '⚡', '🏆', '📋', '🔑'];

async function main() {
  const browser = await chromium.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  const prefix = art.filePrefix || 'auto';
  const color = COLORS[Math.floor(Math.random() * COLORS.length)];

  // ===== SECTION IMAGES (5) =====
  console.log("Generating section images...");
  for (let i = 0; i < art.sections.length && i < 5; i++) {
    const sec = art.sections[i];
    const icon = ICONS[i % ICONS.length];
    const itemsHtml = (sec.items || []).map((item, idx) => `
      <div style="display:flex;align-items:flex-start;gap:16px;padding:18px 24px;background:white;border-radius:14px;border:1px solid ${color.border};margin-bottom:12px;">
        <div style="min-width:36px;height:36px;background:${color.accent};color:white;border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:16px;">${idx+1}</div>
        <div style="font-size:20px;color:#333;line-height:1.6;font-weight:500;">${item}</div>
      </div>
    `).join('');

    const html = `<!DOCTYPE html><html><head>
      <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700;900&display=swap" rel="stylesheet">
      <style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:'Noto Sans JP',sans-serif;width:1200px;background:${color.bg}}</style>
    </head><body>
      <div style="padding:48px 60px;">
        <div style="display:flex;align-items:center;gap:16px;margin-bottom:12px;">
          <span style="font-size:14px;font-weight:700;color:${color.accent};letter-spacing:2px;">SECTION ${String(i+1).padStart(2,'0')}</span>
          <div style="flex:1;height:2px;background:${color.border};"></div>
        </div>
        <div style="font-size:32px;font-weight:900;color:#1a1a1a;margin-bottom:32px;line-height:1.4;border-left:6px solid ${color.accent};padding-left:20px;">
          ${icon} ${sec.heading}
        </div>
        <div style="display:flex;flex-direction:column;">
          ${itemsHtml}
        </div>
        <div style="margin-top:24px;padding:16px 24px;background:${color.accent}11;border-radius:12px;border-left:4px solid ${color.accent};">
          <div style="font-size:16px;color:${color.text};font-weight:700;">💡 ${sec.tip || 'ポイントを押さえて行動しよう'}</div>
        </div>
        <div style="margin-top:20px;text-align:right;font-size:13px;color:#999;">nagi_career | キャリアの教科書</div>
      </div>
    </body></html>`;

    await page.setContent(html, { waitUntil: 'networkidle' });
    await sleep(1000);
    const body = page.locator('body');
    const box = await body.boundingBox();
    await page.screenshot({ path: path.join(outputDir, `${prefix}_sec${i+1}.png`), clip: { x: 0, y: 0, width: 1200, height: Math.ceil(box.height) } });
    console.log(`  sec${i+1}: ${sec.heading.substring(0, 30)}...`);
  }

  // ===== RICH INFOGRAPHIC =====
  console.log("Generating rich infographic...");
  const richHtml = generateRichImage(art, color);
  await page.setContent(richHtml, { waitUntil: 'networkidle' });
  await sleep(1500);
  const richBody = page.locator('body');
  const richBox = await richBody.boundingBox();
  await page.screenshot({
    path: path.join(outputDir, `${prefix}_rich.png`),
    clip: { x: 0, y: 0, width: 1200, height: Math.min(Math.ceil(richBox.height), 2000) }
  });
  console.log("  Rich infographic done");

  await browser.close();

  // Output file paths
  const result = {
    richImage: path.join(outputDir, `${prefix}_rich.png`),
    sectionImages: []
  };
  for (let i = 0; i < Math.min(art.sections.length, 5); i++) {
    result.sectionImages.push(path.join(outputDir, `${prefix}_sec${i+1}.png`));
  }
  console.log("\nGenerated files:");
  console.log(JSON.stringify(result, null, 2));
}

function generateRichImage(art, color) {
  const type = art.imageType || 'flowchart';

  if (type === 'timeline') return timelineImage(art, color);
  if (type === 'chart') return chartImage(art, color);
  if (type === 'comparison') return comparisonImage(art, color);
  if (type === 'checklist') return checklistImage(art, color);
  return flowchartImage(art, color);
}

function flowchartImage(art, color) {
  const steps = art.richData?.steps || [
    { q: "今の仕事に満足？", yes: "スキルアップを検討", no: "次のステップへ" },
    { q: "3年後のビジョンがある？", yes: "計画的に行動", no: "転職を検討" },
    { q: "市場価値を把握している？", yes: "条件交渉に進む", no: "まずエージェント相談" }
  ];
  const stepsHtml = steps.map((s, i) => `
    <div style="background:white;border-radius:16px;padding:28px;border:2px solid ${color.border};margin-bottom:16px;">
      <div style="font-size:22px;font-weight:700;color:#1a1a1a;margin-bottom:16px;">Q${i+1}. ${s.q}</div>
      <div style="display:flex;gap:16px;">
        <div style="flex:1;padding:14px;background:#E8F5E9;border-radius:10px;text-align:center;">
          <div style="font-weight:700;color:#2E7D32;font-size:14px;">YES →</div>
          <div style="font-size:16px;margin-top:4px;">${s.yes}</div>
        </div>
        <div style="flex:1;padding:14px;background:#FFEBEE;border-radius:10px;text-align:center;">
          <div style="font-weight:700;color:#C62828;font-size:14px;">NO →</div>
          <div style="font-size:16px;margin-top:4px;">${s.no}</div>
        </div>
      </div>
    </div>
    ${i < steps.length - 1 ? `<div style="text-align:center;font-size:28px;color:${color.accent};margin:8px 0;">▼</div>` : ''}
  `).join('');

  return `<!DOCTYPE html><html><head>
    <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700;900&display=swap" rel="stylesheet">
    <style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:'Noto Sans JP',sans-serif;width:1200px;background:${color.bg}}</style>
  </head><body>
    <div style="padding:48px 80px;">
      <div style="background:${color.accent};color:white;padding:32px 40px;border-radius:20px;margin-bottom:32px;">
        <div style="font-size:14px;letter-spacing:3px;margin-bottom:8px;">SELF CHECK FLOWCHART</div>
        <div style="font-size:28px;font-weight:900;line-height:1.4;">${art.richData?.title || art.title}</div>
      </div>
      ${stepsHtml}
      <div style="background:${color.accent};color:white;padding:20px;border-radius:12px;text-align:center;margin-top:24px;">
        <div style="font-size:18px;font-weight:700;">💡 迷ったらプロに相談 → 無料のエージェントを活用しよう</div>
      </div>
      <div style="margin-top:16px;text-align:right;font-size:13px;color:#999;">nagi_career | キャリアの教科書</div>
    </div>
  </body></html>`;
}

function chartImage(art, color) {
  const data = art.richData?.bars || [
    { label: "20代", pct: 80 },
    { label: "30代前半", pct: 65 },
    { label: "30代後半", pct: 50 },
    { label: "40代", pct: 30 }
  ];
  const barsHtml = data.map(d => `
    <div style="display:flex;align-items:center;gap:20px;margin-bottom:20px;">
      <div style="min-width:120px;font-size:18px;font-weight:700;color:#333;text-align:right;">${d.label}</div>
      <div style="flex:1;position:relative;height:48px;background:#eee;border-radius:24px;overflow:visible;">
        <div style="width:${d.pct}%;height:100%;background:linear-gradient(90deg,${color.accent},${color.accent}cc);border-radius:24px;position:relative;">
          <span style="position:absolute;right:${d.pct > 30 ? '16px' : '-70px'};top:50%;transform:translateY(-50%);font-size:22px;font-weight:900;color:${d.pct > 30 ? 'white' : color.accent};">${d.pct}%</span>
        </div>
      </div>
    </div>
  `).join('');

  return `<!DOCTYPE html><html><head>
    <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700;900&display=swap" rel="stylesheet">
    <style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:'Noto Sans JP',sans-serif;width:1200px;background:${color.bg}}</style>
  </head><body>
    <div style="padding:48px 80px;">
      <div style="background:${color.accent};color:white;padding:32px 40px;border-radius:20px;margin-bottom:40px;">
        <div style="font-size:14px;letter-spacing:3px;margin-bottom:8px;">DATA INSIGHT</div>
        <div style="font-size:28px;font-weight:900;">${art.richData?.title || art.title}</div>
      </div>
      ${barsHtml}
      <div style="background:white;border:2px solid ${color.border};border-radius:16px;padding:24px;margin-top:24px;">
        <div style="font-size:18px;font-weight:700;color:${color.text};">💡 ${art.richData?.insight || 'データから読み取れるポイント'}</div>
      </div>
      <div style="margin-top:16px;text-align:right;font-size:13px;color:#999;">nagi_career | キャリアの教科書</div>
    </div>
  </body></html>`;
}

function timelineImage(art, color) {
  const steps = art.richData?.timeline || [
    { period: "1ヶ月目", event: "準備開始", detail: "情報収集と自己分析" },
    { period: "2ヶ月目", event: "応募開始", detail: "書類作成と応募" },
    { period: "3ヶ月目", event: "面接", detail: "面接と条件交渉" },
    { period: "4ヶ月目", event: "内定・入社", detail: "引き継ぎと入社準備" }
  ];
  const stepsHtml = steps.map((s, i) => `
    <div style="display:flex;gap:24px;margin-bottom:8px;">
      <div style="display:flex;flex-direction:column;align-items:center;min-width:48px;">
        <div style="width:48px;height:48px;background:${i === steps.length-1 ? color.accent : 'white'};border:3px solid ${color.accent};border-radius:50%;display:flex;align-items:center;justify-content:center;font-weight:900;color:${i === steps.length-1 ? 'white' : color.accent};font-size:18px;">${i+1}</div>
        ${i < steps.length-1 ? `<div style="width:3px;height:48px;background:${color.border};"></div>` : ''}
      </div>
      <div style="flex:1;background:white;border-radius:14px;padding:20px 28px;border:1px solid ${color.border};margin-bottom:12px;">
        <div style="font-size:14px;font-weight:700;color:${color.accent};margin-bottom:4px;">${s.period}</div>
        <div style="font-size:22px;font-weight:900;color:#1a1a1a;margin-bottom:6px;">${s.event}</div>
        <div style="font-size:16px;color:#666;">${s.detail}</div>
      </div>
    </div>
  `).join('');

  return `<!DOCTYPE html><html><head>
    <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700;900&display=swap" rel="stylesheet">
    <style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:'Noto Sans JP',sans-serif;width:1200px;background:${color.bg}}</style>
  </head><body>
    <div style="padding:48px 80px;">
      <div style="background:${color.accent};color:white;padding:32px 40px;border-radius:20px;margin-bottom:40px;">
        <div style="font-size:14px;letter-spacing:3px;margin-bottom:8px;">TIMELINE</div>
        <div style="font-size:28px;font-weight:900;">${art.richData?.title || art.title}</div>
      </div>
      ${stepsHtml}
      <div style="margin-top:16px;text-align:right;font-size:13px;color:#999;">nagi_career | キャリアの教科書</div>
    </div>
  </body></html>`;
}

function comparisonImage(art, color) {
  const cols = art.richData?.columns || [
    { name: "ASSIGN", items: ["20-30代", "ハイエンド", "◎"] },
    { name: "UZUZ", items: ["第二新卒", "手厚い支援", "◎"] },
    { name: "AGENT Navi", items: ["全年代", "求人数多", "◎"] }
  ];
  const rows = art.richData?.rowLabels || ["対象", "特徴", "おすすめ度"];
  const headerHtml = cols.map(c => `<th style="padding:16px 20px;background:${color.accent};color:white;font-size:18px;font-weight:700;border-radius:8px 8px 0 0;">${c.name}</th>`).join('');
  const bodyHtml = rows.map((r, ri) => `
    <tr>
      <td style="padding:14px 20px;font-weight:700;color:#333;background:${color.bg};font-size:16px;">${r}</td>
      ${cols.map(c => `<td style="padding:14px 20px;text-align:center;font-size:16px;background:white;">${c.items[ri] || '-'}</td>`).join('')}
    </tr>
  `).join('');

  return `<!DOCTYPE html><html><head>
    <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700;900&display=swap" rel="stylesheet">
    <style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:'Noto Sans JP',sans-serif;width:1200px;background:${color.bg}}table{width:100%;border-collapse:separate;border-spacing:4px}</style>
  </head><body>
    <div style="padding:48px 80px;">
      <div style="background:${color.accent};color:white;padding:32px 40px;border-radius:20px;margin-bottom:40px;">
        <div style="font-size:14px;letter-spacing:3px;margin-bottom:8px;">COMPARISON</div>
        <div style="font-size:28px;font-weight:900;">${art.richData?.title || art.title}</div>
      </div>
      <table>
        <thead><tr><th style="padding:16px 20px;background:${color.bg};"></th>${headerHtml}</tr></thead>
        <tbody>${bodyHtml}</tbody>
      </table>
      <div style="margin-top:16px;text-align:right;font-size:13px;color:#999;">nagi_career | キャリアの教科書</div>
    </div>
  </body></html>`;
}

function checklistImage(art, color) {
  const items = art.richData?.checkItems || [
    "自己分析を完了した",
    "履歴書・職務経歴書を準備した",
    "転職エージェントに登録した",
    "面接対策をした",
    "条件交渉の準備をした"
  ];
  const itemsHtml = items.map((item, i) => `
    <div style="display:flex;align-items:center;gap:16px;padding:20px 28px;background:white;border-radius:14px;border:1px solid ${color.border};margin-bottom:12px;">
      <div style="width:40px;height:40px;border:3px solid ${color.accent};border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:20px;">☐</div>
      <div style="font-size:20px;color:#333;font-weight:500;">${item}</div>
    </div>
  `).join('');

  return `<!DOCTYPE html><html><head>
    <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700;900&display=swap" rel="stylesheet">
    <style>*{margin:0;padding:0;box-sizing:border-box}body{font-family:'Noto Sans JP',sans-serif;width:1200px;background:${color.bg}}</style>
  </head><body>
    <div style="padding:48px 80px;">
      <div style="background:${color.accent};color:white;padding:32px 40px;border-radius:20px;margin-bottom:32px;">
        <div style="font-size:14px;letter-spacing:3px;margin-bottom:8px;">CHECKLIST</div>
        <div style="font-size:28px;font-weight:900;">${art.richData?.title || art.title}</div>
      </div>
      ${itemsHtml}
      <div style="background:${color.accent}11;border-left:4px solid ${color.accent};padding:16px 24px;border-radius:0 12px 12px 0;margin-top:20px;">
        <div style="font-size:16px;color:${color.text};font-weight:700;">✅ すべてチェックできたら準備完了！</div>
      </div>
      <div style="margin-top:16px;text-align:right;font-size:13px;color:#999;">nagi_career | キャリアの教科書</div>
    </div>
  </body></html>`;
}

main().catch(e => { console.error(e); process.exit(1); });
