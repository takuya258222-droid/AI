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
  if (!body) return { q: [], p: [], lines: [] };
  const all = body.split('\n');
  let inside = false, content = [];
  for (const l of all) {
    if (l.startsWith('■') && l.includes(secTitle.substring(0, 8))) { inside = true; continue; }
    if (inside && l.startsWith('■')) break;
    if (inside && l.trim()) content.push(l.trim());
  }
  const q = [], p = [];
  for (const c of content) {
    const ms = [...c.matchAll(/「([^」]{3,35})」/g)];
    ms.forEach(m => { if (!q.includes(m[1])) q.push(m[1]); });
    if (/^\d+つ目|^・/.test(c)) {
      let txt = c.replace(/^\d+つ目[はの「]*/, '').replace(/^・/, '').replace(/」.*$/, '').replace(/。$/, '');
      if (txt.length > 25) txt = txt.substring(0, txt.lastIndexOf('、') > 10 ? txt.lastIndexOf('、') : 25);
      p.push(txt);
    }
  }
  return { q: q.slice(0, 6), p: p.slice(0, 6), lines: content.slice(0, 8) };
}

// ===== Color constants =====
const G  = '#b8942e';  // gold
const G2 = '#d4af37';
const GL = '#f5e6b8';
const GB = '#faf6eb';
const BG = '#fafafa';

// ===== Shared base CSS =====
const BASE = `@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;500;700;900&display=swap');
*{margin:0;padding:0;box-sizing:border-box}
body{width:1280px;height:900px;background:${BG};font-family:'Noto Sans JP',sans-serif;overflow:hidden}
.page{width:100%;height:100%;padding:28px 36px 20px;display:flex;flex-direction:column}
.hdr{font-size:28px;font-weight:900;color:#1a1a1a;margin-bottom:12px;padding-left:16px;border-left:6px solid ${G}}
.brand{position:absolute;bottom:10px;right:28px;font-size:10px;color:${G}70;letter-spacing:3px;font-weight:700}
`;

// ======================================================================
// TEMPLATE 1: Before / After split with quote boxes + annotations
// ======================================================================
function T_compare(title, d) {
  const bq = d.q[0] || '現状の課題がある';
  const aq = d.q[1] || d.q[0] || '改善後の姿';
  const bd = d.lines.find(l => l.length > 15 && l.length < 50) || '自分がどう関わるか見えない。';
  return `<style>${BASE}
.main{flex:1;display:flex;gap:16px;position:relative}
.col{flex:1;border-radius:20px;padding:28px 24px;display:flex;flex-direction:column;gap:16px}
.col-b{background:#f0f0f0}
.col-a{background:linear-gradient(170deg,${GB},#fff6d6)}
.tag{align-self:flex-start;padding:10px 32px;border-radius:8px;font-size:20px;font-weight:900;letter-spacing:4px;color:#fff}
.tag-b{background:#999}
.tag-a{background:${G}}
.ico{font-size:72px;text-align:center;margin:8px 0}
.qbox{flex:1;padding:24px;background:rgba(255,255,255,.85);border-radius:16px;display:flex;flex-direction:column;gap:12px}
.qbox-b{border-left:6px solid #aaa}
.qbox-a{border-left:6px solid ${G}}
.qt{font-size:28px;font-weight:700;color:#1a1a1a;line-height:1.5}
.qd{font-size:18px;color:#666;line-height:1.6}
.qd-a{color:${G};font-weight:600}
.foot{padding:12px 20px;border-radius:10px;text-align:center;font-size:17px;font-weight:700}
.foot-b{background:#e0e0e0;color:#888}
.foot-a{background:${G}18;color:#8a7020}
.arrow-mid{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);z-index:5;width:72px;height:72px;background:linear-gradient(135deg,${G},${G2});border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;font-size:36px;font-weight:900;box-shadow:0 6px 24px ${G}50}
.sub{font-size:15px;color:#888;text-align:center;margin-top:6px}
</style>
<div class="page">
  <div class="hdr">${title}</div>
  <div class="sub">情報の翻訳：具体例（Before / After）</div>
  <div class="main">
    <div class="col col-b">
      <div class="tag tag-b">翻訳なし</div>
      <div class="ico">😔</div>
      <div class="qbox qbox-b">
        <div class="qt">「${bq}」</div>
        <div class="qd">${bd.substring(0,45)}</div>
      </div>
      <div class="foot foot-b">漠然としていて、<br>自分がどう関わるか見えない。</div>
    </div>
    <div class="arrow-mid">→</div>
    <div class="col col-a">
      <div class="tag tag-a">翻訳あり</div>
      <div class="ico">✨</div>
      <div class="qbox qbox-a">
        <div class="qt">「${aq}」</div>
        <div class="qd qd-a">具体的な経験とスキルを結びつけて伝える</div>
      </div>
      <div class="foot foot-a">自分のこれまでの努力が、<br>この会社の未来に役立つと確信できる。</div>
    </div>
  </div>
</div><div class="brand">NAGI CAREER</div>`;
}

