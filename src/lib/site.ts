import { getCollection, type CollectionEntry } from 'astro:content';
import { createMarkdownProcessor } from '@astrojs/markdown-remark';
import { markdownOptions } from './markdown-options.mjs';
import { addedTimeFor, taipeiClock } from './published.mjs';

export type Entry = CollectionEntry<'life'>;

export const SITE = {
  name: 'The Chris Daily',
  nameZh: '克里斯日報',
  description: '工作以外的記錄：讀過的書、想到的事、吃過喝過的店、玩過的東西、正在練的東西。',
  techSite: 'https://hungyichiu.github.io/abapnotes',
  // GoatCounter 瀏覽統計的 site code（https://<code>.goatcounter.com）
  goatcounter: 'hungyichiu',
};

// 讀者服務專線（右下角聊天框）。沒有 endpoint 就只用站內關鍵字回答，不接 AI；
// 在 repo 的 Actions Variables 設 CHAT_ENDPOINT（Cloudflare Worker 網址，見 worker/README.md）就改由 AI 回答，
// 連不上時自動退回關鍵字版。
export const CHAT = {
  endpoint: import.meta.env.PUBLIC_CHAT_ENDPOINT ?? '',
  // 讀者留言：Web3Forms 的 access key（repo Variables 設 WEB3FORMS_KEY）。這把 key 本來就放在網頁上用，不是密碼；
  // 沒設就不出現「留言給記者」。
  messageKey: import.meta.env.PUBLIC_WEB3FORMS_KEY ?? '',
};

export const SECTIONS = [
  { key: 'read', name: '讀書版', nav: '讀書' },
  { key: 'think', name: '胡思亂想版', nav: '胡思亂想' },
  { key: 'eat-drink', name: '吃喝版', nav: '吃喝' },
  { key: 'play', name: '玩樂版', nav: '玩樂' },
  { key: 'practice', name: '練功版', nav: '練功' },
] as const;

// 週報版（Gemini 每週晨報自動上稿），文章在 weekly collection，不進頭版和主 RSS
export const WEEKLY = {
  key: 'weekly',
  name: '週報版',
  nav: '週報',
  description: '每週請 Gemini 幫我蒐集六個我在意的主題，整理成新聞週報；信一寄到就自動上稿，沒有人工審稿。',
  // follow.it 訂閱表單的 action 網址（在 follow.it 匯入 weekly/rss.xml 後取得，填上即顯示 Email 訂閱框）
  subscribeAction: 'https://api.follow.it/subscription-form/ZTFMOFRib210Z0tMeTVjRVJSWHpIS1dobVVHaUFYNEJuS0xMQ1dkOEpHWVZpY0NIODNxQzFhSW0rajF4eStFWjVOZ0h2ZzhOL3EwTHh4aGVrSExnbTgvenV0b0lneFN0aEQ2ZTI3K01JTFlRUmxuYkhHU1AxQVFNSHFUU1FRRmV8TFd5VEkwcnBzM1pld3c0WEZ0akJSeGZpT29RVy9rZTNoeDNxdXFRekN5bz0=/8',
  topics: [
    { key: 'sap-coffee', name: 'SAP 與咖啡', day: '週一' },
    { key: 'travel-drinks', name: '旅遊節慶與酒類', day: '週二' },
    { key: 'style-tea', name: '穿搭與茶葉', day: '週三' },
    { key: 'food-ai', name: '美食與 AI', day: '週四' },
    { key: 'books-music', name: '書籍與音樂', day: '週五' },
    { key: 'invest-sports', name: '投資與體育', day: '週日' },
  ],
};
export type WeeklyEntry = CollectionEntry<'weekly'>;
export const weeklyTopic = (key: string) =>
  WEEKLY.topics.find((t) => t.key === key) ?? { key, name: key, day: '' };

