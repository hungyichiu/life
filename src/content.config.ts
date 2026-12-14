import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { parsePublishAt, taipeiDay } from './lib/schedule.mjs';

// life/ 透過 content junction 讀進來；LIFE_CONTENT 可換成測試用假資料
const life = defineCollection({
  loader: glob({ pattern: ['**/*.md', '!_assets/**'], base: process.env.LIFE_CONTENT ?? './content' }),
  schema: ({ image }) => z.object({
    title: z.string(),
    description: z.string().optional(),
    keywords: z.array(z.string()).optional(),
    tags: z.array(z.string()).nullish().transform((v) => v ?? []),
    created: z.coerce.date(),
    status: z.string().optional(),
    area: z.string().optional(),
    publish: z.boolean().default(false),
    mood: z.string().optional(), // 本期心情氣象，可用 emoji 開頭
    book: z.string().optional(), // 書背上的書名；有這欄才上書架
    quote: z.string().optional(), // 書架金句
    lang: z.enum(['zh', 'en']).default('zh'), // en＝英文版，放在 <分版>/en/<同檔名>.md，和中文版自動配對
    series: z.string().optional(), // 系列代號；同代號的文章依日期串成系列，書架上同一本書只放一本
    note: z.string().optional(), // 編者按：文末「完」字前的一句斜體附註（選填）
    image: image().optional(), // 分享預覽圖（FB、LINE），沒填就用全站的 og-image.png；建議 1200×630
    // 排程發文（台灣時間）：時間到之前全站看不到；到了之後文章日期改用這一天
    publish_at: z
      .union([z.string(), z.date()])
      .nullish()
      .transform((v, ctx) => {
        if (v == null || v === '') return undefined;
        const at = parsePublishAt(v);
        if (!at) ctx.addIssue({ code: 'custom', message: `publish_at 看不懂：${String(v)}，請寫成 2026-12-20 08:00` });
        return at;
      }),
  }).transform((d) => (d.publish_at ? { ...d, created: taipeiDay(d.publish_at) } : d)),
});

// 週報版：Gemini 每週晨報信件自動轉出來的文章，放在 repo 的 weekly/（不在 vault 裡）
const weekly = defineCollection({
  loader: glob({ pattern: '**/*.md', base: process.env.WEEKLY_CONTENT ?? './weekly' }),
  schema: z.object({
    title: z.string(),
    description: z.string().optional(),
    created: z.coerce.date(),
    topic: z.string(),
    range: z.string().optional(),
    stories: z.number().optional(),
    source_id: z.string(),
  }),
});

export const collections = { life, weekly };
