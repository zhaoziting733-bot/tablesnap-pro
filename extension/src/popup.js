import { CONFIG } from "./config.js";
import { cleanDataset, mergeDatasets, toCSV, toJSON, toMarkdown, toSQL, toTSV } from "./data-engine.js";
import { buildXlsxBytes } from "./xlsx-writer.js";
import { activateLicense, deactivateLicense, getLicenseState } from "./license.js";

const state = {
  tabId: null,
  pageTitle: "",
  datasets: [],
  selectedIndex: 0,
  accumulated: null,
  accumulatedPages: 0,
  isPro: false
};

const els = {
  planBadge: document.getElementById("plan-badge"),
  pageMeta: document.getElementById("page-meta"),
  sourcePills: document.getElementById("source-pills"),
  filterInput: document.getElementById("filter-input"),
  optClean: document.getElementById("opt-clean"),
  optDedup: document.getElementById("opt-dedup"),
  optCurrency: document.getElementById("opt-currency"),
  optLinks: document.getElementById("opt-links"),
  statsText: document.getElementById("stats-text"),
  btnAppend: document.getElementById("btn-append"),
  btnClearMerge: document.getElementById("btn-clear-merge"),
  emptyState: document.getElementById("empty-state"),
  previewTable: document.getElementById("preview-table"),
  toast: document.getElementById("toast"),
  proModal: document.getElementById("pro-modal"),
  checkoutLink: document.getElementById("checkout-link"),
  licenseInput: document.getElementById("license-input"),
  licenseMsg: document.getElementById("license-msg"),
  licenseActiveBar: document.getElementById("license-active-bar"),
  btnPro: document.getElementById("btn-pro")
};

let toastTimer = null;
function showToast(msg, isWarn = false) {
  els.toast.textContent = msg;
  els.toast.style.background = isWarn ? "#f59e0b" : "#10b981";
  els.toast.classList.remove("hidden");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => els.toast.classList.add("hidden"), 2400);
}

function updateProUI() {
  els.checkoutLink.href = CONFIG.CHECKOUT_URL;
  if (state.isPro) {
    els.planBadge.textContent = "PRO";
    els.planBadge.className = "badge-pro";
    els.btnPro.textContent = "Pro Active";
    els.licenseActiveBar.classList.remove("hidden");
    document.querySelectorAll(".mini-pro, .mini-pro-dark").forEach((el) => el.classList.add("hidden"));
  } else {
    els.planBadge.textContent = "FREE";
    els.planBadge.className = "badge-free";
    els.btnPro.textContent = "Upgrade Pro";
    els.licenseActiveBar.classList.add("hidden");
    document.querySelectorAll(".mini-pro, .mini-pro-dark").forEach((el) => el.classList.remove("hidden"));
  }
}

function requirePro(featureName) {
  if (state.isPro) return true;
  els.licenseMsg.textContent = `${featureName} is a Pro feature (${CONFIG.PRICE_LABEL}).`;
  els.proModal.classList.remove("hidden");
  return false;
}

function getActiveRawDataset() {
  if (state.accumulated) return state.accumulated;
  return state.datasets[state.selectedIndex] || null;
}

function getProcessedDataset() {
  const raw = getActiveRawDataset();
  if (!raw) return null;
  return cleanDataset(raw, {
    trimWhitespace: els.optClean.checked,
    removeEmptyRows: els.optClean.checked,
    deduplicate: els.optDedup.checked,
    stripCurrency: state.isPro && els.optCurrency.checked,
    includeLinks: state.isPro && els.optLinks.checked,
    filterText: els.filterInput.value
  });
}

