# 自動化週報電子報建置指南：Gemini 排程 × Gmail × GitHub Pages × follow.it

這份文件記錄如何把 **Gemini 排程自動寄到 Gmail 的週報信件**，全自動轉成 **GitHub Pages（Astro）個人網站文章與獨立 RSS**，再透過 **follow.it** 變成訪客可以免費輸入 Email 訂閱的電子報。

---

## 整體架構

```mermaid
flowchart LR
    A["Gemini 排程<br/>每週產出晨報"] --> B["Gmail<br/>主旨含【每週晨報】"]
    B --> C["Google Apps Script<br/>Web App JSON API"]
    C --> D["GitHub Actions<br/>weekly.yml 每日排程"]
    D --> E["fetch.mjs + convert.mjs<br/>去重並轉為 weekly/*.md"]
    E --> F["GitHub Repo<br/>自動 commit & push"]
    F --> G["deploy.yml<br/>Astro 建置＋產生 weekly/rss.xml"]
    G --> H["GitHub Pages<br/>公開網站＋訂閱框"]
    H --> I["follow.it<br/>定時讀 RSS 自動寄信"]
    I --> J["訂閱者信箱"]
```

---

## 步驟一：設定 Gemini 排程寄信到 Gmail

1. 在 Gemini 設定每週排程任務（Scheduled Actions），請 Gemini 蒐集指定主題的新聞並寄到自己的 Gmail。
2. **固定主旨格式**，方便後續程式篩選與分類，例如：
   - `【每週晨報】週一：SAP 與咖啡焦點週報`
   - `【每週晨報】週二：旅遊節慶與酒類焦點週報`
   - `【每週晨報】週三：穿搭與茶葉焦點週報`
   - `【每週晨報】週四：美食與 AI 焦點週報`
   - `【每週晨報】週五：書籍與音樂焦點週報`
   - `【每週晨報】週日：投資與體育焦點週報`
3. 寄出時間建議固定在早上（本專案約台灣時間 11:00 寄出），讓下午的 GitHub Actions 排程抓得到當天新信。

---

## 步驟二：用 Google Apps Script 把 Gmail 轉成 JSON API

GitHub Actions 無法直接登入 Gmail，因此用一支輕量的 Google Apps Script 作為唯讀橋接層（檔案位置：`scripts/weekly/gmail-feed.gs`）。

