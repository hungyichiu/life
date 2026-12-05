# 讀者服務專線中介（Cloudflare Worker）

life 網站右下角「讀者服務專線」的 AI 中介。GitHub Pages 是靜態網站，AI 金鑰不能放在網頁裡，所以由這個 Worker 代為呼叫 AI。

## 三層備援

1. **Gemini**：有設 `GEMINI_API_KEY` 才用。用 Google AI Studio 的免費額度，和 Google AI Pro 訂閱額度無關；沒綁信用卡就不會被扣錢。
2. **Cloudflare Workers AI**：Gemini 沒設、額度用完或出錯時改用這層，用 Cloudflare 免費額度。
3. **站內關鍵字版**：前兩層都失敗、或網站還沒設 Worker 網址時，網頁自己照關鍵字推薦文章，不用任何帳號。

AI 只根據網站的 `chat-index.json`（文章標題、摘要、週報）回答。

## 防濫用

- 只接受 `ALLOWED_ORIGINS` 列出的網站呼叫（`wrangler.toml`）。
- 每個 IP 每分鐘 8 則，全站每分鐘 60 則。
- 每則訊息最多 300 字，只帶最近 8 則對話。

## 第一次設定（Chris 要做的）

1. 註冊 [Cloudflare](https://dash.cloudflare.com/sign-up)（免費），左側點 **Workers & Pages**，第一次進去會請你取一個 `workers.dev` 子網域名稱。
2. 右上角頭像 → **My Profile** → **API Tokens** → **Create Token** → 選 **Edit Cloudflare Workers** 範本 → 一路下一步 → 複製 token。
3. 回到 **Workers & Pages** 總覽，右側欄複製 **Account ID**。
4.（選用）到 [Google AI Studio](https://aistudio.google.com/apikey) 按 **Create API key**，複製金鑰。不要在那個專案開啟付費。
5. 到 GitHub life repo → **Settings** → **Secrets and variables** → **Actions**：
   - **Secrets** 新增 `CLOUDFLARE_API_TOKEN`、`CLOUDFLARE_ACCOUNT_ID`，有 Gemini 金鑰的話加 `GEMINI_API_KEY`。
   - **Variables** 新增 `CHAT_WORKER_ENABLED`，值填 `true`。
6. 到 **Actions** → **Deploy chat worker** → **Run workflow**。跑完在 log 裡找到 `https://chris-daily-chat.<你的子網域>.workers.dev`。
7. 回到 **Variables** 新增 `CHAT_ENDPOINT`，值填上一步的網址；再到 **Actions** → **Deploy The Chris Daily to GitHub Pages** → **Run workflow**，網站就會改用 AI 回答。

之後改 `worker/` 裡的檔案推上 main 會自動重新部署 Worker。

## 調整

- 換模型：改 `wrangler.toml` 的 `GEMINI_MODEL`、`WORKERS_AI_MODEL`。
- 角色個性、規則：改 `src/index.js` 的 `systemPrompt`。
- 給 abapnotes 用：在 `ALLOWED_ORIGINS` 已包含 `https://hungyichiu.github.io`，之後可以加一個不同的 system prompt 和索引網址。
