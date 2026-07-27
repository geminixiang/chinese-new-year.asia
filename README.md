# 農曆新年趣味網站 🧧

這個 repository 保存 `chinese-new-year.asia` 各年度網站。目前包含：

- **2026**：熹貴妃回宮・龍蝦攻略（既有靜態站）
- **2027**：春野織福・丁未羊年（Vite + Cloudflare Workers Static Assets）

## 年度與發布來源

| 網址 | Git 來源 | 狀態 |
| --- | --- | --- |
| <https://2026.chinese-new-year.asia/> | repository 根目錄 | 保留既有部署，不受 2027 版影響 |
| <https://2027.chinese-new-year.asia/> | `sites/2027/` | 「春野織福」全新年度設計，待部署及綁定網域 |

根目錄的 `index.html`、`css/`、`js/` 與 `assets/` 是目前線上的 2026 版本。2027 的 Vite root 是 `sites/2027/`，建置結果輸出至 `dist/2027/`。

## 本機開發

先安裝依賴：

```bash
npm install
```

啟動指定年度的 Vite 開發伺服器；Portless 會提供固定的 `.localhost` 網址，不需要記 Vite 的隨機 port：

```bash
npm run dev:2026  # https://2026-chinese-new-year.localhost
npm run dev:2027  # https://2027-chinese-new-year.localhost
```

第一次使用時，Portless 可能會要求授權安裝本機 CA 並啟動 HTTPS proxy。若選擇以非特權 port 啟動 proxy，網址會依 Portless 提示附上該 proxy port。2026 會讀取 repository 根目錄，2027 會讀取 `sites/2027/`。未來新增年度站時，在 `sites/<year>/` 建立設計並比照加入 `dev:<year>`、`build:<year>` 與 `preview:<year>` 指令。

## 建置與預覽

```bash
npm run build:2026
npm run build:2027
npm run preview:2027
```

- Build output：`dist/<year>/`
- Vite config：`vite.config.js`

## Cloudflare Workers 部署

2027 使用 Wrangler 將 `dist/2027/` 發布為 Cloudflare Workers Static Assets：

```bash
npx wrangler login
npx wrangler whoami
npm run deploy:2027
```

Wrangler 會使用本機目前登入的 Cloudflare 使用者。正式部署前請透過 `npx wrangler whoami` 確認登入身分；若使用者可存取多個 account，請在本機 shell 設定 `CLOUDFLARE_ACCOUNT_ID`，不要將 account 資訊提交到 repository。

只驗證部署包、不發布：

```bash
npm run deploy:2027:dry-run
```

Wrangler 設定在 `wrangler.jsonc`，Worker 名稱為 `chinese-new-year-2027`。第一次部署完成後，再到 Cloudflare 將 `2027.chinese-new-year.asia` 綁定至這個 Worker；根網域的年度轉址則可等新站確認後再調整。

> 此為 public repository。請勿提交 Cloudflare email、Account ID、API token、`.env`、`.dev.vars` 或 Wrangler 本機憑證；實際登入與 account 選擇由本機 OAuth 憑證及環境變數決定。

## 2027 功能

- 2027 年 2 月 5 日農曆除夕倒數
- 掃塵、貼春、圍爐與守歲的年味故事
- 羊年剪紙祝福互動
- 原創 SVG 主視覺、favicon 與社群分享圖
- Responsive layout 與 Reduced Motion 支援

---

&copy; 2025–2027 熹貴妃御用前端工作室 | Design for fun
