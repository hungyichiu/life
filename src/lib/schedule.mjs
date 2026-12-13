// 排程發文：frontmatter 的 publish_at 一律當台灣時間（UTC+8）
// 可寫 2026-12-20、2026-12-20 08:00、2026-12-20T08:00（Obsidian 日期時間欄位的格式）
// YAML 會把沒有時區的日期時間當 UTC 解析成 Date，這裡把那組數字當台灣時間重新換算

const TAIPEI_OFFSET_MS = 8 * 60 * 60 * 1000;

/** 解析 publish_at，回傳真正的時間點；看不懂就回傳 undefined */
export function parsePublishAt(value) {
  if (value == null || value === '') return undefined;
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return undefined;
    // YAML 解析出的 Date：數字是台灣時間，被當成 UTC 了
    return new Date(value.getTime() - TAIPEI_OFFSET_MS);
  }
  const m = String(value)
    .trim()
    .match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/);
  if (!m) return undefined;
  const [, y, mo, d, h = '0', mi = '0', s = '0'] = m;
  return new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi, +s) - TAIPEI_OFFSET_MS);
}

/** 該時間點在台灣是哪一天，用 UTC 午夜表示（和 created 的慣例一致） */
export function taipeiDay(date) {
  const t = new Date(date.getTime() + TAIPEI_OFFSET_MS);
  return new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()));
}

/** 從整份 md 的 frontmatter 讀出 publish_at（給排程檢查用，不必載入 Astro） */
export function publishAtOf(markdown) {
  const fm = markdown.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!fm) return undefined;
  const line = fm[1].match(/^publish_at:\s*["']?([^"'\r\n#]*?)["']?\s*(?:#.*)?$/m);
  return line ? parsePublishAt(line[1]) : undefined;
}