// ======================================================================
// TEMPLATE 2: Flow diagram with large boxes and connecting arrows
// ======================================================================
function T_flow(title, d) {
  const s = d.q.length >= 3 ? d.q.slice(0, 3) : d.p.length >= 3 ? d.p.slice(0, 3) : ['本音を整理する', '前向きに翻訳する', '志望動機と接続する'];
  const icons = ['📋', '🔄', '🎯'];
  return `<style>${BASE}
.main{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:28px}
.flow{display:flex;align-items:stretch;gap:0;width:100%}
.step{flex:1;background:${GB};border-radius:20px;padding:28px 20px;text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;border:2px solid ${G}20;position:relative}
.step:nth-child(3){background:linear-gradient(135deg,${GB},#fff6d6);border-color:${G}40}
.sn{width:48px;height:48px;background:linear-gradient(135deg,${G},${G2});color:#fff;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:22px;font-weight:900;box-shadow:0 4px 16px ${G}40}
.si{font-size:56px;margin:4px 0}
.st{font-size:26px;font-weight:900;color:#1a1a1a;line-height:1.4;min-height:72px;display:flex;align-items:center}
.sd{font-size:16px;color:#666;line-height:1.5;padding:8px 12px;background:rgba(255,255,255,.6);border-radius:8px}
.arr{display:flex;align-items:center;justify-content:center;font-size:40px;color:${G};font-weight:900;width:50px;flex-shrink:0}
.bottom{width:100%;padding:20px;background:linear-gradient(90deg,${G},${G2});border-radius:14px;color:#fff;text-align:center;font-size:22px;font-weight:700;box-shadow:0 6px 24px ${G}30}
.center-line{position:absolute;top:0;left:50%;width:2px;height:100%;background:${G}08}
</style>
<div class="page">
  <div class="hdr">${title}</div>
  <div class="main">
    <div class="flow">
      <div class="step"><div class="sn">1</div><div class="si">${icons[0]}</div><div class="st">${s[0]}</div><div class="sd">まず事実を言語化</div></div>
      <div class="arr">▶</div>
      <div class="step"><div class="sn">2</div><div class="si">${icons[1]}</div><div class="st">${s[1]}</div><div class="sd">ネガティブを変換</div></div>
      <div class="arr">▶</div>
      <div class="step"><div class="sn">3</div><div class="si">${icons[2]}</div><div class="st">${s[2]}</div><div class="sd">未来の活躍像を描く</div></div>
    </div>
    <div class="bottom">ポイント：「誰が悪い」ではなく「どんな環境で自分が活きるか」に言い換える</div>
  </div>
</div><div class="brand">NAGI CAREER</div>`;
}

