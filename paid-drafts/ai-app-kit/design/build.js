#!/usr/bin/env node
// 画像一式を作り直す。  node design/build.js            … 撮影＋書き出し
//                       node design/build.js render     … 書き出しだけ（撮影ずみの画面を使う）
//                       node design/build.js capture    … 撮影だけ
//                       node design/build.js render --only=cover,chart   … 一部だけ
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const cfg = require('./config');
const { capture } = require('./capture');
const { hasShot } = require('./templates/parts');

const OUT = path.join(cfg.ROOT, 'images');
const TMP = path.join(__dirname, '.build');
const args = process.argv.slice(2);
const mode = args.find((a) => !a.startsWith('--')) || 'all';
const only = (args.find((a) => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
const want = (k) => !only.length || only.includes(k);

async function render(browser, name, html) {
  const file = path.join(TMP, name + '.html');
  fs.writeFileSync(file, html);
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.goto('file://' + file);
  await page.waitForLoadState('load');
  // はみ出しの検査：文字が枠から出ていたら知らせる
  const clipped = await page.evaluate(() => {
    const c = document.getElementById('canvas').getBoundingClientRect();
    const out = [];
    document.querySelectorAll('#canvas *').forEach((e) => {
      if (e.closest('.browser') || !e.childNodes.length || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) return;
      const r = e.getBoundingClientRect();
      if (r.right > c.right - 8 || r.left < c.left + 8 || r.bottom > c.bottom - 8 || r.top < c.top + 4 || e.scrollWidth > e.clientWidth + 1) out.push(e.textContent.trim().slice(0, 16));
    });
    return out;
  });
  if (clipped.length) console.log(`  ! ${name}: 文字が端に近い／はみ出し → ${clipped.join(' | ')}`);
  await page.locator('#canvas').screenshot({ path: path.join(OUT, name + '.png') });
  await ctx.close();
  console.log('  書き出し ' + name + '.png');
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  fs.mkdirSync(TMP, { recursive: true });
  const browser = await chromium.launch({ args: ['--lang=ja-JP'] }); // 日付欄を日本式で出すため
  if (mode === 'all' || mode === 'capture') { console.log('画面を撮影'); await capture(browser); }
  if (mode === 'all' || mode === 'render') {
    console.log('画像を書き出し');
    const T = {
      ...require('./templates/cover'), ...require('./templates/gallery'), ...require('./templates/card'),
      ...require('./templates/chart'), ...require('./templates/diagrams'), ...require('./templates/banner'),
    };
    const apps = cfg.APPS.filter((a) => hasShot(a.id));
    const extras = cfg.EXTRAS.filter((a) => hasShot(a.id));
    const byId = Object.fromEntries([...apps, ...extras].map((a) => [a.id, a]));
    const jobs = [];
    if (want('cover')) {
      jobs.push(['cover_A', T.coverA(cfg.COVER, byId)], ['cover_B', T.coverB(cfg.COVER, byId)], ['cover_C', T.coverC(cfg.COVER, byId)]);
    }
    if (want('gallery')) {
      const main = apps.filter((a) => Number(a.id) <= 10);
      if (main.length === 10) jobs.push(['gallery_10', T.gallery(main, { cols: 3, titleInGrid: true })]);
      if (apps.length === 20) jobs.push(['gallery_20', T.gallery(apps, { cols: 4 })]);
      else console.log(`  gallery_20 は見送り（撮影ずみ ${apps.length}/20 本）`);
    }
    if (want('card')) for (const a of apps) jobs.push([`card_${a.id}_${a.file.replace(/^\d+_|\.html$/g, '')}`, T.card(a)]);
    if (want('card')) for (const a of extras.filter((x) => !x.figureOnly)) jobs.push([a.out, T.card({ ...a, hideFile: a.id.startsWith('set') })]);
    if (want('chart')) jobs.push(['chart_outsourcing_cost', T.chart(cfg.COSTS)]);
    if (want('diagram')) jobs.push(['diagram_3steps', T.steps(byId['01'] || apps[0])], ['diagram_fill_in', T.fillIn()],
      ['diagram_3rounds', T.rounds(cfg.ROUNDS, byId)], ['addons_14', T.addons(cfg.ADDONS)], ['contents', T.contents(cfg.CONTENTS)]);
    if (want('banner')) cfg.CHAPTERS.forEach((ch, i) => jobs.push([`banner_${String(i + 1).padStart(2, '0')}`, T.banner(ch, i, cfg.CHAPTERS.length)]));
    for (const [name, html] of jobs) await render(browser, name, html);
  }
  await browser.close();
})().catch((e) => { console.error(e); process.exit(1); });
