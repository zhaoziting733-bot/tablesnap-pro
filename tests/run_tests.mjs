import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { cleanDataset, mergeDatasets, stripCurrencyValue, toCSV, toJSON, toMarkdown, toSQL, toTSV } from "../extension/src/data-engine.js";
import { buildXlsxBytes } from "../extension/src/xlsx-writer.js";

// 1. Currency stripping
assert.equal(stripCurrencyValue("$1,299.50"), "1299.50");
assert.equal(stripCurrencyValue("US$19.99"), "19.99");
assert.equal(stripCurrencyValue("€49.00"), "49.00");
assert.equal(stripCurrencyValue("($42.50)"), "-42.50");
assert.equal(stripCurrencyValue("In Stock"), "In Stock");

// 2. Cleaning, deduplication, empty row removal, link extraction
const raw = {
  headers: ["  Product  ", "Price", "Status"],
  rows: [
    ["  Pro & Noise-Canceling <Headset> ", "$189.00", "In Stock"],
    ["", "   ", ""],
    ["Pro & Noise-Canceling <Headset>", "$189.00", "In Stock"], // duplicate
    ["USB-C 140W Charger", "$64.99", "Low (4)"],
    ["Zip Code Item", "01234", "Active"]
  ],
  links: [
    ["https://shop.example/headset", "", ""],
    ["", "", ""],
    ["https://shop.example/headset", "", ""],
    ["https://shop.example/charger", "", ""],
    ["https://shop.example/zip", "", ""]
  ]
};

const cleaned = cleanDataset(raw, {
  trimWhitespace: true,
  removeEmptyRows: true,
  deduplicate: true,
  stripCurrency: true,
  includeLinks: true
});

assert.deepEqual(cleaned.headers, ["Product", "Price", "Status", "Product (URL)"]);
assert.equal(cleaned.rows.length, 3);
assert.equal(cleaned.stats.removedEmpty, 1);
assert.equal(cleaned.stats.removedDuplicates, 1);
assert.equal(cleaned.rows[0][1], "189.00");
assert.equal(cleaned.rows[0][3], "https://shop.example/headset");
assert.equal(cleaned.rows[2][1], "01234"); // leading zero preserved

// 3. Multi-page merge
const merged = mergeDatasets(
  { headers: ["Name", "Price"], rows: [["A", "$10"]], links: [["", ""]] },
  { headers: ["Name", "Price", "Extra"], rows: [["B", "$20", "New"]], links: [["", "", ""]] }
);
assert.equal(merged.headers.length, 3);
assert.equal(merged.rows.length, 2);
assert.equal(merged.rows[0][2], "");
assert.equal(merged.rows[1][2], "New");

// 4. Exporters
const csv = toCSV(cleaned.headers, cleaned.rows, true);
assert.ok(csv.startsWith("\uFEFFProduct,Price,Status,Product (URL)"));
assert.ok(csv.includes("189.00"));

const tsv = toTSV(cleaned.headers, cleaned.rows);
assert.ok(tsv.includes("Product\tPrice\tStatus\tProduct (URL)"));

const md = toMarkdown(cleaned.headers, cleaned.rows);
assert.ok(md.includes("| Product | Price | Status | Product (URL) |"));

const json = JSON.parse(toJSON(cleaned.headers, cleaned.rows));
assert.equal(json.length, 3);
assert.equal(json[0].Price, "189.00");

const sql = toSQL(cleaned.headers, cleaned.rows, "Shop Report 2026");
assert.ok(sql.includes("CREATE TABLE IF NOT EXISTS shop_report_2026"));
assert.ok(sql.includes("189.00"));
assert.ok(sql.includes("'01234'")); // leading zero stays string in SQL

// 5. Real OOXML .xlsx binary generation
const xlsxBytes = buildXlsxBytes(cleaned.headers, cleaned.rows, "Market Report");
assert.ok(xlsxBytes instanceof Uint8Array);
assert.equal(xlsxBytes[0], 0x50); // 'P'
assert.equal(xlsxBytes[1], 0x4b); // 'K'
const outPath = path.resolve("tests/output_sample.xlsx");
fs.writeFileSync(outPath, xlsxBytes);
console.log(`ALL NODE UNIT TESTS PASSED! Wrote ${outPath} (${xlsxBytes.length} bytes)`);
