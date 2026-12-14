# TableSnap Pro — One-Click Web Table & List to Clean Excel (.xlsx) / CSV

[![Live Interactive Demo](https://img.shields.io/badge/Live_Demo-Try_Now-10b981?style=for-the-badge)](https://zhaoziting733-bot.github.io/tablesnap-pro/)
[![Get Pro Lifetime ($9)](https://img.shields.io/badge/Get_Pro_Lifetime-$9_on_Gumroad-38bdf8?style=for-the-badge)](https://zhaozit.gumroad.com/l/tablesnap-pro)

![TableSnap Pro Overview](store-assets/promo-1-hero-1280x800.png)

Turn any HTML `<table>`, ARIA data grid (Notion / React / Airtable), or repeating product/directory list into a clean, formula-ready **Excel (.xlsx)**, **CSV**, **Markdown**, **JSON**, or **SQL** file in 1 click — **100% locally in your Chrome browser**.

## Live Links
- **Website & Interactive Demo:** https://zhaoziting733-bot.github.io/tablesnap-pro/
- **Download Pro Package & Lifetime License ($9 one-time, zero subscriptions):** https://zhaozit.gumroad.com/l/tablesnap-pro
- **Companion Python Bundle — ScrapeKit Pro (5 Production Scraping & AI Templates, $19):** https://zhaozit.gumroad.com/l/scrapekit-pro
- **Full Storefront:** https://zhaozit.gumroad.com/
- **Privacy Policy:** https://zhaoziting733-bot.github.io/tablesnap-pro/privacy.html

## Why TableSnap Pro?
- **100% Local & Private:** Uses minimal Manifest V3 permissions (`activeTab`, `scripting`, `storage`). Zero background scripts, zero cloud uploads.
- **Smart Auto-Detection:** Detects standard `<table>` (including `colspan`/`rowspan`), ARIA `[role="grid"]` / `[role="table"]`, and repeating e-commerce/directory card grids with live green on-page highlighting.
- **Pure-JS Styled Excel (`.xlsx`) Writer:** Zero bloated libraries (~37 KB total extension). Generates real OpenXML `.xlsx` files with frozen dark header rows, Excel AutoFilter, auto-sized columns, and numeric cell typing so `SUM()` works immediately.
- **Multi-Page Append & Cleaning:** Click Next on paginated lists, hit **+ Append Page** to merge & deduplicate across pages, strip currency symbols (`$1,299.50` → `1299.50`), and extract hidden clickable URLs into dedicated columns.

![TableSnap Pro Features](store-assets/promo-2-features-1280x800.png)

## Quick 15-Second Install (Chrome)
1. Download `tablesnap-pro-v1.0.0.zip` from [Gumroad](https://zhaozit.gumroad.com/l/tablesnap-pro) (or clone this repo).
2. Open `chrome://extensions` and enable **Developer mode** (top right).
3. Click **Load unpacked** and select `extension/` (or the unzipped folder).
4. Open any webpage with a table or listing and click the **TableSnap Pro** icon.

## Run Automated Tests
```bash
node tests/run_tests.mjs
python3 tests/verify_xlsx.py
```
