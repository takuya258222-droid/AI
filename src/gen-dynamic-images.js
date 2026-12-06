// gen-dynamic-images.js — Generate rich infographic images for note articles
// Reference style: consulting presentation, white bg, gold accents, dense diagrams
// Usage: node gen-dynamic-images.js <article.json> <output-dir>

const { chromium } = require("playwright");
const fs = require("fs");
const path = require("path");
const sleep = ms => new Promise(r => setTimeout(r, ms));

const articlePath = process.argv[2];
const outputDir = process.argv[3] || "/home/user/AI/images";
if (!articlePath || !fs.existsSync(articlePath)) { console.error("Usage: node gen-dynamic-images.js <article.json> <output-dir>"); process.exit(1); }

let art = JSON.parse(fs.readFileSync(articlePath, "utf8"));
fs.mkdirSync(outputDir, { recursive: true });

if (art.body) {
  const extracted = art.body.split('\n').filter(l => l.startsWith('■')).map(l => l.replace(/^■\s*/, ''));
  if (extracted.length > 0) {
    const MAX = 6;
    art.sections = extracted.length > MAX
      ? Array.from({ length: MAX }, (_, j) => extracted[Math.floor(j * extracted.length / MAX)])
      : extracted;
    console.log(`  Extracted ${art.sections.length} sections`);
  }
}

function getContent(body, secTitle) {
  if (!body) return { q: [], p: [], lines: [], sentences: [] };
  const all = body.split('\n');
  let inside = false, content = [];
  for (const l of all) {
    if (l.startsWith('■') && l.includes(secTitle.substring(0, 8))) { inside = true; continue; }
    if (inside && l.startsWith('■')) break;
    if (inside && l.trim()) content.push(l.trim());
  }
  const q = [], p = [];
  const sentences = [];
  for (const c of content) {
    const ms = [...c.matchAll(/「([^」]{3,50})」/g)];
    ms.forEach(m => { if (!q.includes(m[1])) q.push(m[1]); });
    if (/^\d+つ目|^・/.test(c)) {
      let txt = c.replace(/^\d+つ目[はの「]*/, '').replace(/^・/, '').replace(/」.*$/, '').replace(/。$/, '');
      if (txt.length > 30) txt = txt.substring(0, txt.lastIndexOf('、') > 10 ? txt.lastIndexOf('、') : 30);
      p.push(txt);
    }
    const ss = c.split(/。/).filter(s => s.length > 10 && s.length < 60);
    ss.forEach(s => { if (sentences.length < 20) sentences.push(s.replace(/^[、。\s]+/, '')); });
  }
  return { q: q.slice(0, 10), p: p.slice(0, 10), lines: content.slice(0, 15), sentences: sentences.slice(0, 20) };
}

// ===== Color constants =====
const G  = '#b8942e';
const G2 = '#d4af37';
const GL = '#f5e6b8';
const GB = '#faf6eb';
const BG = '#fafafa';

// ===== Shared base CSS =====
const BASE = `@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700;900&display=swap');
*{margin:0;padding:0;box-sizing:border-box}
body{width:1280px;height:900px;background:${BG};font-family:'Noto Sans JP',sans-serif;overflow:hidden}
.page{width:100%;height:100%;padding:20px 28px 16px;display:flex;flex-direction:column}
.hdr{font-size:26px;font-weight:900;color:#1a1a1a;margin-bottom:8px;padding-left:14px;border-left:6px solid ${G};line-height:1.3}
.brand{position:absolute;bottom:8px;right:24px;font-size:10px;color:${G}70;letter-spacing:3px;font-weight:700}
`;