function renderSourcePills() {
  els.sourcePills.innerHTML = "";
  if (state.datasets.length === 0) {
    const span = document.createElement("span");
    span.style.color = "#64748b";
    span.textContent = "No tables or lists found on this page";
    els.sourcePills.appendChild(span);
    return;
  }

  state.datasets.forEach((ds, idx) => {
    const btn = document.createElement("button");
    btn.className = `source-pill${idx === state.selectedIndex && !state.accumulated ? " active" : ""}`;
    const icon = ds.kind === "table" ? "⊞" : ds.kind === "grid" ? "▦" : "☰";
    btn.textContent = `${icon} ${ds.label.slice(0, 24)} (${ds.rows.length})`;
    btn.addEventListener("click", () => {
      state.selectedIndex = idx;
      state.accumulated = null;
      state.accumulatedPages = 0;
      els.btnClearMerge.classList.add("hidden");
      renderSourcePills();
      renderPreview();
      highlightOnPage(idx);
    });
    btn.addEventListener("mouseenter", () => highlightOnPage(idx));
    els.sourcePills.appendChild(btn);
  });
}

function renderPreview() {
  const processed = getProcessedDataset();
  if (!processed || processed.headers.length === 0) {
    els.emptyState.classList.remove("hidden");
    els.previewTable.classList.add("hidden");
    els.statsText.textContent = "0 rows × 0 cols";
    return;
  }

  els.emptyState.classList.add("hidden");
  els.previewTable.classList.remove("hidden");

  const { headers, rows, stats } = processed;
  const pageTag = state.accumulatedPages > 0 ? ` · ${state.accumulatedPages} pages merged` : "";
  const dedupTag = stats.removedDuplicates > 0 ? ` · -${stats.removedDuplicates} dupes` : "";
  const limitTag = !state.isPro && rows.length > CONFIG.FREE_ROW_LIMIT
    ? ` (Free exports first ${CONFIG.FREE_ROW_LIMIT})`
    : "";
  els.statsText.textContent = `${rows.length} rows × ${headers.length} cols${pageTag}${dedupTag}${limitTag}`;

  // Render up to 100 rows smoothly in popup preview
  const previewRows = rows.slice(0, 100);
  const thead = document.createElement("thead");
  const headTr = document.createElement("tr");
  headers.forEach((h) => {
    const th = document.createElement("th");
    th.textContent = h;
    th.title = h;
    headTr.appendChild(th);
  });
  thead.appendChild(headTr);

  const tbody = document.createElement("tbody");
  previewRows.forEach((row) => {
    const tr = document.createElement("tr");
    headers.forEach((_, c) => {
      const td = document.createElement("td");
      const val = row[c] ?? "";
      td.textContent = val;
      td.title = val;
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });

  els.previewTable.innerHTML = "";
  els.previewTable.appendChild(thead);
  els.previewTable.appendChild(tbody);
}

async function highlightOnPage(index) {
  if (!state.tabId || typeof chrome === "undefined" || !chrome.scripting) return;
  try {
    await chrome.scripting.executeScript({
      target: { tabId: state.tabId },
      func: (idx) => window.__TABLESNAP_EXTRACTOR__?.highlightTarget(idx),
      args: [index]
    });
  } catch {
    // Restricted page (chrome:// etc.)
  }
}

async function scanActiveTab() {
  if (typeof chrome === "undefined" || !chrome.tabs) {
    // Demo fallback when previewed standalone outside Chrome extension context
    state.pageTitle = "TableSnap Standalone Preview";
    state.datasets = [
      {
        id: 0,
        kind: "table",
        label: "Sample Pricing Table",
        headers: ["Product", "Price", "Stock", "Rating"],
        rows: [
          ["Pro Noise-Canceling Headset", "$189.00", "In Stock", "4.8"],
          ["USB-C 140W GaN Charger", "$64.99", "In Stock", "4.7"],
          ["Mechanical Wireless Keyboard", "$129.50", "Low (4)", "4.9"],
          ["4K Ultra-Wide Monitor", "$419.00", "In Stock", "4.6"]
        ],
        links: [
          ["https://example.com/headset", "", "", ""],
          ["https://example.com/charger", "", "", ""],
          ["https://example.com/keyboard", "", "", ""],
          ["https://example.com/monitor", "", "", ""]
        ]
      }
    ];
    els.pageMeta.textContent = state.pageTitle;
    renderSourcePills();
    renderPreview();
    return;
  }

  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab || !tab.id || !/^https?:|^file:/i.test(tab.url || "")) {
      els.pageMeta.textContent = "Open any http(s) webpage to scan";
      renderSourcePills();
      renderPreview();
      return;
    }

    state.tabId = tab.id;
    await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      files: ["src/extractor.js"]
    });

    const [{ result }] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => window.__TABLESNAP_EXTRACTOR__?.scanPage()
    });

    state.pageTitle = result?.pageTitle || tab.title || "Current Page";
    state.datasets = result?.datasets || [];
    state.selectedIndex = 0;
    els.pageMeta.textContent = state.pageTitle;
    renderSourcePills();
    renderPreview();
    if (state.datasets.length > 0) highlightOnPage(0);
  } catch (err) {
    els.pageMeta.textContent = "Cannot access this restricted page";
    console.error(err);
  }
}

