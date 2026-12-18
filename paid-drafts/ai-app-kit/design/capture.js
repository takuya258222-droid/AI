// 実アプリを開き、サンプルデータを入れて、見せたい画面を撮る。アプリのHTMLは書き換えない。
const fs = require('fs');
const path = require('path');
const { ROOT, APPS, EXTRAS } = require('./config');
const srcOf = (a) => path.join(ROOT, a.path || path.join(a.dir, a.file));

const OUT = path.join(__dirname, 'screens');
const VIEW = { pc: { width: 1200, height: 750 }, sp: { width: 390, height: 780 } };
const CLOCK = '2026-12-17T12:00:00+09:00'; // 木曜の昼。アプリごとに変えるときは config の clock
const SAMPLE_TABS = ['バックアップ', 'データ', '数字とデータ', '設定', 'データ管理', 'その他'];

const exact = (t) => new RegExp('^\\s*' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*$');

async function clickSample(page) {
  const btn = page.locator('button:has-text("サンプルデータを入れる"), button:has-text("サンプルを入れる")').first();
  if (!(await btn.isVisible().catch(() => false))) {
    for (const t of SAMPLE_TABS) {
      const tab = page.locator('button, [role=tab], a', { hasText: exact(t) }).first();
      if (await tab.isVisible().catch(() => false)) {
        await tab.click();
        await page.waitForTimeout(150);
        if (await btn.isVisible().catch(() => false)) break;
      }
    }
  }
  if (!(await btn.isVisible().catch(() => false))) return false;
  await btn.click();
  await page.waitForTimeout(300);
  return true;
}

async function runSteps(page, steps) {
  for (const s of steps || []) {
    if (s.tab) await page.locator('button, [role=tab], a', { hasText: exact(s.tab) }).first().click();
    else if (s.click) await page.locator(s.click).first().click();
    else if (s.fill) await page.locator(s.fill[0]).first().fill(s.fill[1]);
    else if (s.scrollTo) await page.locator(s.scrollTo).first().evaluate((e) => e.scrollIntoView({ block: 'start' }));
    else if (s.at) await page.evaluate((t) => {
      const h = [...document.querySelectorAll('h2,h3,h4')].find((e) => e.offsetHeight && e.textContent.includes(t));
      if (h) window.scrollTo(0, h.getBoundingClientRect().top + window.scrollY - 14);
    }, s.at);
    else if (s.wait) await page.waitForTimeout(s.wait);
    await page.waitForTimeout(150);
  }
}

async function captureOne(browser, app, kind) {
  const src = srcOf(app);
  const ctx = await browser.newContext({
    viewport: (kind === 'pc' && app.pcView) || VIEW[kind], deviceScaleFactor: 2, locale: 'ja-JP', timezoneId: 'Asia/Tokyo',
    isMobile: kind === 'sp', hasTouch: kind === 'sp',
  });
  const page = await ctx.newPage();
  page.on('dialog', (d) => d.accept());
  const notes = [];
  try {
    // 画面内の「今日」を固定する（いつ撮り直しても同じ画面になる）
    await page.clock.install({ time: new Date(app.clock || CLOCK) });
    await page.goto('file://' + src);
    if (!app.noSample && !(await clickSample(page))) notes.push('サンプルボタンが見つからない');
    const steps = app[kind + 'Steps'] || app.steps;
    const scrollStep = (steps || []).some((s) => s.scrollTo || s.at);
    try { await runSteps(page, steps); } catch (e) { notes.push('操作に失敗: ' + e.message.split('\n')[0]); }
    if (!scrollStep) await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(2800); // 「入れました」の通知が消えるのを待つ
    await page.screenshot({ path: path.join(OUT, `${app.id}_${kind}.png`) });
  } finally { await ctx.close(); }
  return notes;
}

async function capture(browser) {
  fs.mkdirSync(OUT, { recursive: true });
  const ALL = [...APPS, ...EXTRAS];
  const present = ALL.filter((a) => fs.existsSync(srcOf(a)));
  const results = await Promise.all(present.map(async (app) => {
    const notes = [];
    for (const kind of ['pc', 'sp']) {
      try { notes.push(...(await captureOne(browser, app, kind)).map((n) => kind + ' ' + n)); }
      catch (e) { notes.push(kind + ' 失敗: ' + e.message.split('\n')[0]); }
    }
    return { id: app.id, name: app.name, notes };
  }));
  for (const r of results) console.log(`  撮影 ${r.id} ${r.name}${r.notes.length ? '  ! ' + r.notes.join(' / ') : ''}`);
  const missing = ALL.filter((a) => !present.includes(a)).map((a) => a.id);
  if (missing.length) console.log('  まだ無いアプリ: ' + missing.join(', '));
}

module.exports = { capture, OUT };
