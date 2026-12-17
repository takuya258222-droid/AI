// 外注相場の横棒（幅）グラフ。対数目盛り。ラベルは棒のすぐ横に置く
const { esc, page } = require('./parts');

function chart(c) {
  const ticks = [10, 100, 1000];      // ラベルつきの目盛り（10倍ごと）
  const minor = [5, 50, 500];          // 補助線だけ
  return page(`
    #canvas { padding: 56px 56px 52px; }
    h1 { font-size: 46px; line-height: 1.3; font-weight: 400; }
    h1::before { content: ""; display: block; width: 72px; height: 8px; background: var(--accent); margin-bottom: 24px; }
    .lead { font-size: 28px; color: var(--ink-2); margin-top: 10px; }
    .plot { position: relative; margin-top: 36px; }
    .row { display: flex; align-items: center; height: 72px; border-top: 1px solid var(--line); }
    .row:last-of-type { border-bottom: 1px solid var(--line); }
    .lab { width: 336px; flex: none; font-size: 28px; white-space: nowrap; }
    .row.key .lab { }
    .track { position: relative; flex: 1; height: 100%; }
    .bar { position: absolute; top: 50%; height: 24px; margin-top: -12px; border-radius: 4px; background: var(--ink-2); }
    .bar.open { border-radius: 4px 0 0 4px; }
    .bar.open::after { content: ""; position: absolute; left: 100%; top: -6px; border: 18px solid transparent; border-left: 22px solid var(--ink-2); border-right: 0; }
    .dot { position: absolute; top: 50%; width: 26px; height: 26px; margin: -13px 0 0 -13px; border-radius: 50%; background: var(--accent); box-shadow: 0 0 0 3px var(--paper); }
    .dot.ring { background: var(--paper); border: 6px solid var(--accent); }
    .val { position: absolute; top: 50%; transform: translateY(-50%); font-size: 28px; white-space: nowrap; line-height: 1; background: var(--paper); padding: 8px 6px; }
    .grid i { position: absolute; top: 0; bottom: 0; width: 0; border-left: 2px solid #D8D3C8; }
    .grid i.minor { border-left: 2px dotted #D8D3C8; }
    .axis { position: relative; height: 44px; margin-left: 336px; }
    .axis span { position: absolute; top: 10px; transform: translateX(-50%); font-size: 28px; color: var(--ink-2); white-space: nowrap; }
    .grid { position: absolute; left: 336px; right: 0; top: 0; bottom: 44px; }
    .foot { margin-top: 28px; font-size: 28px; line-height: 1.55; color: var(--ink-2); }
    .foot .note { color: var(--ink); }
    .foot .src { margin-top: 12px; }
    .legend { display: inline-flex; align-items: center; gap: 10px; margin-right: 28px; }
    .legend .dot { position: static; margin: 0; flex: none; box-shadow: none; }
    .legend .bar { position: static; margin: 0; width: 56px; flex: none; }
    .legendrow { margin-top: 20px; font-size: 28px; color: var(--ink-2); display: flex; flex-wrap: wrap; align-items: center; }
  `, `<div id="canvas">
    <h1 class="w8">${esc(c.title)}</h1>
    <div class="legendrow"><span class="legend"><span class="bar"></span>相場の幅</span>
      <span class="legend"><span class="dot"></span>中央値・目安の額</span><span class="legend"><span class="dot ring"></span>平均</span></div>
    <div class="plot">
      <div class="grid">${ticks.map((t) => `<i data-v="${t}"></i>`).join('')}${minor.map((t) => `<i class="minor" data-v="${t}"></i>`).join('')}</div>
      ${c.rows.map((r) => `<div class="row${r.key ? ' key' : ''}"><div class="lab${r.key ? ' w6' : ''}">${esc(r.label)}</div>
        <div class="track" data-row='${JSON.stringify({ lo: r.lo, hi: r.hi, open: !!r.open, dots: r.dots || [], text: r.text })}'></div></div>`).join('')}
      <div class="axis">${ticks.map((t) => `<span data-v="${t}">${t}万円</span>`).join('')}</div>
    </div>
    <div class="foot"><div class="note">※ ${esc(c.note)}。</div>
      <div>※ 横の目盛りは対数です（実線1本ごとに10倍）。</div>
      <div class="src">出典：${esc(c.sources)}</div></div>
  </div>
  <script>
    const MIN = 3.6, MAX = 1500;
    const W = document.querySelector('.track').clientWidth;
    const x = (v) => (Math.log10(v) - Math.log10(MIN)) / (Math.log10(MAX) - Math.log10(MIN)) * W;
    document.querySelectorAll('[data-v]').forEach((e) => { e.style.left = x(+e.dataset.v) + 'px'; });
    document.querySelectorAll('.track').forEach((t) => {
      const r = JSON.parse(t.dataset.row);
      let left, right;
      if (r.lo != null) {
        const b = document.createElement('div'); b.className = 'bar' + (r.open ? ' open' : '');
        left = x(r.lo); right = x(r.hi);
        b.style.left = left + 'px'; b.style.width = Math.max(right - left, 8) + 'px'; t.appendChild(b);
        if (r.open) right += 24;
      }
      r.dots.forEach((v, i) => {
        const d = document.createElement('div'); d.className = 'dot' + (i === 1 ? ' ring' : ''); d.style.left = x(v) + 'px'; t.appendChild(d);
        left = left == null ? x(v) - 13 : Math.min(left, x(v) - 13); right = right == null ? x(v) + 13 : Math.max(right, x(v) + 13);
      });
      const v = document.createElement('div'); v.className = 'val'; v.textContent = r.text; t.appendChild(v);
            const w2 = v.offsetWidth, gap2 = 8;
      v.style.left = (right + gap2 + w2 <= W ? right + gap2 : left - gap2 - w2) + 'px';
    });
  </script>`);
}
module.exports = { chart };
