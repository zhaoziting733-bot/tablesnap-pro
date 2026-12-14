# TableSnap Pro — 15 分钟上线收美金操作手册

## 1. 先在本地 Chrome 里亲手试一下你的产品（30 秒）
1. Chrome 地址栏输入 `chrome://extensions`
2. 右上角打开 **开发者模式（Developer mode）**
3. 点 **加载已解压的扩展程序（Load unpacked）**，选中目录：
   `/Users/zhaoziting/.gemini/antigravity/scratch/tablesnap-pro/extension`
4. 随便打开一个带表格或商品列表的网页（比如 Wikipedia 排行榜、电商搜索页、股票列表），点工具栏里的绿色 **TableSnap Pro** 图标即可实时高亮抓取、清洗并导出！

---

## 2. 接入 Creem 收全球美金 → 大陆个人支付宝直提（5 分钟）
1. 注册并登录 [creem.io](https://www.creem.io/)（中国大陆个人可直接绑定支付宝提现，无需注册海外公司）。
2. 新建一个一次性付费产品：
   - **Product Name**: `TableSnap Pro — Lifetime License`
   - **Price**: `9 USD`（One-time payment）
   - **Enable License Keys**: **打开**（设为单 Key 允许激活 3 台设备，足够用户公司+家用电脑，同时防滥用）。
3. 复制两个值：
   - 你的 **Checkout Link**（例如 `https://www.creem.io/payment/prod_xxxx`）
   - 你的 **Creem API Key**（在 Developers → API Keys 里生成）

---

## 3. 免费部署 Cloudflare Worker 许可证验证服务（2 分钟，0 美元/月）
Cloudflare Workers 免费版每天 10 万次请求，足够支撑几万付费用户，且能保护你的 Creem API Key 不泄露在插件源码里：

```bash
cd /Users/zhaoziting/.gemini/antigravity/scratch/tablesnap-pro/worker
npx wrangler login
npx wrangler secret put CREEM_API_KEY
npx wrangler deploy
```

部署成功后拿到 Worker 地址（例如 `https://tablesnap-license-worker.xxx.workers.dev`），填回两个位置：
1. `extension/src/config.js` 的 `CHECKOUT_URL` 与 `LICENSE_API_BASE`
2. `landing/index.html` 里的两个 Creem 购买链接
然后重新跑一遍打包命令更新上传包：
```bash
cd /Users/zhaoziting/.gemini/antigravity/scratch/tablesnap-pro
python3 tests/build_assets_and_package.py
```

---

## 4. 免费上线官网落地页 + 隐私政策（2 分钟，0 美元/月）
把 `/Users/zhaoziting/.gemini/antigravity/scratch/tablesnap-pro/landing` 目录直接拖进 **Cloudflare Pages**（或 Vercel / GitHub Pages）即可秒上线，拿到：
- 官网首页：`https://你的域名/`
- Chrome 商店必填的隐私政策页：`https://你的域名/privacy.html`

---

## 5. 上传 Chrome 应用商店（5 分钟，仅需谷歌开发者一次性 5 美元注册费）
打开 [Chrome Web Store Developer Dashboard](https://chrome.google.com/webstore/devconsole)：
- **上传安装包**：`dist/tablesnap-pro-v1.0.0.zip`
- **上传宣传图**：`store-assets/promo-1-hero-1280x800.png`、`store-assets/promo-2-features-1280x800.png`、`store-assets/tile-440x280.png`
- **英文商店简介（直接复制）**：
```text
TableSnap Pro detects any HTML table, ARIA data grid, or repeating web list in one click, cleans messy formatting locally in your browser, and exports formula-ready Excel (.xlsx), CSV, Markdown, JSON, or SQL.

100% LOCAL & PRIVATE
- Uses minimal activeTab permission only when you click the extension icon
- Zero background scripts, zero tracking, zero data sent to external servers

FREE FEATURES
- Auto-detect HTML tables, Notion/Airtable ARIA grids & repeating product/directory lists
- Live green on-page highlighter & real-time keyword search filter
- Auto-trim whitespace, remove empty rows & deduplicate rows
- 1-click copy for Excel/Google Sheets (TSV) and Markdown
- Export UTF-8 CSV up to 50 rows

PRO LIFETIME ($9 one-time, no subscription)
- Unlimited rows
- Styled native Excel (.xlsx) export with frozen headers, AutoFilter, auto-fit column widths & real numeric cell typing
- Multi-Page Append to merge paginated web tables automatically
- Strip currency symbols ($189.00 -> 189.00) & extract hidden hyperlinks into dedicated URL columns
- Export structured JSON & SQL INSERT scripts
```
- **Chrome 商店权限解释（直接复制防拒审）**：
  - `activeTab`: *Used solely when the user explicitly clicks the toolbar icon to scan tables/lists in the active tab.*
  - `scripting`: *Injects the lightweight DOM table extractor on-demand into the active tab only after user click.*
  - `storage`: *Stores the user's local Pro license activation status.*
  - `host_permissions (workers.dev)`: *Calls our license verification proxy endpoint only when a user activates or validates a Pro license key.*

---

## 6. 首日免费出海引流文案（直接复制发 4 个高转化阵地）

### ① Hacker News (`Show HN`) / Reddit (`r/SideProject`, `r/chrome_extensions`, `r/excel`)
- **Title**: `Show HN: I built a 100% local Chrome extension to turn any web table/list into styled Excel (.xlsx) without a subscription`
- **Body**:
```text
I got tired of web scraper extensions asking for $29/mo subscriptions and broad "<all_urls>" permissions just to export a clean spreadsheet from a webpage.

So I built TableSnap Pro (Manifest V3, ~37KB total, zero external bloat):
- Auto-detects HTML tables, ARIA grids (Notion/React), and repeating product/directory card lists
- Cleans duplicates, strips currency symbols ($1,299.50 -> numeric 1299.50), and extracts hidden URLs locally in your browser
- Writes real styled OpenXML .xlsx spreadsheets (frozen header, AutoFilter, auto-width, numeric cells) in pure JS with zero cloud uploads
- Multi-page append button so you can click Next on paginated tables and merge everything cleanly

Free tier covers full detection, cleaning, Markdown/Sheets copy, and CSV up to 50 rows. Pro is a simple $9 one-time lifetime unlock (no recurring subscription).

Live interactive demo: [你的 Cloudflare Pages 链接]
Chrome Web Store: [你的商店链接]

Happy to answer any technical questions about the pure-JS OOXML .xlsx generator or DOM list detector!
```

### ② X (Twitter) 首发帖
```text
Built a tiny 37KB Chrome extension that turns ANY web table, ARIA grid, or product list into a formula-ready Excel (.xlsx) file in 1 click.

- 100% local (no cloud uploads, no broad permissions)
- Multi-page pagination append + auto-dedup
- Strips $ currency to real Excel numbers
- Copies Markdown / exports JSON & SQL
- Free tier + $9 one-time Pro (zero subscriptions)

Try the live demo: [你的链接]
```
*(顺手把 `tablesnap-pro` 开源或精选核心模块放到 GitHub，并直接当成你 **Fiverr / Upwork 作品集里的真实上线商业产品**，接外包单单价立刻翻倍！)*