/** 週報，新的在前 */
export async function getWeekly() {
  const all = await getCollection('weekly');
  return all.sort((a, b) => b.data.created.getTime() - a.data.created.getTime() || a.id.localeCompare(b.id));
}

export const MIN_FOR_WALL = 3; // 全站至少幾篇才出現剪報牆
export const MIN_FOR_SHELF = 3; // 至少幾本書才出現書架

export const url = (path = '') => `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${path}`;

const isIndex = (e: Entry) => /(^|[\\/])index\.md$/.test(e.filePath ?? '');
// 建置當下的時間；排程文章要等 publish_at 到了、下一次重建才會出現
const BUILT_AT = new Date();
const isLive = (e: Entry) =>
  e.data.publish && e.data.status !== 'draft' && (!e.data.publish_at || e.data.publish_at <= BUILT_AT);
const isEnglish = (e: Entry) => e.data.lang === 'en';

export const sectionOf = (e: Entry) => SECTIONS.find((s) => s.key === e.id.split('/')[0]);

/** 正式文章，新的在前（各分區的 index.md 不算） */
/** 新的在前；同一天的文章依發布時刻（有寫時刻或查得到 git 加入時間）排，晚發的在前，都沒有時刻才照檔名 */
function newestFirst(a: Entry, b: Entry) {
  return b.data.created.getTime() - a.data.created.getTime()
    || (publishedAt(b)?.getTime() ?? 0) - (publishedAt(a)?.getTime() ?? 0)
    || a.id.localeCompare(b.id);
}

export async function getArticles() {
  const all = await getCollection('life');
  return all
    .filter((e) => isLive(e) && !isIndex(e) && !isEnglish(e))
    .sort(newestFirst);
}

/** 英文版文章（<分版>/en/<檔名>.md）：不進頭版、分版列表、RSS，只從中文版的切換連結進去 */
export async function getEnglishArticles() {
  const all = await getCollection('life');
  return all
    .filter((e) => isLive(e) && !isIndex(e) && isEnglish(e))
    .sort(newestFirst);
}

