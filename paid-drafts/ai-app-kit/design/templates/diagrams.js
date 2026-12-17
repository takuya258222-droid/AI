// 図解2種：3ステップ／穴埋めの型
const { esc, page, browser, phone } = require('./parts');

function steps(app) {
  const S = [
    { t: '指示文を貼る', c: ['指示文をコピーして、', 'チャットAIに送る'] },
    { t: '出てきたものを保存', c: ['返ってきた中身を、', 'ファイルに保存する'] },
    { t: '開いて使う', c: ['ファイルを開くと、', 'アプリとして動く'] },
  ];
  const art = [
    `<div class="chat"><div class="msg"><i style="width:86%"></i><i style="width:100%"></i><i style="width:72%"></i><i style="width:92%"></i><i style="width:40%"></i></div>
       <div class="send"><span>指示文</span><b></b></div></div>`,
    `<div class="file"><div class="sheet"><u></u><i style="width:60%"></i><i style="width:84%"></i><i style="width:70%"></i><i style="width:78%"></i><i style="width:46%"></i></div>
       <div class="fname">${esc(app ? app.file.replace(/^\d+_/, '') : 'アプリ.html')}</div></div>`,
    app ? `<div class="use">${browser(app, 300, { label: false })}<div class="ph">${phone(app, 84)}</div></div>` : '',
  ];
  return page(`
    #canvas { padding: 56px; }
    h1 { font-size: 46px; font-weight: 400; line-height: 1.3; }
    h1::before { content: ""; display: block; width: 72px; height: 8px; background: var(--accent); margin-bottom: 24px; }
    .rowx { margin-top: 40px; display: grid; grid-template-columns: 1fr 44px 1fr 44px 1fr; align-items: stretch; }
    .step { background: var(--card); border-radius: 20px; padding: 32px 28px 32px; border: 1px solid var(--line); }
    .n { width: 64px; height: 64px; border-radius: 50%; background: var(--accent); color: #fff; font-size: 36px; display: flex; align-items: center; justify-content: center; }
    .art { height: 236px; display: flex; align-items: center; justify-content: center; margin: 4px 0 20px; }
    .t { font-size: 36px; line-height: 1.3; white-space: nowrap; }
    .c { margin-top: 12px; font-size: 28px; line-height: 1.5; color: var(--ink-2); }
    .arrow { display: flex; align-items: center; justify-content: center; }
    .arrow::before { content: ""; border: 14px solid transparent; border-left: 20px solid var(--ink); border-right: 0; }
    .chat { width: 290px; }
    .msg { background: var(--paper); border-radius: 16px 16px 16px 4px; padding: 20px; display: grid; gap: 12px; }
    .msg i, .sheet i { display: block; height: 8px; border-radius: 4px; background: #C3BDB0; }
    .send { margin-top: 14px; height: 56px; border: 2px solid var(--ink); border-radius: 28px; display: flex; align-items: center; justify-content: space-between; padding: 0 8px 0 22px; font-size: 28px; color: var(--ink-2); }
    .send b { width: 40px; height: 40px; border-radius: 50%; background: var(--accent); position: relative; }
    .send b::after { content: ""; position: absolute; left: 12px; top: 13px; width: 12px; height: 12px; border-top: 4px solid #fff; border-right: 4px solid #fff; transform: rotate(-45deg) translate(-1px, 3px); }
    .file { text-align: center; }
    .sheet { width: 150px; height: 180px; margin: 0 auto; background: var(--paper); border: 2px solid var(--ink); border-radius: 10px; padding: 44px 20px 0; display: grid; gap: 12px; align-content: start; position: relative; }
    .sheet u { position: absolute; right: -2px; top: -2px; width: 40px; height: 40px; background: var(--card); border-left: 2px solid var(--ink); border-bottom: 2px solid var(--ink); border-radius: 0 0 0 8px; }
    .fname { margin-top: 14px; font-size: 28px; line-height: 1; }
    .use { position: relative; width: 330px; height: 220px; }
    .use .browser { position: absolute; left: 0; top: 8px; box-shadow: 0 8px 24px rgba(20,23,28,.14); }
    .use .ph { position: absolute; right: 0; bottom: 0; }
    .use .phone { box-shadow: 0 8px 24px rgba(20,23,28,.2); }
  `, `<div id="canvas"><h1 class="w8">やることは、この3つだけ</h1>
    <div class="rowx">${S.map((s, i) => `<div class="step"><div class="n num">${i + 1}</div><div class="art">${art[i]}</div>
      <div class="t w8">${esc(s.t)}</div><div class="c">${s.c.map(esc).join('<br>')}</div></div>`).join('<div class="arrow"></div>')}</div></div>`);
}

