# The Chris Daily 克里斯日報

生活站，Astro 建置，部署到 GitHub Pages（`hungyichiu.github.io/life`）。

- `content` 是指向 Obsidian vault `life/` 的 junction，文章在 vault 裡寫。
- 本機預覽：`npm run dev`，網址 `http://localhost:4321/life/`。
- 看多篇時的版面：`npm run dev:fixtures`（用 `tests/fixtures/content` 的假資料）。
- 測試 Markdown 轉換：`npm test`。
- 英文版：放在 `<分版>/en/<和中文版同檔名>.md`，frontmatter 加 `lang: en`。文章頂端自動出現中/English 切換；英文版不進頭版、分版列表、RSS。

需要 Node 22.23.4 以上。

## 週報版（自動上稿）

Gemini 每週把六個主題的新聞週報寄到 Gmail（主旨【每週晨報】）。`.github/workflows/weekly.yml` 每天台灣 09:27 跑一次：

1. 向 Apps Script 網頁應用程式（`scripts/weekly/gmail-feed.gs`，網址放在 secret `WEEKLY_FEED_URL`）拿最近的週報信。
2. `scripts/weekly/fetch.mjs` 用 Gmail 訊息 id 跳過已上稿的信，新信轉成 `weekly/<主題>/<日期>.md`。
3. 有新文章就提交到 main，再觸發 `deploy.yml` 重新部署。

週報放在 repo 的 `weekly/`，不在 vault 裡。只上稿 2026-12-04 起的週報（`fetch.mjs` 的 `SINCE`），更早的不補。