### 1. 建立並貼上腳本
到 [Google Apps Script](https://script.google.com) 新增專案，貼上 `scripts/weekly/gmail-feed.gs` 的內容：

- 搜尋條件：`from:me subject:每週晨報`（只回傳自己寄給自己、且主旨含 `【每週晨報】` 的信，排除垃圾桶，不外流其他信件）。
- 支援 `?days=30` 查詢參數，回傳 JSON 格式 `{ items: [{ id, subject, date, html }] }`。

### 2. 部署為網頁應用程式
1. 點右上角 **部署 → 新增部署作業**。
2. 類型選擇 **網頁應用程式（Web app）**：
   - **執行身分**：我（Me）
   - **誰可以存取**：所有人（Anyone）
3. 點 **部署**，依畫面完成 Gmail 讀取授權。
4. 複製產生的網址（格式為 `https://script.google.com/macros/s/.../exec`）。

### 3. 設定 GitHub Repository Secret
到 GitHub repo 的 **Settings → Secrets and variables → Actions → New repository secret**：
- Name：`WEEKLY_FEED_URL`
- Secret：貼上剛才的 Apps Script 網頁應用程式網址

---

## 步驟三：抓信與 HTML 轉 Markdown 腳本

本專案用 Node.js（Node 22+）與 `node-html-parser` 處理信件轉換，主要分為兩支腳本：

### 1. `scripts/weekly/fetch.mjs`（抓取與去重）
- 呼叫 `WEEKLY_FEED_URL?days=30` 取得最新信件列表。
- 掃描現有 `weekly/**/*.md` 的 frontmatter `source_id`（即 Gmail 訊息 ID），已上稿的信直接跳過。
- 透過 `SINCE`（如 `2026-12-04`）過濾起始日期以前的舊信。
- 呼叫 `convert(mail)` 後寫入 `weekly/<主題>/<日期>.md`（同日重複時自動加 `-2` 後綴）。

### 2. `scripts/weekly/convert.mjs`（HTML 轉 Markdown）
- 依主旨關鍵字將信件對應到主題 key（如 `sap-coffee`、`food-ai`）。
- 還原 Gmail／Google 的轉址連結（`https://www.google.com/url?q=...` → 原始網址）。
- 擷取摘要、各分區標題、新聞條目與來源連結，跳脫會影響 Markdown 的特殊字元。
- 產生包含 `title`、`description`、`created`、`topic`、`range`、`stories`、`source_id` 的 YAML frontmatter。

### 本機測試
```bash
npm test                # 跑 Markdown 與週報轉換單元測試
npm run build:fixtures  # 用測試假資料驗證 Astro 建置
```

---

## 步驟四：GitHub Actions 自動排程上稿與部署

### 1. 自動抓信上稿（`.github/workflows/weekly.yml`）
- **觸發時機**：
  - 每天台灣 13:23 自動執行（`cron: '23 5 * * *'`，UTC 05:23）
  - 手動觸發（`workflow_dispatch`，可自訂 `days` 往回抓幾天）
  - 修改 `weekly.yml` 或 `scripts/weekly/**` 並 push 到 `main` 時
- **權限**：需開啟 `contents: write`（提交新文章）與 `actions: write`（觸發部署 workflow）。
- **核心流程**：
  1. 執行 `node scripts/weekly/fetch.mjs --days 30`
  2. 若 `weekly/` 有新檔案，自動 `git commit` 並 `git push`
  3. 執行 `gh workflow run deploy.yml --ref main` 主動觸發網站重新部署

> **為什麼要手動呼叫 `gh workflow run deploy.yml`？**  
> GitHub Actions 為了防止無限迴圈，使用預設 `GITHUB_TOKEN` 推送的 commit **不會**自動觸發其他監聽 `on: push` 的 workflow，因此必須顯式透過 `workflow_dispatch` 觸發 `deploy.yml`。

### 2. 建置並部署至 GitHub Pages（`.github/workflows/deploy.yml`）
- 監聽 `push` 到 `main` 與 `workflow_dispatch`。
- 執行 `npm ci` → `npm run build` → `actions/upload-pages-artifact` → `actions/deploy-pages`。

---

## 步驟五：Astro 週報版與獨立 RSS Feed

為了讓週報不干擾主站生活文章，週報使用獨立的 Content Collection 與獨立 RSS：

1. **Content Collection（`src/content.config.ts`）**
   - 定義 `weekly` collection，從 `./weekly` 讀取所有 `**/*.md`。
2. **週報頁面**
   - 週報總覽：`src/pages/weekly/index.astro`
   - 單一主題列表：`src/pages/weekly/[topic]/index.astro`
   - 單期週報文章：`src/pages/weekly/[topic]/[issue].astro`
3. **獨立 RSS（`src/pages/weekly/rss.xml.ts`）**
   - 使用 `@astrojs/rss` 產出 `https://hungyichiu.github.io/life/weekly/rss.xml`（取最新 60 期）。
4. **RSS 自動偵測（`src/layouts/Base.astro`）**
   - 在 `<head>` 加入：
     ```html
     <link rel="alternate" type="application/rss+xml" title="The Chris Daily．週報版" href="/life/weekly/rss.xml" />
     ```

---

## 步驟六：串接 follow.it 變成可訂閱電子報

> **服務選擇說明**：[follow.it](https://follow.it) 的免費方案即支援 RSS 轉 Email 自動寄信，且允許自訂網站表單外觀（相比之下，Buttondown 的 RSS-to-email 目前屬於付費加購功能）。

### 1. 在 follow.it 建立 Publisher Feed
1. 登入／開啟 [follow.it](https://follow.it)，將左上角切換到 **PUBLISH** 模式，點 **Offer New Feed**。
2. 輸入週報專屬 RSS 網址：
   ```text
   https://hungyichiu.github.io/life/weekly/rss.xml
   ```
3. 進入 **Design your follow form** 頁面時，**不需要調整內建樣式**，直接往下找到產生的 HTML 程式碼，複製 `<form action="...">` 裡的那段網址（格式如 `https://api.follow.it/subscription-form/<id>/8`）。
4. 後續的 **Pick the Follow icons** 步驟可直接跳過。

### 2. 在網站放上自訂風格的訂閱框
1. 將複製的 `action` 網址填入 `src/lib/site.ts` 的 `WEEKLY.subscribeAction`：
   ```ts
   export const WEEKLY = {
     key: 'weekly',
     name: '週報版',
     // ...
     subscribeAction: 'https://api.follow.it/subscription-form/.../8',
   };
   ```
2. 訂閱框元件（`src/components/WeeklySubscribe.astro`）：
   - 以網站原本的視覺風格實作 `<form action={action} method="post" target="_blank">`。
   - Email 欄位 `name` 屬性**必須為 `email`**（follow.it 規範）：
     ```html
     <input type="email" name="email" required />
     ```
   - 同時保留週報版 RSS 連結；若 `subscribeAction` 為空，則優雅退回只顯示 RSS 連結，避免出現失效表單。
3. 將 `<WeeklySubscribe />` 掛在：
   - 週報版首頁（`src/pages/weekly/index.astro`）
   - 每篇週報文章底部（`src/pages/weekly/[topic]/[issue].astro`）

### 3. 認領 Feed 與網站所有權驗證（建議）
雖然不認領也能正常寄信，但認領後可在 follow.it 後台查看訂戶人數、匯出名單與調整寄件設定：

1. 在 **Connect your feed to a follow.it account** 填入自己的 Email 建立／綁定帳號。
2. 取得 follow.it 提供的驗證標籤，貼入 `src/layouts/Base.astro` 的 `<head>`：
   ```html
   <meta name="follow.it-verification-code" content="你的驗證碼" />
   ```
3. Commit 並 push 到 GitHub，待 GitHub Actions 部署完成後，回 follow.it 按 **Verify** 即可完成驗證。

---

## 日常維護與排錯

| 情境 | 處理方式 |
| --- | --- |
| 想立即手動抓信（不等每天 13:23） | 到 GitHub → **Actions → 週報自動上稿 → Run workflow**，可自訂往回抓幾天（預設 30 天） |
| 新增或調整週報主題 | 同步更新 `scripts/weekly/convert.mjs` 的 `TOPICS` 與 `src/lib/site.ts` 的 `WEEKLY.topics` |
| `weekly.yml` 抓信失敗（回應非 JSON） | 檢查 Apps Script 網頁應用程式存取權限是否仍為「所有人」，或重新部署後更新 GitHub Secret `WEEKLY_FEED_URL` |
| 測試電子報訂閱流程 | 到 `/life/weekly/` 輸入自己的 Email 送出，確認收到 follow.it 確認信；下一次週報上稿並更新 `weekly/rss.xml` 後，follow.it 會自動寄出新刊通知 |
