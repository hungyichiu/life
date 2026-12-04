// Gemini「每週晨報」信件 HTML → 週報版 Markdown
import { parse } from 'node-html-parser';

// 主題對照：信件主旨「【每週晨報】週一：SAP 與咖啡焦點週報」裡的主題 → 網址用的 key
export const TOPICS = [
  { key: 'sap-coffee', name: 'SAP 與咖啡', match: /SAP.*咖啡/ },
  { key: 'invest-sports', name: '投資與體育', match: /投資.*體育/ },
  { key: 'books-music', name: '書籍與音樂', match: /書籍.*音樂/ },
  { key: 'food-ai', name: '美食與 AI', match: /美食.*AI/i },
  { key: 'style-tea', name: '穿搭與茶葉', match: /(穿搭|穿著).*茶/ },
  { key: 'travel-drinks', name: '旅遊節慶與酒類', match: /旅遊.*酒/ },
];

const hash = (s) => [...s].reduce((h, c) => (h * 31 + c.codePointAt(0)) >>> 0, 7).toString(36);

export function topicOf(subject) {
  const raw = (subject.match(/：\s*(.+?)\s*焦點?週報/) ?? subject.match(/】\s*(.+?)\s*週報/))?.[1] ?? subject;
  const known = TOPICS.find((t) => t.match.test(raw));
  return known ?? { key: `topic-${hash(raw)}`, name: raw.replace(/^週.：/, '') };
}

/** Google 轉址連結還原成原網址 */
export function unwrapUrl(href = '') {
  try {
    const u = new URL(href);
    if (/(^|\.)google\.[a-z.]+$/.test(u.hostname) && u.pathname === '/url' && u.searchParams.get('q')) {
      return u.searchParams.get('q');
    }
  } catch {}
  return href;
}

const clean = (s) => s.replace(/\u00a0/g, ' ').replace(/[ \t\r\n]+/g, ' ').trim();
// 文字裡會被當成 Markdown／Obsidian 語法的符號先跳脫
const esc = (s) => s.replace(/([\\`*_[\]<>|])/g, '\\$1').replace(/==/g, '=\\=');

/** 行內元素轉 Markdown；<br> 轉成段落分隔 */
function inline(node) {
  if (node.nodeType === 3) return esc(node.text.replace(/\s+/g, ' '));
  const tag = node.rawTagName?.toLowerCase();
  const kids = () => node.childNodes.map(inline).join('');
  if (tag === 'br') return '\n\n';
  if (tag === 'strong' || tag === 'b') {
    const t = kids().trim();
    return t ? `**${t}**` : '';
  }
  if (tag === 'a') {
    const text = kids().trim();
    const href = unwrapUrl(node.getAttribute('href'));
    return href && /^https?:/.test(href) ? `[${text || href}](<${href}>)` : text;
  }
  return kids();
}
const para = (node) =>
  inline(node)
    .split(/\n\n/)
    .map((p) => p.replace(/[ \t]+/g, ' ').trim())
    .filter(Boolean);

function taipeiDate(iso) {
  const d = new Date(new Date(iso).getTime() + 8 * 3600 * 1000);
  return d.toISOString().slice(0, 10);
}

/**
 * @param {{id:string, subject:string, date:string, html:string}} mail
 * @returns {{path:string, markdown:string, topic:object, date:string}}
 */
export function convert(mail) {
  const root = parse(mail.html);
  const topic = topicOf(mail.subject);
  const date = taipeiDate(mail.date);

  const h2 = root.querySelector('h2');
  const wrapper = h2?.parentNode;
  const intro = h2?.nextElementSibling;
  const introText = intro?.rawTagName === 'p' ? clean(intro.text) : '';
  const range = introText.match(/[（(]([\d/]+\s*[–—~-]\s*[\d/]+)[)）]/)?.[1]?.replace(/\s/g, '') ?? '';

  const body = [];
  const summary = [];
  let stories = 0;
  for (const el of root.querySelectorAll('h3, h4')) {
    const box = el.parentNode;
    const isH3 = el.rawTagName.toLowerCase() === 'h3';
    // 分區標題（一、二、）和大標同一層；包在框裡的 h3 是「本週全盤核心摘要」
    if (isH3 && box !== wrapper) {
      for (const p of box.querySelectorAll('p')) summary.push(...para(p));
      continue;
    }
    if (isH3) {
      body.push(`## ${esc(clean(el.text).replace(/^[一二三四五六七八九十]+、\s*/, ''))}`);
      continue;
    }
    stories++;
    body.push(`### ${esc(clean(el.text).replace(/^\d+\.\s*/, ''))}`);
    for (const p of box.querySelectorAll('p')) {
      const label = clean(p.querySelector('strong')?.text ?? '');
      if (/來源/.test(label)) {
        const links = p.querySelectorAll('a').map((a) => inline(a)).filter(Boolean);
        if (links.length) body.push(`來源：${links.join('、')}`);
      } else {
        body.push(...para(p));
      }
    }
  }

  const title = `${topic.name}${/[A-Za-z]$/.test(topic.name) ? ' ' : ''}週報：${range || date.replaceAll('-', '/')}`;
  const plain = (s) => s.replace(/\*\*|\\|\[|\]\(<[^>]*>\)/g, '');
  let description = plain(summary[0] ?? '').trim();
  if (description.length > 140) description = description.slice(0, 138).replace(/[，、；。]?[^，、；。]*$/, '') + '…';

  const fm = [
    '---',
    `title: ${JSON.stringify(title)}`,
    `description: ${JSON.stringify(description)}`,
    `created: ${date}`,
    `topic: ${topic.key}`,
    `range: ${JSON.stringify(range)}`,
    `stories: ${stories}`,
    `source_id: ${JSON.stringify(mail.id)}`,
    '---',
  ].join('\n');

  const parts = [
    fm,
    '',
    '> 這份週報由 Gemini 每週自動蒐集整理、自動上稿，Chris 沒有逐條查證；細節請以各則的來源連結為準。',
    '',
    ...(summary.length ? ['## 本週重點', '', summary.join('\n\n'), ''] : []),
    body.join('\n\n'),
    '',
    ...(introText ? ['---', '', esc(introText), ''] : []),
  ];
  return { path: `${topic.key}/${date}.md`, markdown: parts.join('\n'), topic, date };
}