// ======================================================================
// TEMPLATE 3: Growth curve with milestone cards + callout box
// ======================================================================
function T_curve(title, d) {
  const lb = d.q.length >= 3 ? d.q.slice(0,3) : d.p.length >= 3 ? d.p.slice(0,3) : ['期待感', '当事者意識', '粘り強さ'];
  const descs = ['「ここで何ができるか」', '「自分はこのためにいる」', '困難な壁を乗り越える力'];
  return `<style>${BASE}
.main{flex:1;position:relative}
svg{position:absolute;bottom:30px;left:30px;width:1180px;height:560px}
.ml{position:absolute;background:#fff;border:2px solid ${G};border-radius:16px;box-shadow:0 6px 28px rgba(0,0,0,.08);padding:16px 20px;z-index:3}
.ml::after{content:'';position:absolute;bottom:-14px;left:24px;width:20px;height:20px;background:${G};border-radius:50%;box-shadow:0 0 0 5px ${GL}}
.ml .t{font-size:24px;font-weight:900;color:#1a1a1a;margin-bottom:4px}
.ml .d{font-size:16px;color:#666;line-height:1.4}
.m1{bottom:200px;left:40px;width:260px}
.m2{bottom:360px;left:360px;width:280px}
.m3{bottom:500px;right:60px;width:300px}
.m3{border-color:${G2};box-shadow:0 6px 28px ${G}20}
.m3::after{background:linear-gradient(135deg,${G},${G2});width:24px;height:24px}
.ax{position:absolute;font-size:14px;color:#999;font-weight:600;letter-spacing:2px}
.ax-x{bottom:10px;right:30px}
.ax-y{top:30px;left:8px;writing-mode:vertical-rl}
.cta{position:absolute;bottom:30px;right:30px;padding:18px 24px;background:${GB};border:2px solid ${G}30;border-radius:14px;font-size:18px;color:#8a7020;font-weight:700;line-height:1.5;max-width:380px;z-index:3}
</style>
<div class="page">
  <div class="hdr">${title}</div>
  <div class="main">
    <svg viewBox="0 0 1180 560" fill="none">
      <defs><linearGradient id="gf" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="${G}05"/><stop offset="1" stop-color="${G}30"/></linearGradient></defs>
      <path d="M40 530 Q160 510 300 410 Q470 270 680 150 Q850 60 1140 24" stroke="${G}" stroke-width="6" fill="none" stroke-linecap="round"/>
      <path d="M40 530 Q160 510 300 410 Q470 270 680 150 Q850 60 1140 24 L1140 560 L40 560Z" fill="url(#gf)"/>
      <circle cx="180" cy="480" r="14" fill="${G}"/>
      <circle cx="530" cy="280" r="14" fill="${G}"/>
      <circle cx="1000" cy="50" r="18" fill="${G}"/>
    </svg>
    <div class="ml m1"><div class="t">${lb[0]}</div><div class="d">${descs[0]}</div></div>
    <div class="ml m2"><div class="t">${lb[1]}</div><div class="d">${descs[1]}</div></div>
    <div class="ml m3"><div class="t">${lb[2]}</div><div class="d">${descs[2]}</div></div>
    <div class="ax ax-x">時間 →</div>
    <div class="ax ax-y">↑ 成長・成果</div>
    <div class="cta">給与や条件が同等であれば、<br>自分の未来をより具体的に描かせて<br>くれた企業が選ばれる。</div>
  </div>
</div><div class="brand">NAGI CAREER</div>`;
}

// ======================================================================
// TEMPLATE 4: Rich checklist with numbered items + summary bar
// ======================================================================
function T_check(title, d) {
  const items = d.p.length > 0 ? d.p : d.q.length > 0 ? d.q : ['ポイント1','ポイント2','ポイント3'];
  const descs = d.lines.filter(l => l.length > 15 && l.length < 50).slice(0, items.length);
  return `<style>${BASE}
.main{flex:1;display:flex;flex-direction:column;gap:14px;justify-content:center;padding:0}
.row{display:flex;align-items:center;gap:24px;padding:36px 32px;background:${GB};border-radius:20px;border-left:7px solid ${G};flex:1}
.row:nth-child(2){border-color:${G2}}
.row:nth-child(3){border-color:#c9a84c}
.row:nth-child(4){border-color:#e8c84c}
.num{width:64px;height:64px;background:linear-gradient(135deg,${G},${G2});border-radius:50%;display:flex;align-items:center;justify-content:center;color:#fff;font-size:28px;font-weight:900;flex-shrink:0;box-shadow:0 4px 14px ${G}30}
.rt{flex:1}
.rt .t{font-size:30px;font-weight:900;color:#1a1a1a;line-height:1.3}
.rt .d{font-size:19px;color:#777;margin-top:6px;line-height:1.5}
.bar{padding:18px 32px;background:linear-gradient(90deg,${G},${G2});border-radius:14px;color:#fff;text-align:center;font-size:20px;font-weight:700;box-shadow:0 6px 20px ${G}30}
</style>
<div class="page">
  <div class="hdr">${title}</div>
  <div class="main">
    ${items.map((it, i) => `<div class="row"><div class="num">${i+1}</div><div class="rt"><div class="t">${it}</div>${descs[i] ? `<div class="d">${descs[i].substring(0,40)}</div>` : ''}</div></div>`).join('')}
  </div>
  <div class="bar">面接は「過去の正当化」ではなく「未来の提案」の場</div>
</div><div class="brand">NAGI CAREER</div>`;
}

