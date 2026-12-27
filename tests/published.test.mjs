import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addedTimeFor, hasClock, parseAddedLog, taipeiClock } from '../src/lib/published.mjs';

test('看得出 frontmatter 有沒有寫到時刻', () => {
  assert.equal(hasClock('2026-12-26'), false);
  assert.equal(hasClock('2026-12-26 09:10'), true);
  assert.equal(hasClock('2026-12-26T09:10'), true);
  assert.equal(hasClock(new Date('2026-12-26T00:00:00Z')), false);
  assert.equal(hasClock(new Date('2026-12-26T09:10:00Z')), true);
});

test('git log 取每個檔案最早加進來的時間', () => {
  const log = '@2026-12-26T09:10:23+08:00\n\ncontent/a.md\n@2026-12-26T08:57:24+08:00\n\ncontent/a.md\ncontent/b.md\n';
  const added = parseAddedLog(log);
  assert.equal(added.get('content/a.md').toISOString(), '2026-12-26T00:57:24.000Z');
  assert.equal(added.get('content/b.md').toISOString(), '2026-12-26T00:57:24.000Z');
});

test('上稿時間和文章日期同一天才採用', () => {
  const added = new Map([['content/a.md', new Date('2026-12-25T20:18:45Z')]]); // 台灣 12/26 04:18
  assert.equal(addedTimeFor('content/a.md', new Date('2026-12-26T00:00:00Z'), added)?.toISOString(), '2026-12-25T20:18:45.000Z');
  assert.equal(addedTimeFor('content/a.md', new Date('2026-11-02T00:00:00Z'), added), undefined);
  assert.equal(addedTimeFor('content/x.md', new Date('2026-12-26T00:00:00Z'), added), undefined);
});

test('時刻用台灣時間顯示', () => {
  assert.equal(taipeiClock(new Date('2026-12-25T20:18:45Z')), '04:18');
  assert.equal(taipeiClock(new Date('2026-12-26T01:05:00Z')), '09:05');
});
