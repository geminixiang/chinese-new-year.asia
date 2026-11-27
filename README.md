# 農曆新年趣味網站 🧧

這個 repository 保存 `chinese-new-year.asia` 各年度網站。目前包含：

- **2026**：熹貴妃回宮・龍蝦攻略
- **2027**：春野織福・丁未羊年

## 單一 Cloudflare Pages 專案

所有年度共用同一個 Cloudflare Pages project：`chinese-new-year-asia`。

一次建置會產生：

```text
dist/
├── _worker.js
├── 2026/
│   └── index.html ...
└── 2027/
    └── index.html ...
```

Pages advanced-mode `_worker.js` 會依請求 hostname 內部改寫靜態資源路徑：

| 網址 | 站點輸出 |
| --- | --- |
| <https://chinese-new-year.asia/> | 最新年度 `dist/2027/` |
| <https://2026.chinese-new-year.asia/> | `dist/2026/` |
| <https://2027.chinese-new-year.asia/> | `dist/2027/` |

原始碼統一放在年度目錄：

```text
src/
├── 2026/
└── 2027/
```

## 本機開發

先安裝依賴：

```bash
npm install
```

Portless 提供固定的 `.localhost` 網址，不需要記 Vite 的隨機 port：

```bash
npm run dev:2026  # https://2026-chinese-new-year.localhost
npm run dev:2027  # https://2027-chinese-new-year.localhost
```

第一次使用時，Portless 可能會要求授權安裝本機 CA 並啟動 HTTPS proxy。未來新增年度站時，在 `src/<year>/` 建立設計並比照加入年度 scripts 與 Pages router 對應。

## 建置

建置單一年度：

```bash
npm run build:2026
npm run build:2027
```

建立 Cloudflare Pages 完整輸出：

```bash
npm run build
```

- 年度中間產物：`dist-years/<year>/`
- Pages 最終產物：`dist/`
- Vite config：`vite.config.js`
- Pages hostname router：`cloudflare/_worker.js`

## Cloudflare Pages CD 設定

既有 `chinese-new-year-asia` Pages project 使用以下設定：

- **Production branch**：`main`
- **Build command**：`npm run build`
- **Build output directory**：`dist`
- **Root directory**：留空（repository root）

每次 push 到 `main`，Cloudflare Pages 會一次部署全部年度。不要為每個年度建立不同 Pages project。

在同一個 project 的 **Custom domains** 中加入：

```text
chinese-new-year.asia
2026.chinese-new-year.asia
2027.chinese-new-year.asia
```

Custom domain 是 Pages project 設定，不能透過 Workers 的 `routes` 寫進 `wrangler.toml`。每個新年度子網域只需在 Dashboard 加入一次，DNS 與 TLS 由 Cloudflare 處理。

`wrangler.toml` 使用 `pages_build_output_dir` 表示 Pages 專案。若需要從本機手動部署同一個 project，可執行：

```bash
npm run deploy
```

> 此為 public repository。請勿提交 Cloudflare email、Account ID、API token、`.env`、`.dev.vars` 或 Wrangler 本機憑證；實際登入與 account 選擇由本機 OAuth 憑證及環境變數決定。

## 2027 功能

- 正月初一倒數、當晚月相，以及一條從月夜牽到初一天亮的紅線
- 冬至到元宵的過年行事曆（可匯出 `.ics`）與春節連假月曆
- 窗花工坊：在紅紙上拖曳，沿摺線對稱剪紙，可下載 PNG
- 羊年吉祥話、過年生存賓果與親戚問答練習機
- 羊年春聯產生器、搖手機求籤、「閃避年獸：親戚問答版」小遊戲
- 「過年 Rewind 2027」短片
- AI 這一年：請當下叫得到的每個模型畫一隻騎腳踏車的鵜鶘
- Responsive layout 與 Reduced Motion 支援

### 過年 Rewind 影片

影片不靠剪輯軟體，也不使用外部素材：`tools/rewind/rewind.html` 的所有動畫都是 CSS animation，算圖時把每個 animation 的 `currentTime` 設到該格的時間再截圖，所以結果與機器速度無關、每次都相同；配樂由 `tools/rewind/audio.mjs` 合成。選這個做法是為了讓影片跟網站共用同一套字體、配色與羊的 SVG，改文案只要改 HTML 再重算。

```bash
npm run render:rewind
```

需要本機有 Google Chrome 與 `ffmpeg`；Chrome 不在 macOS 預設位置時，用環境變數 `CHROME_PATH` 指定。產出的 MP4 與封面圖會寫進 `src/2027/public/assets/`，需一併 commit（Cloudflare Pages 建置時不會重算）。

### 鵜鶘測驗

`tools/pelican/generate.mjs` 對一個 OpenAI 相容端點列出的所有文字模型出兩題（靜止的與會動的，差別只有 `animated` 一個字），每題只取第一次的回答、不重抽，這樣畫壞的也會留下來，才看得出差距。同一個模型的不同通道或推理強度只畫一次。模型交出的 SVG 是不可信的輸入：含 script、外部連結或內嵌資源的一律不收錄，頁面上也只用 `<img>` 載入。

```bash
PELICAN_BASE_URL=... PELICAN_API_KEY=... npm run pelican
```

時間軸用的發布日期無法從端點可靠取得（有些沒有、有些與官方公告不一致），所以人工查證後維護在 `tools/pelican/release-dates.json`；以官方公告的日期為準，新增模型時要補上；真的查不到確切日期時，可用 `label` 只寫到月份。

結果每次都不同，而且模型會陸續下架，所以產出的 SVG 與 `src/2027/js/pelican-data.js` 要 commit，當成當天的紀錄；重跑等於重新測一次。端點網址與金鑰只從環境變數讀取，不要寫進 repo。

---

&copy; 2025–2027 熹貴妃御用前端工作室 | Design for fun