function getExportRows(processed) {
  if (state.isPro || processed.rows.length <= CONFIG.FREE_ROW_LIMIT) {
    return { rows: processed.rows, truncated: false };
  }
  return { rows: processed.rows.slice(0, CONFIG.FREE_ROW_LIMIT), truncated: true };
}

function safeFilename(ext) {
  const base = (state.pageTitle || "tablesnap")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 36) || "tablesnap";
  return `${base}.${ext}`;
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

// Event bindings
document.getElementById("btn-rescan").addEventListener("click", scanActiveTab);
els.btnPro.addEventListener("click", () => {
  els.licenseMsg.textContent = "";
  els.proModal.classList.remove("hidden");
});
document.getElementById("btn-close-modal").addEventListener("click", () => {
  els.proModal.classList.add("hidden");
});

els.filterInput.addEventListener("input", renderPreview);
els.optClean.addEventListener("change", renderPreview);
els.optDedup.addEventListener("change", renderPreview);

els.optCurrency.addEventListener("change", () => {
  if (els.optCurrency.checked && !requirePro("Currency-to-number cleaning")) {
    els.optCurrency.checked = false;
    return;
  }
  renderPreview();
});

els.optLinks.addEventListener("change", () => {
  if (els.optLinks.checked && !requirePro("Hidden URL extraction")) {
    els.optLinks.checked = false;
    return;
  }
  renderPreview();
});

els.btnAppend.addEventListener("click", () => {
  if (!requirePro("Multi-page pagination capture")) return;
  const current = state.datasets[state.selectedIndex];
  if (!current) return showToast("No table selected to append", true);
  state.accumulated = mergeDatasets(state.accumulated, current);
  state.accumulatedPages += 1;
  els.btnClearMerge.classList.remove("hidden");
  renderSourcePills();
  renderPreview();
  showToast(`Appended page #${state.accumulatedPages} (${state.accumulated.rows.length} total rows)`);
});

els.btnClearMerge.addEventListener("click", () => {
  state.accumulated = null;
  state.accumulatedPages = 0;
  els.btnClearMerge.classList.add("hidden");
  renderSourcePills();
  renderPreview();
  showToast("Reset multi-page buffer");
});

document.getElementById("btn-copy-tsv").addEventListener("click", async () => {
  const processed = getProcessedDataset();
  if (!processed) return showToast("Nothing to copy", true);
  const { rows, truncated } = getExportRows(processed);
  await navigator.clipboard.writeText(toTSV(processed.headers, rows));
  showToast(truncated ? `Copied first ${CONFIG.FREE_ROW_LIMIT} rows (Upgrade Pro for all)` : `Copied ${rows.length} rows for Excel/Sheets`);
});

