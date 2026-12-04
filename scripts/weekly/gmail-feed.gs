/**
 * 週報來源：把 Gmail 裡 Gemini 寄給自己的【每週晨報】信，以 JSON 提供給 life 的 GitHub Actions。
 *
 * 安裝（只需做一次）：
 * 1. 到 https://script.google.com 新增專案，把這整份貼上，存檔。
 * 2. 右上「部署」→「新增部署作業」→ 類型選「網頁應用程式」
 *    執行身分：我；誰可以存取：所有人 → 部署，照畫面授權 Gmail 讀取。
 * 3. 複製網頁應用程式網址（https://script.google.com/macros/s/.../exec）交給 Claude，
 *    或自己加到 life repo 的 Settings → Secrets and variables → Actions → Secrets，名稱 WEEKLY_FEED_URL。
 *
 * 只會回傳「自己寄給自己、主旨有【每週晨報】」的信，其他信件不會外流。
 */
const QUERY = 'from:me subject:每週晨報';
const SUBJECT = /【每週晨報】/;

function doGet(e) {
  const days = Math.min(Math.max(parseInt((e && e.parameter.days) || '30', 10) || 30, 1), 400);
  const threads = GmailApp.search(`${QUERY} newer_than:${days}d`, 0, 200);
  const items = [];
  threads.forEach((t) =>
    t.getMessages().forEach((m) => {
      if (!SUBJECT.test(m.getSubject()) || m.isInTrash()) return;
      items.push({ id: m.getId(), subject: m.getSubject(), date: m.getDate().toISOString(), html: m.getBody() });
    })
  );
  return ContentService.createTextOutput(JSON.stringify({ items })).setMimeType(ContentService.MimeType.JSON);
}
