# TableSnap Pro — 实时链接出海引流发帖包（零占位符，直接复制发！）

- **公开英文官网 + 在线交互 Demo**：https://zhaoziting733-bot.github.io/tablesnap-pro/
- **9 美元 Gumroad 正式购买页**：https://zhaozit.gumroad.com/l/tablesnap-pro
- **GitHub 项目页**：https://github.com/zhaoziting733-bot/tablesnap-pro

---

## 阵地 1：Hacker News (`Show HN`) — 程序员/数据分析师转化率最高（打开 https://news.ycombinator.com/submit）

- **title**:
```text
Show HN: TableSnap Pro – 37KB local Chrome extension to turn web tables/lists into styled .xlsx
```
- **url**:
```text
https://zhaoziting733-bot.github.io/tablesnap-pro/
```
- **发完后立刻在自己帖子下留的第一条作者评论（HN 最关键的加分项！）**:
```text
Hi HN! I built TableSnap Pro because I got tired of web scraper extensions asking for $29/month subscriptions and invasive "<all_urls>" background permissions just to grab a clean spreadsheet from a webpage.

Some technical details if you're curious:
- Pure Manifest V3, ~37KB zipped, zero external runtime dependencies. Uses only `activeTab` + on-demand `scripting` when you click the toolbar icon.
- Wrote a standalone pure-JS OpenXML `.xlsx` generator (IEEE CRC32 + ZIP + SpreadsheetML styles, frozen header row, Excel AutoFilter, auto-fitted column widths, numeric cell typing that preserves leading-zero zip/ID strings).
- Detects HTML `<table>` (handling colspan/rowspan), ARIA `[role="grid"]` (Notion/React/Airtable), and repeating card/list DOM patterns via structural sibling signatures.
- Includes multi-page pagination append + deduplication, currency-to-number stripping (`$1,299.50` -> `1299.50`), hidden hyperlink column extraction, and Markdown/TSV/CSV/JSON/SQL export.

Source & tests (Node unit tests + Python OOXML schema check): https://github.com/zhaoziting733-bot/tablesnap-pro
Live browser demo right on the page above, and a $9 one-time lifetime Pro package on Gumroad (no subscriptions): https://zhaozit.gumroad.com/l/tablesnap-pro

Would love any feedback on tricky tables or edge cases!
```

---

## 阵地 2：X (Twitter) 首发帖（附带 `store-assets/promo-1-hero-1280x800.png`）

```text
Just shipped TableSnap Pro — a tiny 37KB Chrome extension that turns ANY web table, Notion/ARIA grid, or product list into a formula-ready Excel (.xlsx) file in 1 click.

- 100% local & private (zero cloud uploads)
- Multi-page append + cross-page dedup
- Strips $ currency to real Excel numbers
- Copies Markdown / exports CSV, JSON & SQL
- $9 one-time lifetime license (zero subscriptions)

Try the live demo: https://zhaoziting733-bot.github.io/tablesnap-pro/
Get it on Gumroad: https://zhaozit.gumroad.com/l/tablesnap-pro
```

---

## 阵地 3：Reddit（`r/SideProject`、`r/chrome_extensions`、`r/excel`、`r/dataanalysis`）

- **Title**:
```text
I built a 37KB 100% local Chrome extension that turns any web table or repeating list into styled Excel (.xlsx) — no subscription
```
- **Body**:
```text
Every time I needed to pull a pricing table or directory list into Excel, copy-paste broke the columns and existing scraper extensions wanted $20–$30/month + broad permissions.

So I built TableSnap Pro:
- Detects HTML tables, ARIA grids (Notion/React), and repeating product/directory lists with live on-page highlighting
- Cleans whitespace, removes duplicate rows, converts `$1,299.50` -> numeric `1299.50`, and extracts hidden URLs into their own column
- Multi-page append button to merge paginated lists cleanly
- Exports real styled `.xlsx` (frozen header, AutoFilter, auto-width, real numbers for SUM/AVERAGE), plus CSV, Markdown, JSON, and SQL
- 100% local in your browser (minimal `activeTab` permission only)

Try the interactive demo here: https://zhaoziting733-bot.github.io/tablesnap-pro/
Lifetime Pro build ($9 one-time, no recurring fee): https://zhaozit.gumroad.com/l/tablesnap-pro

Happy to hear any edge-case websites you want me to test it on!
```

---

## 阵地 4：中文程序员/独立开发者社区（V2EX「分享创造」 / 即刻 / 小红书）

- **标题**：`写了个 37KB 纯本地 Chrome 插件 TableSnap Pro：网页表格/商品列表一键清洗并导出真 Excel (.xlsx)`
- **正文**：
```text
平时抓网页表格、Notion/React 数据表或者商品列表贴进 Excel 经常格式全乱，市面上的采集插件又要月付几十刀还要全站权限。

干脆自己用纯 JS 撸了个 37KB 零依赖的 MV3 Chrome 插件 TableSnap Pro（完全本地运行，不上传任何网页数据）：
- 自动识别标准 HTML 表格、ARIA 数据网格、以及电商/目录类重复卡片列表，网页实时绿框高亮
- 纯 JS 手写 OpenXML 生成真 .xlsx（带冻结表头、AutoFilter 筛选、自动列宽、货币符号转真数值方便直接 SUM）
- 支持多页翻页追加合并 + 自动去重 + 提取隐藏链接列
- 同时支持一键复制 Markdown / Google Sheets，或导出 CSV / JSON / SQL

在线可交互 Demo：https://zhaoziting733-bot.github.io/tablesnap-pro/
GitHub 仓库（含单元测试与 OOXML 校验）：https://github.com/zhaoziting733-bot/tablesnap-pro
Gumroad 9 美元买断版：https://zhaozit.gumroad.com/l/tablesnap-pro

欢迎大家试用提建议，如果有难抓的网页表格欢迎贴出来我来适配！
```
