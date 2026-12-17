const fs = require('fs');
const path = require('path');
const SCREENS = path.join(__dirname, '..', 'screens');
const css = fs.readFileSync(path.join(__dirname, 'base.css'), 'utf8');

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const shot = (id, kind) => 'file://' + path.join(SCREENS, `${id}_${kind}.png`);
const hasShot = (id) => fs.existsSync(path.join(SCREENS, `${id}_pc.png`)) && fs.existsSync(path.join(SCREENS, `${id}_sp.png`));

const page = (style, body) => `<!doctype html><html lang="ja"><head><meta charset="utf-8"><style>${css}\n${style}</style></head><body>${body}</body></html>`;

// ブラウザ枠。w は幅(px)。label を渡すとアドレス欄にファイル名を出す
const browser = (app, w, opt = {}) => `<div class="browser" style="--w:${w}px;${opt.style || ''}">
  <div class="bar"><i></i><i></i><i></i><b>${opt.label === false ? '' : esc(app.file)}</b></div>
  <img src="${shot(app.id, 'pc')}" alt=""></div>`;
const phone = (app, w, opt = {}) => `<div class="phone" style="--w:${w}px;${opt.style || ''}"><img src="${shot(app.id, 'sp')}" alt=""></div>`;

module.exports = { esc, shot, hasShot, page, browser, phone };