document.getElementById("btn-copy-md").addEventListener("click", async () => {
  const processed = getProcessedDataset();
  if (!processed) return showToast("Nothing to copy", true);
  const { rows, truncated } = getExportRows(processed);
  await navigator.clipboard.writeText(toMarkdown(processed.headers, rows));
  showToast(truncated ? `Copied ${CONFIG.FREE_ROW_LIMIT} Markdown rows (Free cap)` : `Copied ${rows.length} Markdown rows`);
});

document.getElementById("btn-dl-csv").addEventListener("click", () => {
  const processed = getProcessedDataset();
  if (!processed) return showToast("Nothing to export", true);
  const { rows, truncated } = getExportRows(processed);
  const csv = toCSV(processed.headers, rows, true);
  downloadBlob(new Blob([csv], { type: "text/csv;charset=utf-8" }), safeFilename("csv"));
  showToast(truncated ? `Exported ${CONFIG.FREE_ROW_LIMIT} CSV rows (Upgrade Pro for unlimited)` : `Downloaded ${rows.length} CSV rows`);
});

document.getElementById("btn-dl-json").addEventListener("click", () => {
  if (!requirePro("JSON export")) return;
  const processed = getProcessedDataset();
  if (!processed) return showToast("Nothing to export", true);
  const json = toJSON(processed.headers, processed.rows);
  downloadBlob(new Blob([json], { type: "application/json;charset=utf-8" }), safeFilename("json"));
  showToast(`Downloaded ${processed.rows.length} JSON records`);
});

document.getElementById("btn-dl-sql").addEventListener("click", () => {
  if (!requirePro("SQL export")) return;
  const processed = getProcessedDataset();
  if (!processed) return showToast("Nothing to export", true);
  const sql = toSQL(processed.headers, processed.rows, state.pageTitle);
  downloadBlob(new Blob([sql], { type: "text/sql;charset=utf-8" }), safeFilename("sql"));
  showToast(`Downloaded SQL with ${processed.rows.length} INSERTs`);
});

document.getElementById("btn-dl-xlsx").addEventListener("click", () => {
  if (!requirePro("Native styled Excel (.xlsx) export")) return;
  const processed = getProcessedDataset();
  if (!processed) return showToast("Nothing to export", true);
  const bytes = buildXlsxBytes(processed.headers, processed.rows, "TableSnap");
  downloadBlob(
    new Blob([bytes], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }),
    safeFilename("xlsx")
  );
  showToast(`Downloaded styled Excel (.xlsx) · ${processed.rows.length} rows`);
});

document.getElementById("btn-activate").addEventListener("click", async () => {
  const key = els.licenseInput.value.trim();
  els.licenseMsg.style.color = "#94a3b8";
  els.licenseMsg.textContent = "Verifying license key…";
  const res = await activateLicense(key);
  if (res.ok) {
    state.isPro = true;
    updateProUI();
    renderPreview();
    els.licenseMsg.style.color = "#34d399";
    els.licenseMsg.textContent = "Pro activated! All unlimited features unlocked.";
    showToast("TableSnap Pro activated!");
  } else {
    els.licenseMsg.style.color = "#fca5a5";
    els.licenseMsg.textContent = res.error;
  }
});

document.getElementById("btn-deactivate").addEventListener("click", async () => {
  await deactivateLicense();
  state.isPro = false;
  updateProUI();
  renderPreview();
  els.licenseMsg.textContent = "License deactivated on this browser.";
});

// Cleanup page highlight when popup closes
window.addEventListener("unload", () => {
  if (state.tabId && typeof chrome !== "undefined" && chrome.scripting) {
    chrome.scripting.executeScript({
      target: { tabId: state.tabId },
      func: () => window.__TABLESNAP_EXTRACTOR__?.clearHighlight()
    }).catch(() => {});
  }
});

// Boot
(async function boot() {
  const lic = await getLicenseState();
  state.isPro = Boolean(lic.active);
  updateProUI();
  await scanActiveTab();
})();
