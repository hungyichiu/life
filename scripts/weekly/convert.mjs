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
    // 標點留在粗體外面：「**摘要：**文字」緊貼時 Markdown 不認得收尾的 **
    const m = kids().trim().match(/^([\p{P}\s]*)(.*?)([\p{P}\s]*)$/su);
    return m && m[2] ? `${m[1]}**${m[2]}**${m[3]}` : (m ? m[1] + m[3] : '');
  }
  if (tag === 'a') {
    const text = kids().trim();
    const href = unwrapUrl(node.getAttribute('href'));
    return href && /^https?:/.test(href) ? `[${text || href}](<${href}>)` : text;
  }
  return kids();
}
// Gemini 有時直接在信裡寫 Markdown 的 **粗體**，還原成真的粗體
const unescapeBold = (s) => s.replace(/\\\*\\\*([^*\n]+?)\\\*\\\*/g, '**$1**');
const para = (node) =>
  unescapeBold(inline(node))
    .split(/\n\n/)
    .map((p) => p.replace(/[ \t]+/g, ' ').trim())
    .filter(Boolean);

function taipeiDate(iso) {
  const d = new Date(new Date(iso).getTime() + 8 * 3600 * 1000);
  return d.toISOString().slice(0, 10);
}

const BLOCK = new Set(['div', 'section', 'article', 'main', 'body', 'html', 'center', 'table', 'tbody', 'thead', 'tr', 'td', 'th', 'ol', 'ul', 'blockquote', 'header', 'footer']);
const HEADING = /^h[1-6]$/;

/** 把信件 HTML 攤平成依序的區塊：標題、段落、清單項目開頭；Gemini 每週的排版不一定一樣，所以不綁特定結構 */
function flatten(node, out = []) {
  let pending = [];
  const flush = () => {
    if (!pending.length) return;
    const fake = parse('<p></p>').firstChild;
    pending.forEach((n) => fake.appendChild(n.clone ? n.clone() : n));
    for (const t of para(fake)) out.push({ type: 'p', md: t });
    pending = [];
  };
  for (const child of node.childNodes) {
    const tag = child.rawTagName?.toLowerCase();
    if (child.nodeType === 3 || (tag && !BLOCK.has(tag) && !HEADING.test(tag) && tag !== 'p' && tag !== 'li' && tag !== 'hr')) {
      if (child.nodeType === 3 && !child.text.trim() && !pending.length) continue;
      pending.push(child);
      continue;
    }
    flush();
    if (!tag) continue;
    if (HEADING.test(tag)) out.push({ type: 'h', level: Number(tag[1]), text: clean(child.text), md: inline(child).trim() });
    else if (tag === 'p') for (const t of para(child)) out.push({ type: 'p', md: t });
    else if (tag === 'li') { out.push({ type: 'li' }); flatten(child, out); }
    else if (tag !== 'hr') flatten(child, out);
  }
  flush();
  return out;
}

const SUMMARY = /核心摘要|全盤|總結|本週重點|本期重點|綜合觀察/;
const RANGE = /(\d{4}\/\d{1,2}\/\d{1,2})\s*[–—~－-]\s*((?:\d{4}\/)?\d{1,2}(?:\/\d{1,2})?)/;
const strip = (md) => md.replace(/^\*\*[^*]*\*\*[：:]?\s*/, '');

/** 信件開場放到文末當收尾：「早安！這是本週…，以下為過去一週內的新動態精選：」→「以上是本週…，實習記者跑完這週的稿了。」 */
export function closing(text) {
  return text
    .replace(/^早安[！!，,]\s*/, '')
    .replace(/^這是/, '以上是')
    .replace(/[，,]?\s*以下(?:為|是)[^。]*?[：:]\s*$/, '，實習記者跑完這週的稿了。');
}

/**
 * @param {{id:string, subject:string, date:string, html:string}} mail
 * @returns {{path:string, markdown:string, topic:object, date:string, stories:number}}
 */
export function convert(mail) {
  const topic = topicOf(mail.subject);
  const date = taipeiDate(mail.date);
  const blocks = flatten(parse(mail.html));

  const intro = [];
  const summary = [];
  const body = [];
  let mode = 'intro'; // intro → body；遇到摘要標題切到 summary
  let stories = 0;
  for (const b of blocks) {
    if (b.type === 'li') continue;
    if (b.type === 'h') {
      if (/每週晨報|焦點週報$/.test(b.text) && mode === 'intro') continue;
      if (SUMMARY.test(b.text) && b.level <= 3) { mode = 'summary'; continue; }
      mode = 'body';
      if (b.level <= 3) body.push(`## ${esc(b.text.replace(/^[一二三四五六七八九十]+、\s*/, ''))}`);
      else { stories++; body.push(`### ${esc(b.text.replace(/^\d+[.、]\s*/, ''))}`); }
      continue;
    }
    const text = b.md;
    if (mode === 'intro') { intro.push(text); continue; }
    if (mode === 'summary') { summary.push(text); continue; }
    const label = clean(text.match(/^\*\*([^*]*)\*\*/)?.[1] ?? '');
    if (/^標題/.test(label)) { stories++; body.push(`### ${strip(text).replace(/^\d+[.、]\s*/, '')}`); }
    else if (/^來源/.test(label)) body.push(`來源：${strip(text)}`);
    else body.push(text);
  }
  // 沒有「標題：」也沒有 h4 的排版，就用「一句話摘要」的數量當則數
  if (!stories) stories = body.filter((t) => /^\*\*一句話摘要/.test(t)).length;

  const introText = intro.map((t) => t.replace(/\*\*|\\/g, '')).join(' ');
  const m = (introText + ' ' + mail.subject).match(RANGE);
  const range = m ? `${m[1]}–${m[2]}` : '';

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
    ...(summary.length ? ['## 本週重點', '', summary.join('\n\n'), '', '%%cameo%%', ''] : []),
    body.join('\n\n'),
    '',
    // 信件開場（「早安！這是本週…以下為…精選：」）改寫成文末的收尾句，後面接實習記者跑去交稿
    ...(intro.length ? ['---', '', closing(intro.join('\n\n')), '', '%%cameo:run%%', ''] : []),
  ];
  return { path: `${topic.key}/${date}.md`, markdown: parts.join('\n'), topic, date, stories };
}
