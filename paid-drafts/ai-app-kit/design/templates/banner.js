// 章の見出しバナー 1280x320
const { esc, page } = require('./parts');

function banner(ch, i, total) {
  const no = String(i + 1).padStart(2, '0');
  return page(`
    #canvas { height: 320px; background: var(--ink); color: #fff; }
    .no { position: absolute; left: 56px; top: 50%; transform: translateY(-50%); font-size: 220px; line-height: 1; color: var(--accent); }
    .txt { position: absolute; left: 372px; right: 56px; top: 50%; transform: translateY(-50%); }
    .label { font-size: 30px; line-height: 1; color: #CFCAC0; display: flex; align-items: center; gap: 16px; }
    .label::after { content: ""; width: 56px; height: 2px; background: #6B7180; }
    .title { margin-top: 20px; font-size: 60px; line-height: 1.25; }
    .prog { position: absolute; left: 372px; bottom: 36px; display: flex; gap: 8px; }
    .prog i { width: 36px; height: 6px; border-radius: 3px; background: #3A404B; }
    .prog i.on { background: var(--accent); }
  `, `<div id="canvas"><div class="no num">${no}</div>
    <div class="txt"><div class="label">${esc(ch.label)}</div><div class="title w8">${esc(ch.title)}</div></div>
    <div class="prog">${Array.from({ length: total }, (_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div></div>`);
}
module.exports = { banner };
