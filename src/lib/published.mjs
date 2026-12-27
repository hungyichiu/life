// 文章的發布時間（台灣時間）：只顯示查得到的真實時間，查不到就只顯示日期
// 來源依序：publish_at 有寫時刻 → created 有寫時刻 → 文章第一次合併進 main 的時間（同一天才算）
import { execFileSync } from 'node:child_process';
import { taipeiDay } from './schedule.mjs';

const TAIPEI_OFFSET_MS = 8 * 60 * 60 * 1000;

/** frontmatter 的日期欄位有沒有寫到時刻（YAML 把只有日期的值解析成 UTC 午夜） */
export function hasClock(value) {
  if (value instanceof Date) return value.getUTCHours() + value.getUTCMinutes() + value.getUTCSeconds() > 0;
  return /[ T]\d{1,2}:\d{2}/.test(String(value ?? ''));
}

/** 解析 `git log --first-parent --diff-filter=A --name-only --format=@%cI` 的輸出：檔案 → 第一次加進來的時間 */
export function parseAddedLog(text) {
  const added = new Map();
  let at;
  for (const line of text.split('\n')) {
    if (line.startsWith('@')) at = new Date(line.slice(1));
    else if (line && at) added.set(line, at); // log 是新到舊，留下最後（最早）那筆
  }
  return added;
}

let cache;
/** 每個檔案第一次進 main 的時間；沒有 git 或歷史不完整時回傳空的 */
export function gitAddedTimes() {
  if (cache) return cache;
  try {
    const out = execFileSync('git', ['log', '--first-parent', '--diff-filter=A', '--name-only', '--format=@%cI', 'HEAD'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      maxBuffer: 64 * 1024 * 1024,
    });
    cache = parseAddedLog(out);
  } catch {
    cache = new Map();
  }
  return cache;
}

/** 上稿時間：和文章日期（台灣的那一天）同一天才採用，避免整批搬家那天的時間被當成發布時間 */
export function addedTimeFor(filePath, created, added = gitAddedTimes()) {
  if (!filePath) return undefined;
  const at = added.get(filePath.replace(/\\/g, '/').replace(/^\.\//, ''));
  return at && taipeiDay(at).getTime() === created.getTime() ? at : undefined;
}

/** 台灣時間的時:分，例如 09:05 */
export function taipeiClock(date) {
  const t = new Date(date.getTime() + TAIPEI_OFFSET_MS);
  return `${String(t.getUTCHours()).padStart(2, '0')}:${String(t.getUTCMinutes()).padStart(2, '0')}`;
}
