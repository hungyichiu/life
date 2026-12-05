// 讀者服務專線的「不接 AI」版：照關鍵字從站內索引挑文章，配上實習記者的固定台詞。
// AI 版連不上時也退回這裡。回傳 { text, links: [{ title, url }] }。

const pick = (list, rand = Math.random) => list[Math.floor(rand() * list.length)];

const GREET = [
  '喂，克里斯日報讀者服務專線，我是實習記者。想看什麼？',
  '您好，這裡是讀者服務專線。主編不在，有事找我也可以。',
];
const WHO = [
  '我是本報實習記者，負責接電話、跑腿、幫讀者找舊報紙。薪水是一杯愛樂壓。',
];
const ABOUT = [
  'Chris 是本報唯一的特派員，白天寫 SAP 程式，下班沖咖啡、讀書、做小遊戲。技術文章在隔壁的 SAP 開發技術筆記。',
];
const UNKNOWN = [
  '這題超出實習記者的業務範圍，我先幫你翻幾篇報紙。',
  '這個我得回去問主編。先看看這幾篇？',
  '資料室裡沒找到這個，倒是有這幾篇可以打發時間。',
];
const RECOMMEND = ['今天的編輯推薦：', '隨手從資料室抽了幾篇：', '這幾篇讀者反應不錯（其實是我自己喜歡）：'];
const THANKS = ['不客氣，下次記得續訂。', '應該的，記得幫我跟主編說我表現很好。'];

const has = (q, words) => words.some((w) => q.includes(w));
const toLink = (a) => ({ title: a.title, url: a.url });

/** 用關鍵字、標題、摘要算分數，挑最相關的幾篇 */
export function search(index, query, limit = 3) {
  const q = query.toLowerCase();
  const grams = new Set();
  const cjk = q.replace(/[^\p{Script=Han}a-z0-9]/gu, ' ');
  for (const part of cjk.split(/\s+/).filter(Boolean)) {
    if (/^[a-z0-9]+$/.test(part)) { if (part.length >= 3) grams.add(part); continue; }
    for (let i = 0; i < part.length - 1; i++) grams.add(part.slice(i, i + 2));
  }
  const all = [...index.articles, ...index.weekly];
  return all
    .map((a) => {
      let score = 0;
      for (const k of a.keywords) if (k.length >= 2 && q.includes(k.toLowerCase())) score += 4;
      const head = `${a.title} ${a.description}`.toLowerCase();
      const body = a.excerpt.toLowerCase();
      for (const g of grams) {
        if (head.includes(g)) score += 2;
        else if (body.includes(g)) score += 1;
      }
      return { a, score };
    })
    .filter((x) => x.score >= 3)
    .sort((x, y) => y.score - x.score || y.a.date.localeCompare(x.a.date))
    .slice(0, limit)
    .map((x) => x.a);
}

export function reply(index, query, rand = Math.random) {
  const q = query.trim().toLowerCase();
  const sample = (list, n) => [...list].sort(() => rand() - 0.5).slice(0, n);
  if (!q || has(q, ['你好', '哈囉', 'hello', 'hi', '嗨', '喂'])) return { text: pick(GREET, rand), links: [] };
  if (has(q, ['謝謝', '感謝', 'thx', 'thanks'])) return { text: pick(THANKS, rand), links: [] };
  if (has(q, ['你是誰', '你叫', '你是什麼', '機器人'])) return { text: pick(WHO, rand), links: [] };
  if (has(q, ['chris', '克里斯', '作者', '站長', '主編', '關於'])) return { text: pick(ABOUT, rand), links: [] };
  if (has(q, ['週報', '新聞', 'gemini'])) {
    return { text: '週報版每週請 Gemini 整理六個主題的新聞，這是各主題最新一期：', links: index.weekly.slice(0, 6).map(toLink) };
  }
  if (has(q, ['推薦', '隨便', '看什麼', '無聊', '好看', '最新'])) {
    const list = has(q, ['最新']) ? index.articles.slice(0, 3) : sample(index.articles, 3);
    return { text: pick(RECOMMEND, rand), links: list.map(toLink) };
  }
  const hits = search(index, q);
  if (hits.length) {
    const lead = has(q, ['咖啡', '愛樂壓', 'aeropress']) ? '聊咖啡我最有精神了（因為喝最多）。相關的報導：'
      : has(q, ['漂流瓶', '遊戲']) ? '漂流瓶是 Chris 做的放置小遊戲，每天開窗收信。相關報導：'
      : '資料室翻到這幾篇：';
    return { text: lead, links: hits.map(toLink) };
  }
  return { text: pick(UNKNOWN, rand), links: sample(index.articles, 2).map(toLink) };
}
