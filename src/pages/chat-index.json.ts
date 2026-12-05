import { SECTIONS, WEEKLY, getArticles, getWeekly, sectionOf, url, weeklyTopic } from '../lib/site';

// 讀者服務專線用的站內索引：瀏覽器端的關鍵字比對和 Worker 的 AI 都讀這一份
const plain = (md = '') =>
  md
    .replace(/^---[\s\S]*?---/, '')
    .replace(/!?\[\[(?:[^\]|]*\|)?([^\]]*)\]\]/g, '$1')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_`|=~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

export async function GET() {
  const articles = (await getArticles()).map((a) => ({
    title: a.data.title,
    url: url(`${a.id}/`),
    section: sectionOf(a)?.name ?? '',
    date: a.data.created.toISOString().slice(0, 10),
    description: a.data.description ?? '',
    keywords: [...new Set([...(a.data.keywords ?? []), ...a.data.tags])],
    excerpt: plain(a.body).slice(0, 700),
  }));
  // 週報每個主題只放最新一期
  const seen = new Set<string>();
  const weekly = (await getWeekly())
    .filter((w) => !seen.has(w.data.topic) && seen.add(w.data.topic))
    .map((w) => ({
      title: w.data.title,
      url: url(`${WEEKLY.key}/${w.id}/`),
      section: WEEKLY.name,
      date: w.data.created.toISOString().slice(0, 10),
      description: w.data.description ?? '',
      keywords: [weeklyTopic(w.data.topic).name, '週報'],
      excerpt: plain(w.body).slice(0, 300),
    }));
  const sections = [...SECTIONS.map((s) => ({ name: s.name, url: url(`${s.key}/`) })), { name: WEEKLY.name, url: url(`${WEEKLY.key}/`) }];
  return new Response(JSON.stringify({ articles, weekly, sections }), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
}