// ======================================================================
// TEMPLATE 5: Dense 2x2 matrix with large icons + descriptions
// ======================================================================
function T_matrix(title, d) {
  const items = [...d.q, ...d.p].slice(0, 4);
  while (items.length < 4) items.push(['現状分析','課題整理','戦略策定','実行計画'][items.length]);
  const icons = ['📌','🔍','💡','🎯'];
  const colors = [G, '#5b9bd5', '#34d399', '#a78bfa'];
  const bgs = [`${G}12`, '#5b9bd512', '#34d39912', '#a78bfa12'];
  return `<style>${BASE}
.main{flex:1;display:grid;grid-template-columns:1fr 1fr;gap:14px}
.cell{background:#fff;border-radius:20px;padding:28px 24px;display:flex;flex-direction:column;gap:14px;border:2px solid;position:relative;overflow:hidden}
.cell::before{content:'';position:absolute;top:0;left:0;width:100%;height:6px}
${[0,1,2,3].map(i => `.cell:nth-child(${i+1}){border-color:${colors[i]}30}
.cell:nth-child(${i+1})::before{background:${colors[i]}}
.cell:nth-child(${i+1}) .ci{background:${bgs[i]}}`).join('\n')}
.top{display:flex;align-items:center;gap:16px}
.ci{width:60px;height:60px;border-radius:16px;display:flex;align-items:center;justify-content:center;font-size:32px;flex-shrink:0}
.cn{font-size:60px;font-weight:900;position:absolute;bottom:8px;right:16px;opacity:.05}
.ct{font-size:26px;font-weight:900;color:#1a1a1a;line-height:1.3}
.cd{font-size:17px;color:#777;line-height:1.5;padding:12px 14px;background:#f8f8f8;border-radius:10px;flex:1}
</style>
<div class="page">
  <div class="hdr">${title}</div>
  <div class="main">
    ${items.map((it, i) => `<div class="cell">
      <div class="top"><div class="ci">${icons[i]}</div><div class="ct">${it}</div></div>
      <div class="cd">${d.lines[i] ? d.lines[i].substring(0,55) : '重要なポイントを押さえて対策しましょう。'}</div>
      <div class="cn">0${i+1}</div>
    </div>`).join('')}
  </div>
</div><div class="brand">NAGI CAREER</div>`;
}

// ======================================================================
// TEMPLATE 6: Hub-spoke with central circle + 4 satellite cards
// ======================================================================
function T_circle(title, d) {
  const items = [...d.q, ...d.p].slice(0, 4);
  while (items.length < 4) items.push(['情報収集','自己分析','戦略設計','行動実践'][items.length]);
  const short = title.length > 10 ? title.substring(0, 10) : title;
  const icons = ['📊','🧭','💎','🚀'];
  return `<style>${BASE}
.main{flex:1;position:relative;display:flex;align-items:center;justify-content:center}
.hub{width:220px;height:220px;background:linear-gradient(135deg,${G},${G2});border-radius:50%;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:4px;color:#fff;z-index:3;box-shadow:0 10px 40px ${G}50}
.hub-t{font-size:24px;font-weight:900;text-align:center;line-height:1.3}
.hub-s{font-size:13px;opacity:.7;letter-spacing:2px}
.ring{position:absolute;width:540px;height:540px;border:3px dashed ${G}20;border-radius:50%}
.ring2{position:absolute;width:700px;height:700px;border:2px solid ${G}08;border-radius:50%}
.sat{position:absolute;width:260px;padding:20px;background:#fff;border:2px solid ${G};border-radius:18px;box-shadow:0 6px 24px rgba(0,0,0,.06);z-index:2;display:flex;gap:14px;align-items:center}
.sat .ico{font-size:36px;flex-shrink:0}
.sat .tx{font-size:21px;font-weight:700;color:#1a1a1a;line-height:1.3}
.s0{top:4px;left:50%;transform:translateX(-50%)}
.s1{top:50%;right:10px;transform:translateY(-50%)}
.s2{bottom:4px;left:50%;transform:translateX(-50%)}
.s3{top:50%;left:10px;transform:translateY(-50%)}
.conn{position:absolute;z-index:1}
</style>
<div class="page">
  <div class="hdr">${title}</div>
  <div class="main">
    <div class="ring2"></div>
    <div class="ring"></div>
    <div class="hub"><div class="hub-t">${short}</div><div class="hub-s">KEY CONCEPT</div></div>
    ${items.map((it, i) => `<div class="sat s${i}"><div class="ico">${icons[i]}</div><div class="tx">${it}</div></div>`).join('')}
  </div>
</div><div class="brand">NAGI CAREER</div>`;
}

