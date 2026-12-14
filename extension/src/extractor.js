/**
 * In-page DOM Scanner & Highlighter for TableSnap Pro.
 * Injected on-demand via chrome.scripting.executeScript (requires only activeTab).
 * Detects:
 *   1. Standard HTML <table> (with colspan/rowspan awareness & link extraction)
 *   2. ARIA data grids ([role="table"], [role="grid"])
 *   3. Repeating structured card/list grids (e-commerce, directories, feeds)
 */
(function initTableSnapExtractor() {
  if (window.__TABLESNAP_EXTRACTOR__) return;

  const HIGHLIGHT_ID = "__tablesnap_highlight_overlay__";

  function cleanText(str) {
    return String(str || "")
      .replace(/\u00A0/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function isVisible(el) {
    if (!el || !el.getBoundingClientRect) return false;
    const style = window.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") {
      return false;
    }
    const rect = el.getBoundingClientRect();
    return rect.width > 20 && rect.height > 15;
  }

  function extractCellLink(cell) {
    const a = cell.querySelector("a[href]");
    if (!a) return "";
    const href = a.href || a.getAttribute("href") || "";
    if (!href || href.startsWith("javascript:")) return "";
    return href;
  }

  function extractHtmlTable(table) {
    const rawRows = Array.from(table.querySelectorAll("tr")).filter((tr) => {
      // Only include rows belonging directly to this table (not nested tables)
      return tr.closest("table") === table && isVisible(tr);
    });
    if (rawRows.length < 2) return null;

    const matrix = [];
    const linkMatrix = [];
    const occupied = [];

    for (let r = 0; r < rawRows.length; r++) {
      const cells = Array.from(rawRows[r].children).filter(
        (el) => el.tagName === "TD" || el.tagName === "TH"
      );
      if (cells.length === 0) continue;

      const rowVals = matrix[r] || [];
      const rowLinks = linkMatrix[r] || [];
      occupied[r] = occupied[r] || [];

      let colIdx = 0;
      for (const cell of cells) {
        while (occupied[r][colIdx]) colIdx++;
        const colspan = Math.max(1, Math.min(20, parseInt(cell.getAttribute("colspan") || "1", 10) || 1));
        const rowspan = Math.max(1, Math.min(20, parseInt(cell.getAttribute("rowspan") || "1", 10) || 1));
        const text = cleanText(cell.innerText || cell.textContent);
        const link = extractCellLink(cell);

        for (let dr = 0; dr < rowspan; dr++) {
          const trIdx = r + dr;
          matrix[trIdx] = matrix[trIdx] || [];
          linkMatrix[trIdx] = linkMatrix[trIdx] || [];
          occupied[trIdx] = occupied[trIdx] || [];
          for (let dc = 0; dc < colspan; dc++) {
            const tcIdx = colIdx + dc;
            occupied[trIdx][tcIdx] = true;
            matrix[trIdx][tcIdx] = dr === 0 && dc === 0 ? text : (dc === 0 ? text : "");
            linkMatrix[trIdx][tcIdx] = dr === 0 && dc === 0 ? link : "";
          }
        }
        colIdx += colspan;
      }
    }

    const validRows = [];
    const validLinks = [];
    for (let i = 0; i < matrix.length; i++) {
      const row = matrix[i];
      if (!row || row.every((c) => !c)) continue;
      validRows.push(row);
      validLinks.push(linkMatrix[i] || []);
    }

    if (validRows.length < 2) return null;
    const maxCols = Math.max(...validRows.map((r) => r.length));
    if (maxCols < 2) return null;

    // Check if first row looks like a header
    const firstTr = rawRows[0];
    const hasHeaderTag =
      Boolean(table.querySelector("thead")) ||
      Array.from(firstTr.children).some((c) => c.tagName === "TH");

    let headers;
    let bodyRows;
    let bodyLinks;
    if (hasHeaderTag || validRows.length >= 2) {
      headers = validRows[0].map((h, i) => h || `Column ${i + 1}`);
      bodyRows = validRows.slice(1);
      bodyLinks = validLinks.slice(1);
    } else {
      headers = Array.from({ length: maxCols }, (_, i) => `Column ${i + 1}`);
      bodyRows = validRows;
      bodyLinks = validLinks;
    }

    const caption = cleanText(table.querySelector("caption")?.textContent || "");
    const label = caption || table.getAttribute("aria-label") || headers.slice(0, 3).join(" · ");

    return {
      kind: "table",
      label: label.slice(0, 60) || "HTML Table",
      headers,
      rows: bodyRows,
      links: bodyLinks,
      element: table
    };
  }

  function extractAriaGrid(grid) {
    const rows = Array.from(grid.querySelectorAll('[role="row"]')).filter(
      (r) => r.closest('[role="grid"], [role="table"]') === grid && isVisible(r)
    );
    if (rows.length < 2) return null;

    const extracted = [];
    const links = [];
    for (const row of rows) {
      const cells = Array.from(
        row.querySelectorAll('[role="columnheader"], [role="rowheader"], [role="gridcell"], [role="cell"]')
      );
      if (cells.length < 2) continue;
      extracted.push(cells.map((c) => cleanText(c.innerText || c.textContent)));
      links.push(cells.map((c) => extractCellLink(c)));
    }
    if (extracted.length < 2) return null;

    return {
      kind: "grid",
      label: (grid.getAttribute("aria-label") || extracted[0].slice(0, 3).join(" · ")).slice(0, 60) || "Data Grid",
      headers: extracted[0].map((h, i) => h || `Column ${i + 1}`),
      rows: extracted.slice(1),
      links: links.slice(1),
      element: grid
    };
  }

  function extractCardFields(item) {
    // Gather meaningful text leaves inside a repeating card/list item
    const parts = [];
    const links = [];
    const seenText = new Set();

    const candidates = item.querySelectorAll("h1,h2,h3,h4,h5,a,p,span,div,li,td,time,strong");
    for (const el of candidates) {
      if (!isVisible(el)) continue;
      // Only take near-leaf text nodes to avoid duplicating whole card text
      const childBlocks = el.querySelectorAll("div,p,h1,h2,h3,h4,h5,ul,ol,table");
      if (childBlocks.length > 0) continue;
      const text = cleanText(el.innerText || el.textContent);
      if (!text || text.length > 220 || seenText.has(text)) continue;
      seenText.add(text);
      parts.push(text);
      const a = el.tagName === "A" ? el : el.closest("a[href]");
      links.push(a && a.href && !a.href.startsWith("javascript:") ? a.href : "");
      if (parts.length >= 8) break;
    }

    if (parts.length === 0) {
      const fallback = cleanText(item.innerText || item.textContent);
      if (fallback) {
        parts.push(fallback.slice(0, 220));
        links.push(extractCellLink(item));
      }
    }
    return { parts, links };
  }

  function detectRepeatingLists(existingElements) {
    const results = [];
    const containers = document.querySelectorAll("ul, ol, section, main, div");

    for (const container of containers) {
      if (!isVisible(container)) continue;
      if (existingElements.some((ex) => ex.contains(container) || container.contains(ex))) continue;
      if (container.closest("nav, header, footer, aside")) continue;

      const children = Array.from(container.children).filter(
        (c) => isVisible(c) && !["SCRIPT", "STYLE", "NOSCRIPT", "HR"].includes(c.tagName)
      );
      if (children.length < 4 || children.length > 250) continue;

      // Group children by structural signature (tag + primary class)
      const sigMap = new Map();
      for (const child of children) {
        const cls = typeof child.className === "string"
          ? child.className.trim().split(/\s+/).slice(0, 2).join(".")
          : "";
        const sig = `${child.tagName}:${cls}`;
        if (!sigMap.has(sig)) sigMap.set(sig, []);
        sigMap.get(sig).push(child);
      }

      for (const group of sigMap.values()) {
        if (group.length < 4) continue;
        // Ensure cards actually have multiple structured fields (not plain nav links)
        const parsed = group.map(extractCardFields).filter((p) => p.parts.length >= 2);
        if (parsed.length < 4) continue;

        const maxCols = Math.min(8, Math.max(...parsed.map((p) => p.parts.length)));
        if (maxCols < 2) continue;

        const headers = Array.from({ length: maxCols }, (_, i) =>
          i === 0 ? "Title / Item" : `Field ${i + 1}`
        );
        const rows = parsed.map((p) => {
          const r = p.parts.slice(0, maxCols);
          while (r.length < maxCols) r.push("");
          return r;
        });
        const links = parsed.map((p) => {
          const l = p.links.slice(0, maxCols);
          while (l.length < maxCols) l.push("");
          return l;
        });

        results.push({
          kind: "list",
          label: `Detected List (${rows.length} items)`,
          headers,
          rows,
          links,
          element: container
        });
        existingElements.push(container);
        break;
      }

      if (results.length >= 4) break;
    }
    return results;
  }

  let cachedTargets = [];

  function scanPage() {
    cachedTargets = [];
    const seenElements = [];

    // 1. HTML Tables
    for (const table of document.querySelectorAll("table")) {
      if (!isVisible(table)) continue;
      const item = extractHtmlTable(table);
      if (item) {
        cachedTargets.push(item);
        seenElements.push(table);
      }
    }

    // 2. ARIA Grids
    for (const grid of document.querySelectorAll('[role="grid"], [role="table"]')) {
      if (!isVisible(grid) || seenElements.some((el) => el.contains(grid) || grid.contains(el))) continue;
      const item = extractAriaGrid(grid);
      if (item) {
        cachedTargets.push(item);
        seenElements.push(grid);
      }
    }

    // 3. Repeating Lists / Card Grids
    const lists = detectRepeatingLists(seenElements);
    cachedTargets.push(...lists);

    // Sort by data richness (rows * cols descending)
    cachedTargets.sort((a, b) => (b.rows.length * b.headers.length) - (a.rows.length * a.headers.length));

    return {
      pageTitle: document.title || location.hostname,
      pageUrl: location.href,
      datasets: cachedTargets.map((item, index) => ({
        id: index,
        kind: item.kind,
        label: item.label,
        headers: item.headers,
        rows: item.rows,
        links: item.links
      }))
    };
  }

  function highlightTarget(index) {
    clearHighlight();
    const target = cachedTargets[index];
    if (!target || !target.element) return;

    const el = target.element;
    el.scrollIntoView({ behavior: "smooth", block: "center" });

    const updateRect = () => {
      const rect = el.getBoundingClientRect();
      let box = document.getElementById(HIGHLIGHT_ID);
      if (!box) {
        box = document.createElement("div");
        box.id = HIGHLIGHT_ID;
        box.style.cssText = [
          "position: fixed",
          "z-index: 2147483647",
          "pointer-events: none",
          "border: 2.5px solid #10B981",
          "background: rgba(16, 185, 129, 0.10)",
          "border-radius: 8px",
          "box-shadow: 0 0 0 4px rgba(16, 185, 129, 0.18)",
          "transition: all 0.15s ease"
        ].join(";");
        const badge = document.createElement("div");
        badge.style.cssText = [
          "position: absolute",
          "top: -26px",
          "left: 0",
          "background: #10B981",
          "color: #052E16",
          "font: 700 11px/1 -apple-system, BlinkMacSystemFont, sans-serif",
          "padding: 5px 10px",
          "border-radius: 6px",
          "white-space: nowrap",
          "box-shadow: 0 4px 12px rgba(0,0,0,0.25)"
        ].join(";");
        badge.textContent = `TableSnap · ${target.rows.length} rows × ${target.headers.length} cols`;
        box.appendChild(badge);
        document.documentElement.appendChild(box);
      }
      box.style.top = `${Math.max(28, rect.top)}px`;
      box.style.left = `${Math.max(4, rect.left)}px`;
      box.style.width = `${Math.min(window.innerWidth - 8, rect.width)}px`;
      box.style.height = `${Math.min(window.innerHeight - 32, rect.height)}px`;
    };

    setTimeout(updateRect, 120);
  }

  function clearHighlight() {
    const existing = document.getElementById(HIGHLIGHT_ID);
    if (existing) existing.remove();
  }

  window.__TABLESNAP_EXTRACTOR__ = {
    scanPage,
    highlightTarget,
    clearHighlight
  };
})();
