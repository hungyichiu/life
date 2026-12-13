// 排程發文檢查：列出 publish_at 落在 (--since, 現在] 之間的文章
// 有的話輸出 due=true 給 GitHub Actions，由 workflow 觸發重新部署
// 用法：node scripts/schedule/due.mjs --since 2026-12-13T20:00:00Z [--dir content]
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { publishAtOf } from '../../src/lib/schedule.mjs';

const { values } = parseArgs({ options: { since: { type: 'string' }, dir: { type: 'string', default: 'content' } } });
const since = values.since ? new Date(values.since) : new Date(0);
if (Number.isNaN(since.getTime())) throw new Error(`--since 看不懂：${values.since}`);
const now = new Date();

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (e.name.startsWith('.') || e.name === '_assets') return [];
    const full = path.join(dir, e.name);
    return e.isDirectory() ? walk(full) : e.name.endsWith('.md') ? [full] : [];
  });

const due = [];
const later = [];
for (const file of walk(values.dir)) {
  const at = publishAtOf(fs.readFileSync(file, 'utf8'));
  if (!at) continue;
  if (at > since && at <= now) due.push([file, at]);
  else if (at > now) later.push([file, at]);
}

const show = (at) => new Date(at.getTime() + 8 * 3600e3).toISOString().slice(0, 16).replace('T', ' ');
for (const [f, at] of due) console.log(`到點：${f}（${show(at)}）`);
for (const [f, at] of later) console.log(`排隊中：${f}（${show(at)}）`);
if (!due.length) console.log('這次沒有到點的文章');
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `due=${due.length > 0}\n`);
