import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reply, search } from '../src/lib/chat-local.mjs';

const index = {
  articles: [
    { title: '愛樂壓 Prismo 實驗室', url: '/life/eat-drink/aeropress/', date: '2026-11-08', description: '沖煮參數記錄工具', keywords: ['愛樂壓', '咖啡'], excerpt: '粉量用量匙' },
    { title: '漂流瓶上線', url: '/life/play/drift/', date: '2026-11-27', description: '每天開窗收信的放置小遊戲', keywords: ['漂流瓶', '遊戲'], excerpt: '' },
    { title: '讀《張開的手》', url: '/life/read/hand/', date: '2026-11-01', description: '注意力和掌控', keywords: ['讀書'], excerpt: '' },
  ],
  weekly: [{ title: 'SAP 與咖啡週報', url: '/life/weekly/sap-coffee/x/', date: '2026-12-04', description: '', keywords: ['SAP 與咖啡', '週報'], excerpt: '' }],
  sections: [],
};
const fixed = () => 0;

test('咖啡問題找到愛樂壓文章', () => {
  const r = reply(index, '有沒有咖啡怎麼沖的文章？', fixed);
  assert.equal(r.links[0].url, '/life/eat-drink/aeropress/');
});

test('漂流瓶', () => {
  assert.equal(search(index, '漂流瓶怎麼玩')[0].title, '漂流瓶上線');
});

test('週報列出最新各期', () => {
  assert.equal(reply(index, '最近有什麼新聞', fixed).links[0].title, 'SAP 與咖啡週報');
});

test('找不到時仍給兩篇', () => {
  const r = reply(index, '量子力學', fixed);
  assert.equal(r.links.length, 2);
});
