// アプリ一覧。10本版は3列（見出しが2マス分）、20本版は4列（見出しは上）
const { esc, page, browser } = require('./parts');

function gallery(apps, opt = {}) {
  const cols = opt.cols || 3;
  const inline = opt.titleInGrid; // 見出しをグリッドの先頭2マスに置く
  const pad = 56, gap = cols === 3 ? 36 : 28;
  const cw = Math.floor((1280 - pad * 2 - gap * (cols - 1)) / cols);
  const cell = (a) => `<div class="cell">${browser(a, cw, { label: false })}
    <div class="name"><span class="num no">${a.id}</span><span class="w6">${esc(a.short || a.name)}</span></div></div>`;
  const title = `<div class="title${inline ? ' in' : ''}">
      <div class="q w8">こんなんが作れたら<br>どうしますか？</div>
      <div class="lead">この記事についてくる、<br>実際に動くアプリ<span class="num">${apps.length}</span>本です。</div></div>`;
  return page(`
    #canvas { padding: ${pad}px; }
    .grid { display: grid; grid-template-columns: repeat(${cols}, ${cw}px); gap: 44px ${gap}px; }
    .title.in { grid-column: span 2; display: flex; flex-direction: column; justify-content: center; padding-right: 24px; }
    .title:not(.in) { margin-bottom: 52px; display: flex; align-items: flex-end; justify-content: space-between; }
    .q { font-size: ${inline ? 64 : 68}px; line-height: 1.25; }
    .q::before { content: ""; display: block; width: 72px; height: 8px; background: var(--accent); margin-bottom: 28px; }
    .lead { font-size: 30px; color: var(--ink-2); margin-top: ${inline ? 20 : 0}px; line-height: 1.5; ${inline ? '' : 'text-align: right;'} }
    .lead .num { font-size: 36px; color: var(--ink); margin: 0 4px; }
    .lead br { ${inline ? 'display: none;' : ''} }
    .name { margin-top: 16px; display: flex; align-items: baseline; gap: 12px; font-size: ${cols === 3 ? 30 : 28}px; line-height: 1.3; white-space: nowrap; }
    .no { color: var(--accent-ink); font-size: ${cols === 3 ? 30 : 28}px; }
    .browser { box-shadow: 0 1px 4px rgba(20,23,28,.06), 0 12px 28px rgba(20,23,28,.12); }
  `, `<div id="canvas">${inline ? '' : title}<div class="grid">${inline ? title : ''}${apps.map(cell).join('')}</div></div>`);
}
module.exports = { gallery };
