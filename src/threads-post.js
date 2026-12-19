// threads-post.js — post to the owner's Threads account through the official Threads API.
// Usage:
//   node src/threads-post.js article <article.json> <note URL> [--dry]   post made from a published article
//   node src/threads-post.js text <file.txt> [<link URL>] [--dry]        post a prepared text (e.g. docs/threads-posts/NN.txt)
//   node src/threads-post.js check                                       token works? prints the account name
// The access token is NOT read here: the session's network proxy adds it as "Authorization: Bearer …" to
// requests to graph.threads.com (saved once with request_credential; see docs/threads-setup.md).
// Flow (Meta docs, docs/threads/posts): POST /v1.0/{user-id}/threads (media_type=TEXT, text, link_attachment)
// → wait ~30 s → POST /v1.0/{user-id}/threads_publish (creation_id). Text ≤ 500 characters, ≤ 5 links.
// Every post is logged to data/threads-log.json; an article is never posted twice.
const fs = require('fs');
const path = require('path');
// Node's fetch uses the session proxy (which adds the token) only with NODE_USE_ENV_PROXY=1: re-run ourselves with it.
if (!process.env.NODE_USE_ENV_PROXY && process.env.HTTPS_PROXY) {
  const r = require('child_process').spawnSync(process.execPath, ['--no-warnings', ...process.argv.slice(1)], { stdio: 'inherit', env: { ...process.env, NODE_USE_ENV_PROXY: '1' } });
  process.exit(r.status ?? 1);
}
const API = 'https://graph.threads.com/v1.0';
const LOG = path.join(__dirname, '../data/threads-log.json');
const args = process.argv.slice(2);
const dry = args.includes('--dry');
const [mode, a1, a2] = args.filter(x => x !== '--dry');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const die = (m, c = 1) => { console.error(m); process.exit(c); };

async function call(method, url, params) {
  const body = params ? new URLSearchParams(params) : undefined;
  const r = await fetch(url, { method, body, headers: body ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {} });
  const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch (e) {}
  if (!r.ok) throw new Error(`${method} ${url.replace(/\?.*/, '')} → ${r.status} ${(j.error && (j.error.message + ' ' + (j.error.error_user_msg || ''))) || t.slice(0, 300)}`);
  return j;
}
const me = () => call('GET', `${API}/me?fields=id,username`);

// Text from an article: title, the bold lines (sentences already in the article), then the link.
function fromArticle(art, url) {
  const strip = s => s.replace(/\[\[(?:NOTE|LINK):[^|\]]+\|([^\]]+)\]\]/g, '$1').replace(/\[\[PR(:\d+)?\]\]/g, '').replace(/\*\*/g, '').trim();
  const bold = [...String(art.body || '').matchAll(/\*\*([^*]+)\*\*/g)].map(m => strip(m[1])).filter(s => !/有料note|紹介|できません。$/.test(s));
  const tail = `\n\n▶ 記事（無料）\n${url}`;
  const lines = [art.title];
  for (const b of bold) { if ((lines.concat(b).join('\n\n') + tail).length > 480) break; lines.push(b); }
  return lines.join('\n\n') + tail;
}

function check(text) {
  if ([...text].length > 500) die(`text is ${[...text].length} characters (Threads allows 500)`);
  const links = new Set(text.match(/https?:\/\/\S+/g) || []);
  if (links.size > 5) die(`text has ${links.size} links (Threads allows 5)`);
  if (/今だけ|先着|必ず作れる|絶対/.test(text)) die('text contains a pushy or absolute phrase — fix it first');
}

(async () => {
  const log = fs.existsSync(LOG) ? JSON.parse(fs.readFileSync(LOG, 'utf8')) : [];
  if (mode === 'check') { const u = await me(); console.log(`token OK: @${u.username} (id ${u.id})`); return; }
  let text, link, ref;
  if (mode === 'article') {
    if (!a1 || !a2) die('Usage: node src/threads-post.js article <article.json> <note URL> [--dry]');
    const art = JSON.parse(fs.readFileSync(a1, 'utf8'));
    text = fromArticle(art, a2); link = a2; ref = a2;
  } else if (mode === 'text') {
    if (!a1) die('Usage: node src/threads-post.js text <file.txt> [<link URL>] [--dry]');
    text = fs.readFileSync(a1, 'utf8').trim(); link = a2 || null; ref = path.basename(a1);
  } else die('mode must be article, text or check');
  check(text);
  if (log.some(e => e.ref === ref && e.id)) { console.log(`already posted: ${ref} — skipped`); return; }
  console.log(`--- Threads post (${[...text].length} characters) ---\n${text}\n---`);
  if (dry) { console.log('DRY RUN: nothing was sent.'); return; }

  const u = await me();
  const params = { media_type: 'TEXT', text };
  if (link) params.link_attachment = link;
  const c = await call('POST', `${API}/${u.id}/threads`, params);
  await sleep(30000);
  let pub, lastErr;
  for (let i = 0; i < 4 && !pub; i++) {
    try { pub = await call('POST', `${API}/${u.id}/threads_publish`, { creation_id: c.id }); }
    catch (e) { lastErr = e; await sleep(15000); }
  }
  if (!pub) throw lastErr;
  let permalink = '';
  try { permalink = (await call('GET', `${API}/${pub.id}?fields=permalink`)).permalink || ''; } catch (e) {}
  log.unshift({ date: new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 16).replace('T', ' '), ref, id: pub.id, permalink, chars: [...text].length });
  fs.writeFileSync(LOG, JSON.stringify(log, null, 2) + '\n');
  console.log(`POSTED to @${u.username}: ${permalink || pub.id}`);
})().catch(e => die(String(e.message || e), 2));