function fillIn() {
  const B = [
    { k: '作るもの', d: '作りたいものを1行で', ex: '例：毎月の家計簿' },
    { k: '使う場面', d: '誰が、いつ、どんなときに使うか', ex: '例：夜、レシートを見ながら入力する' },
    { k: 'ほしい機能', d: '入力するもの、一覧、自動で出す計算', ex: '例：分類ごとの合計を出す' },
  ];
  return page(`
    #canvas { padding: 56px; }
    h1 { font-size: 46px; font-weight: 400; line-height: 1.3; }
    h1::before { content: ""; display: block; width: 72px; height: 8px; background: var(--accent); margin-bottom: 24px; }
    .lead { font-size: 28px; color: var(--ink-2); margin-top: 10px; }
    .wrap { margin-top: 40px; display: grid; grid-template-columns: 520px 1fr; gap: 56px; align-items: stretch; }
    .sheet { background: var(--card); border: 1px solid var(--line); border-radius: 20px; padding: 32px 32px 28px; box-shadow: var(--shadow); display: flex; flex-direction: column; }
    .sheet p { font-size: 28px; line-height: 1.5; }
    .hd { font-size: 28px; margin-top: 22px; color: var(--ink-2); }
    .blank { margin-top: 8px; height: 68px; border: 3px dashed var(--accent); background: var(--accent-tint); border-radius: 12px; display: flex; align-items: center; gap: 14px; padding: 0 16px; font-size: 28px; color: var(--accent-ink); }
    .blank.tall { height: 120px; align-items: flex-start; padding-top: 14px; }
    .n { width: 44px; height: 44px; flex: none; border-radius: 50%; background: var(--accent); color: #fff; font-size: 26px; display: flex; align-items: center; justify-content: center; }
    .fixed { margin-top: 10px; display: grid; gap: 12px; padding: 20px 16px; background: var(--paper); border-radius: 12px; }
    .fixed i { display: block; height: 8px; border-radius: 4px; background: #C3BDB0; }
    .items { display: flex; flex-direction: column; gap: 24px; justify-content: space-between; }
    .item { display: grid; grid-template-columns: 64px 1fr; gap: 20px; padding-bottom: 24px; border-bottom: 1px solid var(--line); }
    .item .n { width: 64px; height: 64px; font-size: 36px; }
    .k { font-size: 38px; line-height: 1.3; }
    .d { font-size: 28px; line-height: 1.5; margin-top: 6px; }
    .ex { font-size: 28px; line-height: 1.5; color: var(--ink-2); }
    .keep { font-size: 28px; line-height: 1.5; display: grid; grid-template-columns: 64px 1fr; gap: 20px; align-items: center; }
    .keep b { width: 64px; height: 12px; border-radius: 6px; background: #C3BDB0; }
  `, `<div id="canvas"><h1 class="w8">書きかえるのは、3か所だけ</h1>
    <div class="lead">「穴埋めの型」の空欄を自分のことばで埋めると、指示文になります。</div>
    <div class="wrap">
      <div class="sheet"><p>私の代わりに、下の内容で<br>アプリを作ってください。</p>
        <div class="hd"># 作るもの</div><div class="blank"><span class="n num">1</span><span>ここを書く</span></div>
        <div class="hd"># 使う場面</div><div class="blank"><span class="n num">2</span><span>ここを書く</span></div>
        <div class="hd"># ほしい機能</div><div class="blank tall"><span class="n num">3</span><span style="line-height:44px">ここを書く</span></div>
        <div class="hd"># 守ってほしい条件</div><div class="fixed"><i style="width:92%"></i><i style="width:100%"></i><i style="width:64%"></i></div>
      </div>
      <div class="items">${B.map((b, i) => `<div class="item"><span class="n num">${i + 1}</span><div><div class="k w8">${esc(b.k)}</div>
        <div class="d">${esc(b.d)}</div><div class="ex">${esc(b.ex)}</div></div></div>`).join('')}
        <div class="keep"><b></b><span>「守ってほしい条件」は毎回同じ</span></div></div>
    </div></div>`);
}
module.exports = { steps, fillIn };
