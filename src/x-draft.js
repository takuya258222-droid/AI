// x-draft.js — after a post is published, write an X post draft for it to the top of data/x-drafts.md.
// Usage: node src/x-draft.js <article.json> <note URL>
// The post has no URL (posts with a link reach fewer people on X); the URL goes in a reply.
// Only sentences already in the article are used (the bold lines and the title), so no new claims appear.
const fs = require('fs');
const path = require('path');
const [, , artPath, url] = process.argv;
if (!artPath || !url) { console.error('Usage: node src/x-draft.js <article.json> <note URL>'); process.exit(1); }
const art = JSON.parse(fs.readFileSync(artPath, 'utf8'));
const strip = s => s.replace(/\[\[(?:NOTE|LINK):[^|\]]+\|([^\]]+)\]\]/g, '$1').replace(/\[\[PR(:\d+)?\]\]/g, '').replace(/\*\*/g, '').trim();
const bold = [...String(art.body || '').matchAll(/\*\*([^*]+)\*\*/g)].map(m => strip(m[1])).filter(s => !/有料note|紹介|できません。$/.test(s));
// X counts a Japanese character as 2 of 280, so about 140 characters
const LIMIT = 138;
const lines = [art.title.replace(/｜.*/, '')];
for (const b of bold) { if ([...lines, b].join('\n\n').length > LIMIT) break; lines.push(b); }
const post = lines.join('\n\n');
const reply = `記事はこちら（無料）\n${url}`;
const file = path.join(__dirname, '../data/x-drafts.md');
const head = '# X 投稿の下書き（新しい順）\n\n記事の公開ごとに src/x-draft.js が追加する。本文にURLは入れず、URLはリプ欄に置く。docs/x-launch-kit.md 参照。\n\n';
const old = fs.existsSync(file) ? fs.readFileSync(file, 'utf8').replace(head, '') : '';
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const entry = `## ${today}　${art.title}\n\n**投稿（${post.length}字）**\n\`\`\`\n${post}\n\`\`\`\n\n**リプ欄**\n\`\`\`\n${reply}\n\`\`\`\n\n画像：images/sec${art.id}_1.png\n\n`;
fs.writeFileSync(file, head + entry + old);
console.log(`x-draft: ${post.length} chars → data/x-drafts.md\n${post}`);
