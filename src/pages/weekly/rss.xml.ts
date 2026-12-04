import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { SITE, WEEKLY, getWeekly, url, weeklyTopic } from '../../lib/site';

export async function GET(context: APIContext) {
  const issues = await getWeekly();
  return rss({
    title: `${SITE.name}．${WEEKLY.name}`,
    description: WEEKLY.description,
    site: new URL(import.meta.env.BASE_URL, context.site).href,
    items: issues.slice(0, 60).map((i) => ({
      title: i.data.title,
      description: i.data.description,
      pubDate: i.data.created,
      link: url(`${WEEKLY.key}/${i.id}/`),
      categories: [weeklyTopic(i.data.topic).name],
    })),
  });
}
