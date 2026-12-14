# TableSnap Pro — Web Table & List to Clean Excel (.xlsx) / CSV

Turn any HTML `<table>`, ARIA data grid (Notion / React / Airtable), or repeating product/directory list into a clean, formula-ready **Excel (.xlsx)**, **CSV**, **Markdown**, **JSON**, or **SQL** file in 1 click — **100% locally in your browser**.

## Highlights
- **100% Local & Private**: Uses minimal Manifest V3 permissions (`activeTab`, `scripting`, `storage`). Zero background trackers, zero cloud uploads.
- **Smart Auto-Detection**: Detects standard `<table>` (with `colspan`/`rowspan` support), ARIA grids, and repeating e-commerce/directory card grids with live on-page highlighting.
- **Native Styled Excel (`.xlsx`)**: Pure-JS zero-dependency OpenXML writer with frozen dark header row, Excel AutoFilter, auto-sized columns, and numeric cell typing.
- **Multi-Page Append & Cleaning**: Append paginated pages into one deduplicated dataset, strip currency symbols (`$1,299.50` → `1299.50`), and extract hidden clickable URLs into dedicated columns.
- **Zero-Server License Verification**: Uses a free-tier Cloudflare Worker (`worker/`) to validate Creem license keys securely.

## Quick Local Install (Chrome)
1. Open `chrome://extensions` and enable **Developer mode**.
2. Click **Load unpacked** and select `extension/`.
3. Open any page with a table or listing and click the **TableSnap Pro** icon.

## Verification
```bash
node tests/run_tests.mjs
python3 tests/verify_xlsx.py
```
