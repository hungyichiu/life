import fs from 'node:fs';
import path from 'node:path';
import { findAndReplace } from 'mdast-util-find-and-replace';
import { visit } from 'unist-util-visit';

const BASE = '/life';
const CIRCLE_MAX_CHARS = 12; // 紅圈不能換行，太長改畫底線

export const contentDir = () => path.resolve(process.cwd(), process.env.LIFE_CONTENT ?? 'content');

function listMarkdown(dir, root = dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name.startsWith('.') || entry.name === '_assets') return [];
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return listMarkdown(full, root);
    if (!entry.name.endsWith('.md')) return [];
    return [path.relative(root, full).replaceAll('\\', '/').replace(/\.md$/, '')];
  });
}

/** [[read/index|讀]] 或 [[foo]] 轉成網址；找不到回傳 null */
export function resolveWikilink(target, files) {
  const [rawPath, anchor] = target.split('#');
  const clean = rawPath.trim().replace(/\.md$/, '').replace(/^\/+/, '');
  const hit = files.find((f) => f === clean || f === `${clean}/index`)
    ?? files.find((f) => f.split('/').pop() === clean);
  if (hit === undefined) return null;
  const slug = hit === 'index' ? '' : `${hit.replace(/\/index$/, '')}/`;
  return `${BASE}/${slug}${anchor ? `#${anchor}` : ''}`;
}

function assetUrl(name, filePath, root) {
  if (!filePath) return null;
  // Obsidian 預設把附件存到當前資料夾的 _assets，所以先找同層，再找 life/_assets
  const from = fs.realpathSync(path.dirname(filePath));
  const found = [from, fs.realpathSync(root)]
    .map((dir) => path.join(dir, '_assets', name))
    .find((candidate) => fs.existsSync(candidate));
  if (!found) return null;
  const rel = path.relative(from, found).replaceAll('\\', '/');
  return rel.startsWith('.') ? rel : `./${rel}`;
}

/** Obsidian 語法：==重點==、[[連結]]、![[圖片]]、> [!note] 眉批 */
export function remarkObsidian() {
  return (tree, file) => {
    const root = contentDir();
    const files = fs.existsSync(root) ? listMarkdown(root) : [];
    const warn = (msg) => console.warn(`[obsidian] ${file.path ?? '(導言)'}: ${msg}`);

    // %%註解%%：Obsidian 的隱形註解，網頁上不顯示；整段只有 %%cameo%% 或 %%cameo:場景%% 時，
    // 換成實習記者的觸發點（讀者讀到這裡，記者一定會在這段之後出場）
    visit(tree, 'paragraph', (node, index, parent) => {
      if (!parent || index === undefined) return;
      const only = node.children.length === 1 && node.children[0].type === 'text' ? node.children[0].value.trim() : null;
      const cue = only?.match(/^%%\s*cameo(?::\s*([\w-]+))?\s*%%$/);
      if (cue) {
        parent.children[index] = { type: 'html', value: `<div class="cameo-cue" data-scene="${cue[1] ?? ''}" aria-hidden="true"></div>` };
        return;
      }
      // %%pin%% 或 %%pin:短句%%：下一段是本篇重點，讀到時收進畫面上方的「本篇重點」
      const pin = only?.match(/^%%\s*pin(?::\s*([\s\S]+?))?\s*%%$/);
      if (pin) {
        const text = (pin[1] ?? '').replace(/[&"<>]/g, (c) => ({ '&': '&amp;', '"': '&quot;', '<': '&lt;', '>': '&gt;' })[c]);
        parent.children[index] = { type: 'html', value: `<div class="kp-cue" data-text="${text}" aria-hidden="true"></div>` };
        return;
      }
      if (only && /^%%[\s\S]*%%$/.test(only)) {
        parent.children.splice(index, 1);
        return index;
      }
    });

    visit(tree, 'blockquote', (node) => {
      const first = node.children[0];
      const text = first?.type === 'paragraph' ? first.children[0] : null;
      if (text?.type !== 'text') return;
      const m = text.value.match(/^\[!(\w+)\][+-]?[ \t]*\n?/);
      if (!m) return;
      text.value = text.value.slice(m[0].length);
      if (m[1].toLowerCase() === 'note') {
        node.data = { hName: 'aside', hProperties: { className: ['marginal'] } };
      }
    });

    findAndReplace(tree, [
      [/!\[\[([^\]|]+?)(?:\|([^\]]*))?\]\]/g, (_, name, alt) => {
        const url = assetUrl(name.trim(), file.path, root);
        if (!url) { warn(`找不到圖片 ${name}`); return false; }
        return { type: 'image', url, alt: alt ?? '' };
      }],
      [/\[\[([^\]|]+?)(?:\|([^\]]*))?\]\]/g, (_, target, alias) => {
        const url = resolveWikilink(target, files);
        const label = alias ?? target.split('/').pop();
        if (!url) { warn(`找不到連結 ${target}`); return { type: 'text', value: label }; }
        return { type: 'link', url, children: [{ type: 'text', value: label }] };
      }],
      [/==([^=\n]+?)==/g, (_, value) => ({
        type: 'markRed',
        data: {
          hName: 'mark-red',
          hProperties: { 'data-type': [...value].length <= CIRCLE_MAX_CHARS ? 'circle' : 'underline' },
        },
        children: [{ type: 'text', value }],
      })],
    ], { ignore: ['link', 'linkReference', 'inlineCode', 'code'] });
  };
}

/** 報紙版面：開頭中文放大首字、開頭英數變紅字引言、表格可橫向捲動 */
export function rehypeNewspaper() {
  return (tree) => {
    const firstBlock = tree.children.find((n) => n.type === 'element');
    if (firstBlock?.tagName === 'p' && firstBlock.children[0]?.type === 'text') {
      const text = firstBlock.children[0];
      const token = text.value.match(/^[0-9A-Za-z][\x21-\x7E]*/);
      if (token) {
        text.value = text.value.slice(token[0].length);
        firstBlock.children.unshift({
          type: 'element', tagName: 'span', properties: { className: ['leadin'] },
          children: [{ type: 'text', value: token[0] }],
        });
      } else if (/^\p{Script=Han}/u.test(text.value)) {
        firstBlock.properties = { ...firstBlock.properties, className: ['dropcap'] };
      }
    }
    visit(tree, 'element', (node, index, parent) => {
      if (node.tagName !== 'table' || !parent || index === undefined) return;
      parent.children[index] = {
        type: 'element', tagName: 'div', properties: { className: ['table-scroll'] }, children: [node],
      };
      return index + 1;
    });
  };
}
