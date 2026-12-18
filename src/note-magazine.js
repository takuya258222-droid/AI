// note-magazine.js — on note's publish settings screen (editor.note.com/notes/<key>/publish/), press 追加 in
// 「記事の追加」→ マガジン for the magazine whose `series` list (series-config.json → magazines) holds the
// article's series (or whose key in that object equals the given name, e.g. "ai-app"). Never throws: a failure here must not block publishing.
// Returns a short status string (also logged).
const sleep = ms => new Promise(r => setTimeout(r, ms));

function magazineFor(config, series) {
  const mags = config.magazines || {};
  return mags[series] || Object.values(mags).find(m => (m.series || []).includes(series)) || null;
}

async function addToMagazine(page, config, series, { dry = false } = {}) {
  const mag = magazineFor(config, series);
  if (!mag) { console.log(`Magazine: none configured for series "${series || '-'}"`); return 'none'; }
  try {
    const tab = page.locator('button[role="checkbox"]').filter({ hasText: /^マガジン$/ }).first();
    if (await tab.count() && (await tab.getAttribute('aria-checked')) !== 'true') { await tab.click(); await sleep(1000); }
    // row = the nearest block around the magazine's exact name that holds a button
    const name = page.getByText(mag.name, { exact: true }).first();
    await name.waitFor({ timeout: 10000 }).catch(() => {});
    if (!(await name.count())) { console.log(`Magazine: "${mag.name}" not listed on the publish screen — skipped`); return 'not-listed'; }
    const btn = name.locator('xpath=ancestor::div[.//button][1]').locator('button').first();
    const label = (await btn.innerText()).trim();
    if (label !== '追加') { console.log(`Magazine: "${mag.name}" button says "${label}" — already added?`); return 'already'; }
    if (dry) { console.log(`Magazine: would press 追加 for "${mag.name}" (dry)`); return 'dry'; }
    await btn.scrollIntoViewIfNeeded(); await btn.click(); await sleep(1500);
    const after = (await btn.innerText().catch(() => '?')).trim();
    console.log(`Magazine: pressed 追加 for "${mag.name}" (button now "${after}")`);
    return after === '追加' ? 'unchanged' : 'added';
  } catch (e) {
    console.warn(`Magazine: step failed, publishing anyway — ${e.message.split('\n')[0].slice(0, 120)}`);
    return 'error';
  }
}

module.exports = { addToMagazine, magazineFor };
