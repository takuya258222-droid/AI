// アプリ紹介カード（全アプリ共通の型）
const { esc, page, browser, phone } = require('./parts');

function card(a) {
  return page(`
    #canvas { padding: 56px 56px 64px; }
    .head { display: flex; align-items: flex-start; gap: 28px; }
    .no { font-size: 96px; line-height: 1; color: var(--accent); margin-top: 2px; }
    .no.jp { font-family: inherit; font-weight: 700; font-size: 40px; line-height: 1; letter-spacing: 0; color: #fff; background: var(--accent); border-radius: 12px; padding: 18px 16px; margin-top: 6px; }
    .name { font-size: 56px; line-height: 1.2; }
    .can { margin-top: 12px; font-size: 32px; line-height: 1.45; color: var(--ink-2); display: flex; gap: 16px; align-items: baseline; }
    .can em { font-style: normal; flex: none; font-size: 28px; color: var(--accent-ink); border: 2px solid currentColor; border-radius: 8px; padding: 2px 12px; line-height: 1.3; position: relative; top: -2px; }
    .tags { margin-top: 24px; display: flex; gap: 12px; }
    .stage { margin-top: 44px; display: flex; align-items: flex-end; justify-content: space-between; }
    .cap { margin-top: 20px; display: flex; justify-content: space-between; font-size: 28px; color: var(--ink-2); }
    .cap span:last-child { width: 264px; text-align: center; }
    .cap span:first-child { width: 864px; text-align: center; }
  `, `<div id="canvas">
    <div class="head"><div class="num no${/^[0-9A-Z]+$/.test(a.mark || a.id) ? '' : ' jp'}">${esc(a.mark || a.id)}</div>
      <div><div class="name w8">${esc(a.name)}</div>
        <div class="can"><em>できること</em><span>${esc(a.can)}</span></div></div></div>
    <div class="tags">${a.tags.map((t, i) => `<span class="tag${i === 0 ? ' solid' : ''}">${esc(t)}</span>`).join('')}</div>
    <div class="stage">${browser(a, 864, { label: a.hideFile ? false : undefined })}${phone(a, 264)}</div>
    <div class="cap"><span>パソコンの画面</span><span>スマホの画面</span></div>
  </div>`);
}
module.exports = { card };