// ======================================================================
// TEMPLATE 7: Translation Engine — central circle with input/output boxes
// (matches reference image style directly)
// ======================================================================
function T_engine(title, d) {
  const inputs = d.q.slice(0, 2);
  while (inputs.length < 2) inputs.push(['企業の理想', '個人の道のり'][inputs.length]);
  const output = d.q[2] || 'かけがえのない「自己実現の舞台」';
  return `<style>${BASE}
.main{flex:1;display:flex;align-items:center;justify-content:center;gap:20px;position:relative}
.input-col{display:flex;flex-direction:column;gap:20px;width:240px}
.in-box{padding:24px 20px;border-radius:16px;font-size:22px;font-weight:700;color:#fff;text-align:center;line-height:1.4;box-shadow:0 4px 16px rgba(0,0,0,.12)}
.in1{background:linear-gradient(135deg,#4a9d6e,#2d7a4f)}
.in2{background:linear-gradient(135deg,#c9a84c,#a67c20)}
.arrow-r{font-size:48px;color:${G};font-weight:900}
.engine{width:320px;height:320px;border-radius:50%;border:4px solid ${G}30;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:8px;background:radial-gradient(circle,${GB},#fff);position:relative;box-shadow:0 0 60px ${G}15}
.engine::before{content:'';position:absolute;inset:12px;border-radius:50%;border:2px dashed ${G}20}
.engine::after{content:'';position:absolute;inset:24px;border-radius:50%;border:1px solid ${G}10}
.eng-t{font-size:20px;font-weight:900;color:#1a1a1a;text-align:center}
.eng-d{font-size:15px;color:#666;text-align:center;line-height:1.5;max-width:200px}
.out-box{width:280px;padding:28px 24px;border-radius:20px;background:linear-gradient(135deg,${GB},#fff6d6);border:3px solid ${G}40;text-align:center;box-shadow:0 8px 32px ${G}20}
.out-t{font-size:24px;font-weight:900;color:#1a1a1a;line-height:1.4}
.out-d{font-size:15px;color:${G};margin-top:8px;font-weight:600}
.sub-title{font-size:18px;color:#666;text-align:center;margin-bottom:4px}
</style>
<div class="page">
  <div class="hdr">${title}</div>
  <div class="sub-title">ビジョンを「個人の物語」へと翻訳する</div>
  <div class="main">
    <div class="input-col">
      <div class="in-box in1">${inputs[0]}</div>
      <div class="in-box in2">${inputs[1]}</div>
    </div>
    <div class="arrow-r">→</div>
    <div class="engine">
      <div class="eng-t">情報の翻訳</div>
      <div class="eng-d">相手の固有の能力と<br>会社の未来を具体的に<br>結びつける。</div>
    </div>
    <div class="arrow-r">→</div>
    <div class="out-box">
      <div class="out-t">${output}</div>
      <div class="out-d">Translation Engine</div>
    </div>
  </div>
</div><div class="brand">NAGI CAREER</div>`;
}

function selectTemplate(sec, idx) {
  const t = sec;
  if (t.includes('Before') || t.includes('After') || t.includes('比較') || t.includes('違い') || t.includes('NG') || t.includes('OK')) return 'compare';
  if (t.includes('翻訳') || t.includes('変換') || t.includes('エンジン')) return 'engine';
  if (t.includes('ステップ') || t.includes('手順') || t.includes('フロー') || t.includes('流れ') || t.includes('プロセス') || t.includes('方法') || t.includes('答え方')) return 'flow';
  if (t.includes('成長') || t.includes('変化') || t.includes('推移') || t.includes('向上') || t.includes('醸成') || t.includes('キャリア')) return 'curve';
  if (t.includes('ポイント') || t.includes('コツ') || t.includes('注意') || t.includes('重要') || t.includes('チェック') || t.includes('見て')) return 'check';
  if (t.includes('種類') || t.includes('分類') || t.includes('タイプ') || t.includes('要素') || t.includes('原因') || t.includes('パターン')) return 'matrix';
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
