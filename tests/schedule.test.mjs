import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parsePublishAt, publishAtOf, taipeiDay } from '../src/lib/schedule.mjs';

const iso = (d) => d?.toISOString();

test('publish_at 各種寫法都當台灣時間', () => {
  assert.equal(iso(parsePublishAt('2026-12-20 08:00')), '2026-12-20T00:00:00.000Z');
  assert.equal(iso(parsePublishAt('2026-12-20T08:00')), '2026-12-20T00:00:00.000Z');
  assert.equal(iso(parsePublishAt('2026-12-20')), '2026-12-19T16:00:00.000Z');
  // YAML 把 2026-12-20 08:00:00 解析成 UTC 的 Date
  assert.equal(iso(parsePublishAt(new Date('2026-12-20T08:00:00Z'))), '2026-12-20T00:00:00.000Z');
  assert.equal(parsePublishAt('下週一'), undefined);
  assert.equal(parsePublishAt(''), undefined);
});

test('文章日期用台灣的那一天', () => {
  assert.equal(iso(taipeiDay(parsePublishAt('2026-12-20 07:30'))), '2026-12-20T00:00:00.000Z');
  assert.equal(iso(taipeiDay(parsePublishAt('2026-12-20 23:30'))), '2026-12-20T00:00:00.000Z');
});

test('從 frontmatter 讀出 publish_at', () => {
  const md = '---\ntitle: x\npublish: true\npublish_at: "2026-12-20 08:00"\n---\n內文 publish_at: 2000-01-01';
  assert.equal(iso(publishAtOf(md)), '2026-12-20T00:00:00.000Z');
  assert.equal(publishAtOf('---\ntitle: x\n---\n'), undefined);
  assert.equal(iso(publishAtOf('---\r\npublish_at: 2026-12-20T08:00\r\n---\r\n')), '2026-12-20T00:00:00.000Z');
});