function esc(s) { return String(s).replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function trim(s, n) { return s.length > n ? s.substring(0, n) + '…' : s; }

// ======================================================================
// TEMPLATE 1: Compare — left/right with 4+ comparison rows each side
// ======================================================================
function T_compare(title, d) {
  const leftItems = [], rightItems = [];
  for (let i = 0; i < d.q.length && leftItems.length < 4; i += 2) {
    leftItems.push(d.q[i]);
    if (d.q[i+1]) rightItems.push(d.q[i+1]);
  }
  while (leftItems.length < 4) leftItems.push(['現状の課題がある','既存の方法では限界','変化への対応が遅い','情報が整理されていない'][leftItems.length]);
  while (rightItems.length < 4) rightItems.push(['改善後の新しい姿','最新の手法を活用','迅速な対応が可能','体系的に整理された情報'][rightItems.length]);
  const details = d.sentences.slice(0, 6);
  while (details.length < 6) details.push('具体的なデータと事例に基づく分析結果');
  return `<style>${BASE}
.sub{font-size:14px;color:#888;text-align:center;margin-bottom:6px;letter-spacing:2px}
.main{flex:1;display:flex;gap:12px}
.col{flex:1;display:flex;flex-direction:column;gap:8px}
.tag{padding:10px 0;border-radius:10px;text-align:center;font-size:18px;font-weight:900;letter-spacing:4px;color:#fff}
.tag-b{background:linear-gradient(90deg,#888,#aaa)}
.tag-a{background:linear-gradient(90deg,${G},${G2})}
.item{flex:1;padding:14px 16px;border-radius:14px;display:flex;gap:12px;align-items:flex-start}
.item-b{background:#f0f0f0;border-left:5px solid #bbb}
.item-a{background:linear-gradient(135deg,${GB},#fff8e8);border-left:5px solid ${G}}
.item .num{width:36px;height:36px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:900;color:#fff;flex-shrink:0}
.num-b{background:#999}
.num-a{background:${G}}
.item .tx{flex:1}
.item .t{font-size:20px;font-weight:900;color:#1a1a1a;line-height:1.3;margin-bottom:4px}
.item .dd{font-size:14px;color:#777;line-height:1.4}
.item-a .dd{color:#8a7020}
.arrow-mid{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);z-index:5;width:56px;height:56px;background:linear-gradient(135deg,${G},${G2});border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;font-size:28px;font-weight:900;box-shadow:0 4px 16px ${G}50}
.wrap{flex:1;position:relative;display:flex;gap:12px}
.bottom{padding:12px 20px;background:linear-gradient(90deg,${G}15,${G}08);border-radius:10px;text-align:center;font-size:16px;font-weight:700;color:#8a7020;border:1px solid ${G}30;margin-top:6px}
</style>
<div class="page">
  <div class="hdr">${esc(title)}</div>
  <div class="sub">BEFORE ─── 比較分析 ─── AFTER</div>
  <div class="wrap">
    <div class="col">
      <div class="tag tag-b">BEFORE</div>
      ${leftItems.map((it, i) => `<div class="item item-b"><div class="num num-b">${i+1}</div><div class="tx"><div class="t">${esc(trim(it, 22))}</div><div class="dd">${esc(trim(details[i] || '', 35))}</div></div></div>`).join('')}
    </div>
    <div class="arrow-mid">▶</div>
    <div class="col">
      <div class="tag tag-a">AFTER</div>
      ${rightItems.map((it, i) => `<div class="item item-a"><div class="num num-a">${i+1}</div><div class="tx"><div class="t">${esc(trim(it, 22))}</div><div class="dd">${esc(trim(details[i+leftItems.length] || details[i] || '', 35))}</div></div></div>`).join('')}
    </div>
  </div>
  <div class="bottom">ポイント：${esc(trim(d.q[d.q.length-1] || d.sentences[0] || '具体的な比較データに基づいて判断する', 45))}</div>
</div><div class="brand">NAGI CAREER</div>`;
}

// ======================================================================
// TEMPLATE 2: Flow — 5 compact horizontal steps + detail stats panel
// ======================================================================
function T_flow(title, d) {
  const items = [...d.q, ...d.p].slice(0, 5);
  while (items.length < 5) items.push(['情報を収集する','現状を分析する','戦略を立てる','実行に移す','結果を検証する'][items.length]);
  const icons = ['📋','🔍','💡','🚀','🎯'];
  const details = d.sentences.slice(0, 5);
  while (details.length < 5) details.push('具体的なアクションを実行する');
  const stats = d.q.slice(0, 3);
  while (stats.length < 3) stats.push(['データに基づく判断','複数ソースの活用','専門家への相談'][stats.length]);
  return `<style>${BASE}
.main{flex:1;display:flex;flex-direction:column;gap:10px}
.flow{display:flex;gap:0;width:100%}
.step{flex:1;background:#fff;border-radius:14px;padding:14px 10px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:6px;border:2px solid ${G}15;position:relative}
.step:last-child{border-color:${G}40;background:linear-gradient(170deg,#fff,${GB})}
.sn{width:36px;height:36px;background:linear-gradient(135deg,${G},${G2});color:#fff;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:17px;font-weight:900}
.si{font-size:36px}
.st{font-size:17px;font-weight:900;color:#1a1a1a;line-height:1.3}
.sd{font-size:12px;color:#888;line-height:1.4;padding:4px 6px;background:#f8f8f8;border-radius:6px}
.arr{display:flex;align-items:center;justify-content:center;font-size:24px;color:${G};font-weight:900;width:28px;flex-shrink:0}
.detail{display:flex;gap:10px;flex:1}
.detail-card{flex:1;background:#fff;border-radius:14px;padding:16px;border:2px solid ${G}20;display:flex;flex-direction:column;gap:8px}
.detail-card .label{font-size:12px;color:${G};font-weight:700;letter-spacing:2px;text-transform:uppercase}
.detail-card .val{font-size:22px;font-weight:900;color:#1a1a1a;line-height:1.3}
.detail-card .desc{font-size:13px;color:#777;line-height:1.5;flex:1}
.detail-card .bar{height:6px;border-radius:3px;background:#f0f0f0;overflow:hidden;margin-top:auto}
.detail-card .bar-fill{height:100%;border-radius:3px;background:linear-gradient(90deg,${G},${G2})}
.bottom{padding:14px 24px;background:linear-gradient(90deg,${G},${G2});border-radius:12px;color:#fff;text-align:center;font-size:17px;font-weight:700;box-shadow:0 4px 16px ${G}30}
</style>
<div class="page">
  <div class="hdr">${esc(title)}</div>
  <div class="main">
    <div class="flow">
      ${items.map((it, i) => {
        let r = `<div class="step"><div class="sn">${i+1}</div><div class="si">${icons[i]}</div><div class="st">${esc(trim(it, 16))}</div><div class="sd">${esc(trim(details[i] || '', 20))}</div></div>`;
        if (i < items.length - 1) r += '<div class="arr">▶</div>';
        return r;
      }).join('')}
    </div>
    <div class="detail">
      ${stats.map((s, i) => `<div class="detail-card">
        <div class="label">KEY POINT ${i+1}</div>
        <div class="val">${esc(trim(s, 20))}</div>
        <div class="desc">${esc(trim(d.sentences[i+5] || d.lines[i+3] || '重要なポイントを押さえて実行する', 45))}</div>
        <div class="bar"><div class="bar-fill" style="width:${70 + i * 10}%"></div></div>
      </div>`).join('')}
    </div>
    <div class="bottom">まとめ：${esc(trim(d.q[d.q.length - 1] || d.sentences[d.sentences.length - 1] || '段階的に実行して成果を最大化する', 40))}</div>
  </div>
</div><div class="brand">NAGI CAREER</div>`;
}

// ======================================================================
// TEMPLATE 3: Curve — SVG growth curve + 4 milestones + side data table
// ======================================================================
function T_curve(title, d) {
  const labels = [...d.q, ...d.p].slice(0, 4);
  while (labels.length < 4) labels.push(['初期段階','成長期','加速期','成熟期'][labels.length]);
  const descs = d.sentences.slice(0, 4);
  while (descs.length < 4) descs.push('具体的な施策を実行する');
  const tableRows = d.q.slice(0, 4);
  while (tableRows.length < 4) tableRows.push(['市場規模の拡大','成長率の向上','利益率の改善','人材需要の増加'][tableRows.length]);
  return `<style>${BASE}
.main{flex:1;display:flex;gap:12px}
.chart-area{flex:2;position:relative;background:#fff;border-radius:16px;border:2px solid ${G}15;overflow:hidden}
svg{position:absolute;bottom:0;left:0;width:100%;height:100%}
.ml{position:absolute;background:#fff;border:2px solid ${G};border-radius:12px;box-shadow:0 4px 16px rgba(0,0,0,.08);padding:10px 14px;z-index:3;max-width:200px}
.ml::after{content:'';position:absolute;bottom:-10px;left:16px;width:14px;height:14px;background:${G};border-radius:50%;box-shadow:0 0 0 4px ${GL}}
.ml .t{font-size:16px;font-weight:900;color:#1a1a1a;margin-bottom:2px}
.ml .dd{font-size:12px;color:#666;line-height:1.3}
.m0{bottom:140px;left:20px}
.m1{bottom:260px;left:180px}
.m2{bottom:380px;left:360px}
.m3{bottom:490px;right:20px;border-color:${G2};box-shadow:0 4px 16px ${G}30}
.m3::after{background:linear-gradient(135deg,${G},${G2})}
.ax{position:absolute;font-size:11px;color:#aaa;font-weight:600;letter-spacing:1px}
.ax-x{bottom:6px;right:12px}
.ax-y{top:12px;left:6px;writing-mode:vertical-rl}
.side{flex:1;display:flex;flex-direction:column;gap:8px}
.side-title{font-size:14px;font-weight:900;color:${G};letter-spacing:2px;padding-bottom:6px;border-bottom:2px solid ${G}30}
.side-row{flex:1;background:#fff;border-radius:12px;padding:12px 14px;border:2px solid ${G}15;display:flex;flex-direction:column;gap:4px}
.side-row .n{font-size:28px;font-weight:900;color:${G};line-height:1}
.side-row .t{font-size:15px;font-weight:700;color:#1a1a1a;line-height:1.3}
.side-row .dd{font-size:12px;color:#888;line-height:1.3}
.side-row .bar{height:5px;border-radius:3px;background:#f0f0f0;overflow:hidden;margin-top:auto}
.side-row .bar-fill{height:100%;border-radius:3px;background:linear-gradient(90deg,${G},${G2})}
</style>
<div class="page">
  <div class="hdr">${esc(title)}</div>
  <div class="main">
    <div class="chart-area">
      <svg viewBox="0 0 700 580" fill="none" preserveAspectRatio="none">
        <defs><linearGradient id="gf" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="${G}05"/><stop offset="1" stop-color="${G}25"/></linearGradient></defs>
        <path d="M20 540 Q80 530 160 460 Q260 350 380 240 Q480 150 600 70 Q660 40 690 30" stroke="${G}" stroke-width="5" fill="none" stroke-linecap="round"/>
        <path d="M20 540 Q80 530 160 460 Q260 350 380 240 Q480 150 600 70 Q660 40 690 30 L700 580 L0 580Z" fill="url(#gf)"/>
        <line x1="20" y1="540" x2="690" y2="540" stroke="#ddd" stroke-width="1"/>
        <line x1="20" y1="30" x2="20" y2="540" stroke="#ddd" stroke-width="1"/>
        ${[0,1,2,3].map(i => {
          const cx = [100, 260, 440, 640][i];
          const cy = [490, 350, 200, 50][i];
          return `<circle cx="${cx}" cy="${cy}" r="${i===3?14:10}" fill="${G}"/>`;
        }).join('')}
      </svg>
      ${labels.map((lb, i) => `<div class="ml m${i}"><div class="t">${esc(trim(lb, 16))}</div><div class="dd">${esc(trim(descs[i], 25))}</div></div>`).join('')}
      <div class="ax ax-x">時間 →</div>
      <div class="ax ax-y">↑ 成長・成果</div>
    </div>
    <div class="side">
      <div class="side-title">KEY DATA</div>
      ${tableRows.map((r, i) => `<div class="side-row">
        <div class="n">0${i+1}</div>
        <div class="t">${esc(trim(r, 18))}</div>
        <div class="dd">${esc(trim(d.sentences[i+4] || d.lines[i+4] || '重要な指標として注目', 30))}</div>
        <div class="bar"><div class="bar-fill" style="width:${50 + i * 15}%"></div></div>
      </div>`).join('')}
    </div>
  </div>
</div><div class="brand">NAGI CAREER</div>`;
}

// ======================================================================
// TEMPLATE 4: Check — 6 dense rows with badges + descriptions
// ======================================================================
function T_check(title, d) {
  const items = [...d.q, ...d.p].slice(0, 6);
  while (items.length < 6) items.push(['現状の分析と把握','課題の明確化','優先順位の設定','具体的な行動計画','実行とフィードバック','結果の検証と改善'][items.length]);
  const descs = d.sentences.slice(0, 6);
  while (descs.length < 6) descs.push('具体的なデータに基づいて判断することが重要');
  const pcts = [95, 88, 82, 76, 70, 65];
  return `<style>${BASE}
.main{flex:1;display:flex;flex-direction:column;gap:6px}
.row{display:flex;align-items:center;gap:14px;padding:12px 16px;background:#fff;border-radius:12px;border-left:5px solid ${G};flex:1;position:relative;overflow:hidden}
.row:nth-child(even){border-color:${G2}}
.row::after{content:'';position:absolute;right:0;top:0;bottom:0;width:80px;background:linear-gradient(90deg,transparent,${GB}60)}
.num{width:44px;height:44px;background:linear-gradient(135deg,${G},${G2});border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;font-size:20px;font-weight:900;flex-shrink:0;box-shadow:0 3px 10px ${G}30}
.rt{flex:1;min-width:0}
.rt .t{font-size:21px;font-weight:900;color:#1a1a1a;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rt .dd{font-size:14px;color:#777;line-height:1.4;margin-top:2px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.pct{font-size:14px;font-weight:900;color:${G};flex-shrink:0;width:60px;text-align:center;z-index:1}
.pbar{width:100px;height:8px;background:#f0f0f0;border-radius:4px;overflow:hidden;flex-shrink:0;z-index:1}
.pbar-fill{height:100%;border-radius:4px;background:linear-gradient(90deg,${G},${G2})}
.bar{padding:12px 20px;background:linear-gradient(90deg,${G},${G2});border-radius:10px;color:#fff;display:flex;justify-content:space-between;align-items:center;font-size:16px;font-weight:700;box-shadow:0 4px 16px ${G}30}
.bar .stat{font-size:13px;opacity:.85;font-weight:500}
</style>
<div class="page">
  <div class="hdr">${esc(title)}</div>
  <div class="main">
    ${items.map((it, i) => `<div class="row">
      <div class="num">${i+1}</div>
      <div class="rt"><div class="t">${esc(trim(it, 28))}</div><div class="dd">${esc(trim(descs[i], 50))}</div></div>
      <div class="pct">${pcts[i]}%</div>
      <div class="pbar"><div class="pbar-fill" style="width:${pcts[i]}%"></div></div>
    </div>`).join('')}
  </div>
  <div class="bar">
    <span>まとめ：${esc(trim(d.q[d.q.length-1] || d.sentences[d.sentences.length-1] || '全項目を確認して万全の準備を', 30))}</span>
    <span class="stat">全${items.length}項目</span>
  </div>
</div><div class="brand">NAGI CAREER</div>`;
}

// ======================================================================
// TEMPLATE 5: Matrix — 3x2 grid (6 cells), icon + title + desc + stat
// ======================================================================
function T_matrix(title, d) {
  const items = [...d.q, ...d.p].slice(0, 6);
  while (items.length < 6) items.push(['現状分析','課題整理','戦略策定','実行計画','効果測定','改善施策'][items.length]);
  const icons = ['📌','🔍','💡','🎯','📊','🚀'];
  const colors = [G, '#5b9bd5', '#34d399', '#a78bfa', '#f59e0b', '#ef4444'];
  const descs = d.sentences.slice(0, 6);
  while (descs.length < 6) descs.push('具体的なデータと事例に基づいて実行する');
  return `<style>${BASE}
.main{flex:1;display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}
.cell{background:#fff;border-radius:14px;padding:16px 14px;display:flex;flex-direction:column;gap:6px;position:relative;overflow:hidden;border:2px solid #f0f0f0}
.cell::before{content:'';position:absolute;top:0;left:0;width:100%;height:5px}
${[0,1,2,3,4,5].map(i => `.cell:nth-child(${i+1})::before{background:${colors[i]}}`).join('\n')}
.top{display:flex;align-items:center;gap:10px}
.ci{width:44px;height:44px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:24px;flex-shrink:0;background:#f8f8f8}
.ct{font-size:19px;font-weight:900;color:#1a1a1a;line-height:1.3;flex:1}
.cd{font-size:13px;color:#777;line-height:1.5;flex:1}
.cn{font-size:48px;font-weight:900;position:absolute;bottom:4px;right:10px;opacity:.04}
.stat{display:flex;align-items:center;gap:6px;margin-top:auto}
.stat-bar{flex:1;height:6px;background:#f0f0f0;border-radius:3px;overflow:hidden}
.stat-fill{height:100%;border-radius:3px}
${[0,1,2,3,4,5].map(i => `.cell:nth-child(${i+1}) .stat-fill{background:${colors[i]}}`).join('\n')}
.stat-num{font-size:13px;font-weight:900;color:#999}
.bottom{padding:10px 20px;background:${GB};border:2px solid ${G}20;border-radius:10px;text-align:center;font-size:15px;font-weight:700;color:#8a7020;margin-top:4px}
</style>
<div class="page">
  <div class="hdr">${esc(title)}</div>
  <div class="main">
    ${items.map((it, i) => `<div class="cell">
      <div class="top"><div class="ci">${icons[i]}</div><div class="ct">${esc(trim(it, 20))}</div></div>
      <div class="cd">${esc(trim(descs[i], 45))}</div>
      <div class="stat"><div class="stat-bar"><div class="stat-fill" style="width:${60 + i * 7}%"></div></div><div class="stat-num">${60 + i * 7}%</div></div>
      <div class="cn">0${i+1}</div>
    </div>`).join('')}
  </div>
  <div class="bottom">ポイント：${esc(trim(d.q[d.q.length-1] || d.sentences[d.sentences.length-1] || '全要素を総合的に判断して最適な選択をする', 45))}</div>
</div><div class="brand">NAGI CAREER</div>`;
}

// ======================================================================
// TEMPLATE 6: Circle — hub with 6 spokes, each with title + stat desc
// ======================================================================
function T_circle(title, d) {
  const items = [...d.q, ...d.p].slice(0, 6);
  while (items.length < 6) items.push(['情報収集','自己分析','戦略設計','行動実践','振り返り','最適化'][items.length]);
  const short = title.length > 8 ? title.substring(0, 8) : title;
  const icons = ['📊','🧭','💎','🚀','🔄','⭐'];
  const descs = d.sentences.slice(0, 6);
  while (descs.length < 6) descs.push('重要な要素を押さえる');
  return `<style>${BASE}
.main{flex:1;position:relative;display:flex;align-items:center;justify-content:center}
.hub{width:160px;height:160px;background:linear-gradient(135deg,${G},${G2});border-radius:50%;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:2px;color:#fff;z-index:3;box-shadow:0 8px 32px ${G}50}
.hub-t{font-size:18px;font-weight:900;text-align:center;line-height:1.2}
.hub-s{font-size:11px;opacity:.7;letter-spacing:2px}
.ring{position:absolute;width:420px;height:420px;border:2px dashed ${G}15;border-radius:50%}
.sat{position:absolute;width:220px;padding:12px 14px;background:#fff;border:2px solid ${G}30;border-radius:14px;box-shadow:0 4px 16px rgba(0,0,0,.05);z-index:2;display:flex;gap:10px;align-items:flex-start}
.sat .ico{font-size:28px;flex-shrink:0;margin-top:2px}
.sat .tx{flex:1}
.sat .t{font-size:16px;font-weight:900;color:#1a1a1a;line-height:1.3}
.sat .dd{font-size:12px;color:#888;line-height:1.3;margin-top:2px}
.s0{top:4px;left:calc(50% - 110px)}
.s1{top:120px;right:16px}
.s2{bottom:120px;right:16px}
.s3{bottom:4px;left:calc(50% - 110px)}
.s4{bottom:120px;left:16px}
.s5{top:120px;left:16px}
.line{position:absolute;z-index:1;border-top:2px dashed ${G}20}
</style>
<div class="page">
  <div class="hdr">${esc(title)}</div>
  <div class="main">
    <div class="ring"></div>
    <div class="hub"><div class="hub-t">${esc(short)}</div><div class="hub-s">KEY CONCEPT</div></div>
    ${items.map((it, i) => `<div class="sat s${i}"><div class="ico">${icons[i]}</div><div class="tx"><div class="t">${esc(trim(it, 16))}</div><div class="dd">${esc(trim(descs[i], 25))}</div></div></div>`).join('')}
  </div>
</div><div class="brand">NAGI CAREER</div>`;
}

// ======================================================================
// TEMPLATE 7: Engine — input boxes → process → output + detail panel
// ======================================================================
function T_engine(title, d) {
  const inputs = d.q.slice(0, 3);
  while (inputs.length < 3) inputs.push(['課題の特定','データの収集','戦略の立案'][inputs.length]);
  const outputs = d.q.slice(3, 6);
  while (outputs.length < 3) outputs.push(['最適な判断','効率的な実行','持続的な成長'][outputs.length]);
  const processSteps = d.sentences.slice(0, 3);
  while (processSteps.length < 3) processSteps.push('データに基づく分析と判断');
  return `<style>${BASE}
.sub{font-size:14px;color:#888;text-align:center;margin-bottom:4px;letter-spacing:2px}
.main{flex:1;display:flex;align-items:stretch;gap:12px}
.col{display:flex;flex-direction:column;gap:8px;width:240px}
.in-box{flex:1;padding:14px 16px;border-radius:14px;display:flex;flex-direction:column;gap:4px}
.in-t{font-size:17px;font-weight:900;color:#fff;line-height:1.3}
.in-d{font-size:12px;color:rgba(255,255,255,.8);line-height:1.3;margin-top:auto}
.in1{background:linear-gradient(135deg,#4a9d6e,#2d7a4f)}
.in2{background:linear-gradient(135deg,#5b9bd5,#3a7bc8)}
.in3{background:linear-gradient(135deg,#a78bfa,#7c5fd6)}
.arrow-col{display:flex;align-items:center;justify-content:center;font-size:36px;color:${G};font-weight:900;width:36px;flex-shrink:0}
.engine{flex:1;border:3px solid ${G}30;border-radius:20px;padding:16px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;background:radial-gradient(circle at center,${GB},#fff);position:relative}
.engine::before{content:'';position:absolute;inset:8px;border-radius:14px;border:2px dashed ${G}15}
.eng-t{font-size:18px;font-weight:900;color:#1a1a1a;text-align:center}
.eng-steps{display:flex;flex-direction:column;gap:6px;width:100%;padding:0 12px}
.eng-step{display:flex;align-items:center;gap:8px;padding:8px 10px;background:rgba(255,255,255,.8);border-radius:8px;border:1px solid ${G}20}
.eng-step .n{width:24px;height:24px;background:${G};color:#fff;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:900;flex-shrink:0}
.eng-step .tx{font-size:13px;color:#555;font-weight:600;line-height:1.3}
.out-box{flex:1;padding:14px 16px;border-radius:14px;display:flex;flex-direction:column;gap:4px;border:2px solid ${G}40;background:linear-gradient(170deg,${GB},#fff8e8)}
.out-t{font-size:17px;font-weight:900;color:#1a1a1a;line-height:1.3}
.out-d{font-size:12px;color:#8a7020;line-height:1.3;margin-top:auto;font-weight:600}
.bottom{padding:10px 20px;background:linear-gradient(90deg,${G},${G2});border-radius:10px;color:#fff;text-align:center;font-size:15px;font-weight:700;margin-top:6px}
</style>
<div class="page">
  <div class="hdr">${esc(title)}</div>
  <div class="sub">INPUT ─── PROCESS ─── OUTPUT</div>
  <div class="main">
    <div class="col">
      ${inputs.map((inp, i) => `<div class="in-box in${i+1}"><div class="in-t">${esc(trim(inp, 18))}</div><div class="in-d">${esc(trim(d.sentences[i] || 'データを収集・整理する', 25))}</div></div>`).join('')}
    </div>
    <div class="arrow-col">→</div>
    <div class="engine">
      <div class="eng-t">分析・変換プロセス</div>
      <div class="eng-steps">
        ${processSteps.map((s, i) => `<div class="eng-step"><div class="n">${i+1}</div><div class="tx">${esc(trim(s, 25))}</div></div>`).join('')}
      </div>
    </div>
    <div class="arrow-col">→</div>
    <div class="col">
      ${outputs.map((out, i) => `<div class="out-box"><div class="out-t">${esc(trim(out, 18))}</div><div class="out-d">${esc(trim(d.sentences[i+3] || '成果を最大化する', 25))}</div></div>`).join('')}
    </div>
  </div>
  <div class="bottom">ポイント：${esc(trim(d.q[d.q.length-1] || d.sentences[d.sentences.length-1] || 'インプットの質がアウトプットの質を決める', 40))}</div>
</div><div class="brand">NAGI CAREER</div>`;
}

function selectTemplate(sec, idx) {
  const t = sec;
  if (t.includes('Before') || t.includes('After') || t.includes('比較') || t.includes('違い') || t.includes('NG') || t.includes('OK') || t.includes('vs') || t.includes('VS')) return 'compare';
  if (t.includes('翻訳') || t.includes('変換') || t.includes('エンジン') || t.includes('仕組み') || t.includes('構造')) return 'engine';
  if (t.includes('ステップ') || t.includes('手順') || t.includes('フロー') || t.includes('流れ') || t.includes('プロセス') || t.includes('方法') || t.includes('答え方') || t.includes('やり方')) return 'flow';
  if (t.includes('成長') || t.includes('変化') || t.includes('推移') || t.includes('向上') || t.includes('醸成') || t.includes('キャリア') || t.includes('ランキング') || t.includes('TOP')) return 'curve';
  if (t.includes('ポイント') || t.includes('コツ') || t.includes('注意') || t.includes('重要') || t.includes('チェック') || t.includes('見て') || t.includes('共通点') || t.includes('失敗')) return 'check';
  if (t.includes('種類') || t.includes('分類') || t.includes('タイプ') || t.includes('要素') || t.includes('原因') || t.includes('パターン') || t.includes('未経験') || t.includes('入れる')) return 'matrix';
  const pool = ['flow', 'compare', 'check', 'curve', 'matrix', 'circle', 'engine'];
  return pool[idx % pool.length];
}

const title = art.title || "記事タイトル";
const sections = art.sections || [];

async function main() {
  const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
  const coverPage = await browser.newPage({ viewport: { width: 1280, height: 670 } });
  const secPage = await browser.newPage({ viewport: { width: 1280, height: 900 } });

  // === COVER (dark premium) ===
  const ti = (art.id || 0) % 5;
  const TH = [
    { bg:"linear-gradient(135deg,#0c0c1d,#1a1a3e,#0d0d2b)", a:"#c9a84c", a2:"#e8d48b", l:"#c9a84c22" },
    { bg:"linear-gradient(135deg,#0a0f1a,#162032,#0d1520)", a:"#5b9bd5", a2:"#8bbfef", l:"#5b9bd522" },
    { bg:"linear-gradient(135deg,#0f0a1a,#1e1433,#120d20)", a:"#a78bfa", a2:"#c4b5fd", l:"#a78bfa22" },
    { bg:"linear-gradient(135deg,#0a1a14,#0f2e22,#0d2018)", a:"#34d399", a2:"#6ee7b7", l:"#34d39922" },
    { bg:"linear-gradient(135deg,#1a0f0a,#2e1a0f,#201510)", a:"#f59e0b", a2:"#fbbf24", l:"#f59e0b22" },
  ][ti];
  const coverPath = path.join(outputDir, `cover_article${art.id||'x'}.png`);
  await coverPage.setContent(`<!DOCTYPE html><html><head><style>
@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;700;900&display=swap');
*{margin:0;padding:0;box-sizing:border-box}
body{width:1280px;height:670px;background:${TH.bg};font-family:'Noto Sans JP',sans-serif;overflow:hidden;position:relative}
.g{position:absolute;inset:0;background-image:linear-gradient(${TH.l} 1px,transparent 1px),linear-gradient(90deg,${TH.l} 1px,transparent 1px);background-size:60px 60px}
.gw{position:absolute;width:600px;height:600px;border-radius:50%;background:radial-gradient(circle,${TH.a}08,transparent 70%);top:-100px;right:-100px}
.bt{position:absolute;top:0;left:0;right:0;height:3px;background:linear-gradient(90deg,transparent,${TH.a},transparent)}
.c{position:relative;z-index:1;padding:60px 80px;height:100%;display:flex;flex-direction:column;justify-content:center}
.br{display:flex;align-items:center;gap:12px;margin-bottom:40px}
.bl{width:40px;height:2px;background:${TH.a}}
.bn{font-size:13px;font-weight:700;color:${TH.a};letter-spacing:6px;text-transform:uppercase}
h1{font-size:46px;font-weight:900;color:#fff;line-height:1.4;max-width:900px}
h1 em{font-style:normal;color:${TH.a2}}
.sub{margin-top:30px;font-size:15px;color:#ffffff60;letter-spacing:2px}
.cn{position:absolute;width:30px;height:30px}
.tl{top:20px;left:20px;border-top:2px solid ${TH.a}40;border-left:2px solid ${TH.a}40}
.br2{bottom:20px;right:20px;border-bottom:2px solid ${TH.a}40;border-right:2px solid ${TH.a}40}
</style></head><body>
<div class="g"></div><div class="gw"></div><div class="bt"></div>
<div class="cn tl"></div><div class="cn br2"></div>
<div class="c">
  <div class="br"><div class="bl"></div><div class="bn">nagi career</div></div>
  <h1>${title.replace(/【/g,'<em>').replace(/】/g,'</em>')}</h1>
  <div class="sub">転職・キャリア戦略メディア</div>
</div>
</body></html>`);
  await sleep(500);
  await coverPage.screenshot({ path: coverPath });
  console.log(`  Cover: ${coverPath}`);

  // === SECTION IMAGES ===
  const sectionPaths = [];
  for (let i = 0; i < sections.length; i++) {
    const sp = path.join(outputDir, `sec${art.id||'x'}_${i+1}.png`);
    const tmpl = selectTemplate(sections[i], i);
    const data = getContent(art.body, sections[i]);
    console.log(`  Sec ${i+1} [${tmpl}]: ${sections[i].substring(0,25)}... q:${data.q.length} p:${data.p.length}`);

    let html;
    switch(tmpl) {
      case 'compare': html = T_compare(sections[i], data); break;
      case 'flow':    html = T_flow(sections[i], data); break;
      case 'curve':   html = T_curve(sections[i], data); break;
      case 'check':   html = T_check(sections[i], data); break;
      case 'matrix':  html = T_matrix(sections[i], data); break;
      case 'circle':  html = T_circle(sections[i], data); break;
      case 'engine':  html = T_engine(sections[i], data); break;
      default:        html = T_check(sections[i], data);
    }
    await secPage.setContent(`<!DOCTYPE html><html><head></head><body>${html}</body></html>`);
    await sleep(400);
    await secPage.screenshot({ path: sp });
    sectionPaths.push(sp);
  }

  art.sectionImages = sectionPaths;
  art.coverImage = coverPath;
  fs.writeFileSync(articlePath, JSON.stringify(art, null, 2));
  console.log(`\nUpdated ${articlePath}`);
  await browser.close();
  console.log("Done!");
}

main().catch(e => { console.error(e); process.exit(1); });
