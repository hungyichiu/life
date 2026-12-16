import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { convert, topicOf, unwrapUrl } from '../scripts/weekly/convert.mjs';

const feed = JSON.parse(fs.readFileSync('tests/fixtures/weekly/feed.json', 'utf8'));

test('主旨對到主題', () => {
  assert.equal(topicOf('【每週晨報】週一：SAP 與咖啡焦點週報').key, 'sap-coffee');
  assert.equal(topicOf('【每週晨報】週三：穿著搭配與茶葉焦點週報').key, 'style-tea');
  assert.equal(topicOf('【每週晨報】週四：美食與AI 焦點週報').key, 'food-ai');
  assert.match(topicOf('【每週晨報】週六：天文與攝影焦點週報').key, /^topic-/);
});

test('Google 轉址還原', () => {
  assert.equal(unwrapUrl('https://www.google.com/url?q=https://a.com/x?y%3D1&source=gmail'), 'https://a.com/x?y=1');
  assert.equal(unwrapUrl('https://b.com/'), 'https://b.com/');
});

test('信件轉成文章', () => {
  const { path, markdown } = convert(feed.items[0]);
  assert.equal(path, 'sap-coffee/2026-12-04.md');
  assert.match(markdown, /^title: "SAP 與咖啡週報：2026\/11\/27–12\/04"$/m);
  assert.match(markdown, /^source_id: "fixture-1"$/m);
  assert.match(markdown, /^stories: 2$/m);
  assert.match(markdown, /## 本週重點\n\n本週 SAP/);
  assert.match(markdown, /## SAP 企業軟體重點動態/);
  assert.match(markdown, /### How AI Is Reshaping/);
  assert.match(markdown, /來源：\[SAP News Center\]\(<https:\/\/news\.sap\.com\/2026\/12\/how-ai-reshapes-sap-s4hana-migration\/>\)/);
  assert.match(markdown, /\\\*庫存\\\*/);
  assert.doesNotMatch(markdown, /google\.com\/url/);
});

test('日期用台灣時間', () => {
  assert.equal(convert(feed.items[1]).date, '2026-11-26');
});

test('清單排版（ol／li＋「標題：」）也轉得出來', () => {
  const { path, markdown, stories } = convert(feed.items[2]);
  assert.equal(path, 'food-ai/2026-12-10.md');
  assert.equal(stories, 3);
  assert.match(markdown, /^title: "美食與 AI 週報：2026\/12\/4–12\/10"$/m);
  assert.match(markdown, /^description: "過去一週，餐飲與 AI/m);
  assert.match(markdown, /## 美食餐飲/);
  assert.match(markdown, /### Denny's 遭集體反壟斷訴訟/);
  assert.match(markdown, /來源：\[NRN\]\(<https:\/\/www\.nrn\.com\/fast-casual\/burger-lounge>\)/);
  assert.match(markdown, /Apple Podcasts 單集連結\]\(<https:\/\/podcasts\.apple\.com\/in\/podcast\/x\/id1\?i=1000806266358>\)/);
  assert.doesNotMatch(markdown, /## 本週全盤核心摘要/);
});

test('轉不出內容時 stories 是 0', () => {
  assert.equal(convert({ id: 'x', subject: '【每週晨報】週五：書籍與音樂焦點週報', date: '2026-12-11T00:00:00Z', html: '<p>今天沒有內容</p>' }).stories, 0);
});

test('粗體標籤的冒號放在粗體外，緊貼內文也能變粗體', () => {
  const { markdown } = convert(feed.items[2]);
  assert.match(markdown, /\*\*一句話摘要\*\*：連鎖早餐/);
  assert.match(markdown, /^來源：\[NRN\]/m);
  assert.doesNotMatch(markdown, /：\*\*/);
});

test('信裡直接寫的 **粗體** 還原成粗體', () => {
  const { markdown } = convert({ id: 'y', subject: '【每週晨報】週一：SAP 與咖啡焦點週報', date: '2026-12-07T00:00:00Z',
    html: '<p>精選 **2026/12/04 至 12/07** 期間</p><h2>一、SAP</h2><h4>1. 新聞</h4><p><b>一句話摘要：</b>內容</p>' });
  assert.match(markdown, /精選 \*\*2026\/12\/04 至 12\/07\*\* 期間/);
});

test('開場改寫成文末收尾，並放實習記者觸發點', () => {
  const { markdown } = convert(feed.items[2]);
  assert.match(markdown, /以上是本週（2026\/12\/4－12\/10）最新彙整的「美食餐飲」與「人工智慧 AI」焦點週報，實習記者跑完這週的稿了。\n\n%%cameo:run%%\n$/);
  assert.match(markdown, /## 本週重點\n\n過去一週[^\n]*\n\n%%cameo%%\n/);
  assert.doesNotMatch(markdown, /早安|以下為/);
});
