// 從 Gmail 週報來源（Apps Script 網頁應用程式）抓新信，轉成 weekly/<主題>/<日期>.md
// 用法：WEEKLY_FEED_URL=... node scripts/weekly/fetch.mjs [--days 30] [--file feed.json]
import fs from 'node:fs';
import path from 'node:path';
import { convert } from './convert.mjs';

const args = process.argv.slice(2);
const opt = (name) => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : undefined; };
const OUT = 'weekly';
// 從這天（台灣日期）起寄出的週報才上稿；更早的不補（Chris 2026-12-04 決定）
const SINCE = opt('--since') ?? '2026-12-04';

let feed;
if (opt('--file')) {
  feed = JSON.parse(fs.readFileSync(opt('--file'), 'utf8'));
} else {
  const base = process.env.WEEKLY_FEED_URL;
  if (!base) throw new Error('沒有設定 WEEKLY_FEED_URL');
  const u = new URL(base);
  u.searchParams.set('days', opt('--days') ?? '30');
  const res = await fetch(u, { redirect: 'follow' });
  if (!res.ok) throw new Error(`週報來源回應 ${res.status}`);
  const text = await res.text();
  try { feed = JSON.parse(text); } catch { throw new Error(`週報來源不是 JSON：${text.slice(0, 200)}`); }
}

// 已經上稿過的信（用 Gmail 訊息 id 判斷）
const seen = new Set();
const walk = (dir) => fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
  d.isDirectory() ? walk(path.join(dir, d.name)) : d.name.endsWith('.md') ? [path.join(dir, d.name)] : []) : [];
for (const f of walk(OUT)) {
  const id = fs.readFileSync(f, 'utf8').match(/^source_id:\s*"?([^"\n]+)"?/m)?.[1];
  if (id) seen.add(id);
}

let added = 0;
for (const mail of (feed.items ?? []).sort((a, b) => a.date.localeCompare(b.date))) {
  if (seen.has(mail.id)) continue;
  const post = convert(mail);
  if (post.date < SINCE) continue;
  let file = path.join(OUT, post.path);
  for (let n = 2; fs.existsSync(file); n++) file = path.join(OUT, post.path.replace(/\.md$/, `-${n}.md`));
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, post.markdown);
  seen.add(mail.id);
  added++;
  console.log(`+ ${file}  ${mail.subject}`);
}
console.log(`新增 ${added} 篇週報`);
