// 表紙 1280x670。A=明るい面＋右下に実画面 / B=濃い面＋スマホ主役 / C=画面の壁
const { esc, page, browser, phone } = require('./parts');

// 副題は「…作る／自分用アプリ」の2行に割る
const sub2 = (s) => esc(s).replace('作る', '作る<br>');
const copy = (lines, mark) => lines.map((l, i) => `<span class="ln${i === lines.length - 1 && mark ? ' mk' : ''}">${esc(l)}</span>`).join('');

function coverA(cfg, byId) {
  const c = cfg.A;
  return page(`
    #canvas { height: 670px; }
    .copy { position: absolute; left: 64px; top: 52px; font-size: 100px; line-height: 1.2; }
    .copy .ln { display: block; white-space: nowrap; }
    .copy .mk { background: linear-gradient(transparent 74%, var(--accent) 74%, var(--accent) 93%, transparent 93%); display: inline-block; padding: 0 6px; margin-left: -6px; }
    .meta { position: absolute; left: 64px; top: 348px; width: 470px; }
    .sub { font-size: 40px; line-height: 1.4; }
    .tag.hot { margin-top: 28px; height: 68px; border-radius: 34px; font-size: 38px; padding: 0 30px; }
    .pc { position: absolute; left: 580px; top: 330px; }
    .sp { position: absolute; left: 1026px; top: 250px; }
  `, `<div id="canvas">
    <div class="pc">${browser(byId[c.pc], 760)}</div>
    <div class="sp">${phone(byId[c.sp], 222)}</div>
    <div class="copy w8">${copy(c.main, true)}</div>
    <div class="meta"><div class="sub w6">${sub2(cfg.sub)}</div>
      <span class="tag hot w6">${esc(cfg.badge)}</span></div>
  </div>`);
}

function coverB(cfg, byId) {
  const c = cfg.B;
  return page(`
    #canvas { height: 670px; background: var(--ink); color: #fff; }
    .copy { position: absolute; left: 64px; top: 84px; font-size: 104px; line-height: 1.2; }
    .copy .ln { display: block; white-space: nowrap; }
    .copy .mk { color: var(--accent); }
    .meta { position: absolute; left: 64px; top: 372px; width: 560px; }
    .sub { font-size: 40px; line-height: 1.4; color: #E9E5DC; }
    .tag.hot { margin-top: 28px; height: 68px; border-radius: 34px; font-size: 38px; padding: 0 30px; }
    .pc { position: absolute; left: 884px; top: 150px; }
    .sp { position: absolute; left: 664px; top: 84px; }
    .phone { background: #2B3038; }
    .phone::before { background: #2B3038; }
  `, `<div id="canvas">
    <div class="pc">${browser(byId[c.pc], 820)}</div>
    <div class="sp">${phone(byId[c.sp], 250)}</div>
    <div class="copy w8">${copy(c.main, true)}</div>
    <div class="meta"><div class="sub w6">${sub2(cfg.sub)}</div>
      <span class="tag hot w6">${esc(cfg.badge)}</span></div>
  </div>`);
}

function coverC(cfg, byId) {
  const c = cfg.C;
  const apps = c.apps.map((id) => byId[id]).filter(Boolean);
  return page(`
    #canvas { height: 670px; }
    .wall { position: absolute; left: 600px; top: -70px; width: 900px; display: grid; grid-template-columns: 420px 420px; gap: 30px;
      transform: rotate(-7deg); transform-origin: 0 0; }
    .wall .col2 { margin-top: 0; }
    .fade { position: absolute; inset: 0; background: linear-gradient(90deg, var(--paper) 0, var(--paper) 48%, rgba(244,241,234,0) 64%); }
    .copy { position: absolute; left: 64px; top: 70px; font-size: 92px; line-height: 1.2; }
    .copy .ln { display: block; white-space: nowrap; }
    .copy .n { font-size: 190px; line-height: .9; color: var(--accent); margin-right: 4px; }
    .copy .l1 { display: flex; align-items: baseline; }
    .meta { position: absolute; left: 64px; top: 396px; width: 620px; }
    .sub { font-size: 40px; line-height: 1.4; }
    .tag.hot { margin-top: 24px; height: 68px; border-radius: 34px; font-size: 38px; padding: 0 30px; }
  `, `<div id="canvas">
    <div class="wall">${apps.map((a) => browser(a, 420, { label: false })).join('')}</div>
    <div class="fade"></div>
    <div class="copy w8"><span class="ln l1"><span class="num n">20</span>本、全部</span><span class="ln">AIに作らせた。</span></div>
    <div class="meta"><div class="sub w6">${sub2(cfg.sub)}</div>
      <span class="tag hot w6">${esc(cfg.badge)}</span></div>
  </div>`);
}

module.exports = { coverA, coverB, coverC };
