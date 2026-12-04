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