/** 中文版 read/x ↔ 英文版 read/en/x */
export const englishIdOf = (id: string) => id.replace(/^([^/]+)\//, '$1/en/');
export const chineseIdOf = (id: string) => id.replace(/^([^/]+)\/en\//, '$1/');

/** 同系列的文章，舊的在前（第一篇在最上面） */
export function seriesOf(entry: Entry, articles: Entry[]) {
  const key = entry.data.series;
  if (!key) return [];
  return articles
    .filter((a) => a.data.series === key)
    .sort((a, b) => a.data.created.getTime() - b.data.created.getTime() || a.id.localeCompare(b.id));
}

/** 書架：每本書一本書背，指向那本書最早的一篇（系列第一篇）；新上架的書在前 */
export function shelfBooks(articles: Entry[]) {
  const first = new Map<string, Entry>();
  for (const a of articles) {
    if (!a.id.startsWith('read/') || !a.data.book) continue;
    const cur = first.get(a.data.book);
    if (!cur || a.data.created < cur.data.created) first.set(a.data.book, a);
  }
  return [...first.values()].sort((a, b) => b.data.created.getTime() - a.data.created.getTime());
}

export async function getSectionDescription(key: string) {
  const all = await getCollection('life');
  return all.find((e) => e.id === key && isIndex(e))?.data.description ?? '';
}

// created 只有日期，以 UTC 解析，所以也用 UTC 顯示，日期才不會偏一天
export function formatDate(d: Date, weekday = false) {
  const base = `${d.getUTCFullYear()} 年 ${d.getUTCMonth() + 1} 月 ${d.getUTCDate()} 日`;
  return weekday ? `${base}　星期${'日一二三四五六'[d.getUTCDay()]}` : base;
}
/** 文章日期，查得到發布時刻就接在後面：2026 年 12 月 26 日　09:10 */
export function formatPublished(e: Entry) {
  const at = publishedAt(e);
  return at ? `${formatDate(e.data.created)}　${taipeiClock(at)}` : formatDate(e.data.created);
}
export function formatPublishedEn(e: Entry) {
  const at = publishedAt(e);
  return at ? `${formatDateEn(e.data.created)}, ${taipeiClock(at)}` : formatDateEn(e.data.created);
}
/** 發布的真實時間點；只有日期、查不到時刻就是 undefined */
export const publishedAt = (e: Entry): Date | undefined => e.data.published_at ?? addedTimeFor(e.filePath, e.data.created);

export const shortDate = (d: Date) =>
  `${String(d.getUTCMonth() + 1).padStart(2, '0')}/${String(d.getUTCDate()).padStart(2, '0')}`;

/** 標題排版：冒號後換行；逗號、頓號前後各成一段，放不下時在標點處換行，不會只剩一兩個字掉到下一行 */
const escapeHtml = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const clauses = (s: string) => {
  const parts = s.split(/(?<=[，、；])/).filter(Boolean);
  return parts.length < 2 ? escapeHtml(s) : parts.map((p) => `<span class="clause">${escapeHtml(p)}</span>`).join('');
};
export function headlineHtml(title: string) {
  const i = title.indexOf('：');
  if (i < 0) return clauses(title);
  return `${escapeHtml(title.slice(0, i + 1))}<span class="headline-sub">${clauses(title.slice(i + 1))}</span>`;
}

/** 相關報導：同系列以外的文章，標籤重疊多、同一版的優先，再來是日期近的；最多 n 篇 */
export function relatedOf(entry: Entry, articles: Entry[], n = 3) {
  const tags = new Set(entry.data.tags);
  const sec = sectionOf(entry)?.key;
  const score = (a: Entry) => a.data.tags.filter((t) => tags.has(t)).length * 2 + (sectionOf(a)?.key === sec ? 1 : 0);
  const gap = (a: Entry) => Math.abs(a.data.created.getTime() - entry.data.created.getTime());
  return articles
    .filter((a) => a.id !== entry.id && !(entry.data.series && a.data.series === entry.data.series))
    .map((a) => ({ a, s: score(a) }))
    .filter((x) => x.s > 0)
    .sort((x, y) => y.s - x.s || gap(x.a) - gap(y.a))
    .slice(0, n)
    .map((x) => x.a);
}

export function readingMinutesEn(body = '') {
  return Math.max(1, Math.round(body.split(/\s+/).filter(Boolean).length / 220));
}

export function formatDateEn(d: Date) {
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
}

export function readingMinutes(body = '') {
  const chars = body.replace(/[\s|:\-*#>]/g, '').length;
  return Math.max(1, Math.round(chars / 400));
}

/** 首頁導言：標題之前的前兩個一般段落，轉換規則和內文相同 */
let processor: Awaited<ReturnType<typeof createMarkdownProcessor>> | undefined;
export async function renderExcerpt(body = '', paragraphs = 2) {
  const head = body.split(/\n#{1,6}\s/)[0];
  const blocks = head
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter((b) => b && !/^(\||>|[-*+]\s|\d+\.\s|!\[)/.test(b));
  processor ??= await createMarkdownProcessor({ ...markdownOptions, syntaxHighlight: false });
  return (await processor.render(blocks.slice(0, paragraphs).join('\n\n'))).code;
}

/** 固定序列：同一篇每次建置角度和書背都一樣 */
const TILTS = [-2.2, 1.6, -1, 2.4, -1.7, 1.1];
export const tilt = (i: number) => TILTS[i % TILTS.length];

const SPINES = ['#7a2e2a', '#2f4a3a', '#c08a2e', '#2b3f63', '#4a3b5c', '#8c5a3c', '#3d5a5a'];
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.codePointAt(0)!) >>> 0, 7);
export const spine = (id: string) => ({
  color: SPINES[hash(id) % SPINES.length],
  height: 170 + (hash(id + 'h') % 46),
});
