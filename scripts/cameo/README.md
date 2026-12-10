# 實習記者客串動畫：加新場景

畫面底部偶爾出現的實習記者，程式在 `src/components/ReporterCameo.astro`，樣式在 `src/styles/global.css` 的 cameo 段落，圖在 `public/cameo/`。

## 1. 畫圖（Gemini／Nano Banana）

沿用同一個角色（棕色報童帽插 PRESS 卡、白襯衫黑背心、卡其褲，同樣畫風和比例），一列三格：

- 前兩格：持續在做的動作，會輪流播放
- 第三格：發現讀者、打招呼（掀帽子、揮手）
- 背景整片平塗淺灰 `#D9D9D9`，不要漸層、陰影和文字，三格之間留空
- 會移動的場景，人物面向右邊（車子例外，見下方「角度」）
- 有角度的圖（斜側面）只轉 5–15 度，接近正側面

主題配合頁首 `src/components/ReporterStatus.astro` 的台詞，一個場景對應一句，泡泡就說那句。

## 2. 去背切格

```
pip install numpy scipy pillow
python3 scripts/cameo/cut_sprites.py <圖檔> <場景名> <顯示高度>
```

顯示高度：站著的人約 104，坐著或有桌子約 100–110，車約 92–100。腳本會輸出 `public/cameo/<場景名>-1..3.webp`，並印出 `<img>` 的寬高。三格之間有東西連在一起時，加第四個參數指定切點 x（原圖像素，逗號分隔兩個）。

## 3. 接進程式

在 `ReporterCameo.astro`：

1. 在 `.cameo-figs` 裡照現有格式加一個 `<div class="spr spr-<場景名>" data-in="<場景名>" style="--h:<高>px;--busy:<兩格輪播秒數>">`，裡面三張 `img.f1/.f2/.f3`。
2. 原地場景（不移動、從底下升上來）：加進 `STATIC`；生活類放 `LIFE`（`LIFE` 會自動算進 `STATIC`，出場清單每次抽兩個）。
3. 會移動的場景：加進 `chooseMode()` 的清單。斜側面的人物加進 `SLOPED`；斜側面的車加進 `ANGLED`，車頭朝左的加進 `facesLeft`，畫得比較斜的在 `slopeOf()` 給較大的坡度。
4. 台詞：在 `MODE_LINES` 加 `<場景名>: ['頁首那句台詞', '一兩句變化']`。
5. 預覽說明那行註解（`?cameo=...`）補上新場景名。

在 `global.css`：

1. 「哪個場景顯示哪些角色」那條規則補 `.cameo[data-mode="<場景名>"] .spr-<場景名>`。
2. 原地場景：「從底下升上來」那條規則補 `.cameo[data-mode="<場景名>"] .cameo-actor`。
3. 車子：`cameo-rumble` 抖動和 reduced-motion 兩處補 `.spr-<場景名>`。

## 4. 檢查

- `npm run build`、`npm test`
- `npm run preview` 後開 `/life/?cameo=<場景名>`，加 `&where=inline` 看段落之間的版本
- 手機和桌機寬度都看一次：人物和泡泡都不能被切到，每場在畫面上 8–13 秒

## 規則（Chris 定的）

- 不要煩，只要有趣：同一頁出現 1–2 次；來訪第一頁進站 1–2 秒內出場
- 每場 8–13 秒
- 有角度的圖沿畫面裡的方向移動，斜向 5–15 度，用滿 220px 的演出區
