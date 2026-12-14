/**
 * Data cleaning, transformation, deduplication, and multi-format export engine.
 * Runs 100% locally in-browser with zero external dependencies.
 */

export function normalizeText(val) {
  return String(val ?? "")
    .replace(/\u00A0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function stripCurrencyValue(val) {
  const s = normalizeText(val);
  // Convert currency strings like "$1,299.50", "€49.00", "¥899", "US$19.99", "(42.50)" -> numeric string
  const negativeParen = /^\((.+)\)$/.exec(s);
  const inner = negativeParen ? negativeParen[1].trim() : s;
  const match = /^(?:US|CA|AU|HK|SG|NZ|CN|EU|GB)?\s*[$€£¥₹₩]\s*([0-9][0-9,]*(?:\.[0-9]+)?)$/.exec(inner);
  if (match) {
    const cleaned = match[1].replace(/,/g, "");
    return negativeParen ? `-${cleaned}` : cleaned;
  }
  return s;
}

/**
 * Clean & filter dataset based on user toggles.
 * @param {object} dataset - { headers: string[], rows: string[][], links?: string[][] }
 * @param {object} options
 * @returns {{ headers: string[], rows: string[][], stats: { removedEmpty: number, removedDuplicates: number } }}
 */
export function cleanDataset(dataset, options = {}) {
  const {
    trimWhitespace = true,
    removeEmptyRows = true,
    deduplicate = true,
    stripCurrency = false,
    includeLinks = false,
    filterText = ""
  } = options;

  let headers = (dataset.headers || []).map((h, i) => {
    const clean = trimWhitespace ? normalizeText(h) : String(h ?? "");
    return clean || `Column ${i + 1}`;
  });

  const rawRows = dataset.rows || [];
  const rawLinks = dataset.links || [];
  const colCount = Math.max(headers.length, ...rawRows.map((r) => r.length), 0);

  while (headers.length < colCount) {
    headers.push(`Column ${headers.length + 1}`);
  }

  // Determine which columns have at least one extracted hyperlink if includeLinks is enabled
  const linkCols = [];
  if (includeLinks && rawLinks.length > 0) {
    for (let c = 0; c < colCount; c++) {
      const hasAnyLink = rawLinks.some((lr) => lr && lr[c] && lr[c].trim());
      if (hasAnyLink) linkCols.push(c);
    }
  }

  const finalHeaders = [...headers];
  for (const c of linkCols) {
    finalHeaders.push(`${headers[c]} (URL)`);
  }

  let removedEmpty = 0;
  let removedDuplicates = 0;
  const seen = new Set();
  const query = normalizeText(filterText).toLowerCase();
  const outRows = [];

  for (let r = 0; r < rawRows.length; r++) {
    const src = rawRows[r] || [];
    const cleanedRow = [];

    for (let c = 0; c < colCount; c++) {
      let cell = src[c] ?? "";
      if (trimWhitespace) cell = normalizeText(cell);
      if (stripCurrency) cell = stripCurrencyValue(cell);
      cleanedRow.push(cell);
    }

    for (const c of linkCols) {
      cleanedRow.push((rawLinks[r] && rawLinks[r][c]) ? rawLinks[r][c] : "");
    }

    const isEmpty = cleanedRow.every((cell) => !String(cell).trim());
    if (removeEmptyRows && isEmpty) {
      removedEmpty++;
      continue;
    }

    if (query) {
      const joined = cleanedRow.join(" ").toLowerCase();
      if (!joined.includes(query)) continue;
    }

    if (deduplicate) {
      const key = JSON.stringify(cleanedRow);
      if (seen.has(key)) {
        removedDuplicates++;
        continue;
      }
      seen.add(key);
    }

    outRows.push(cleanedRow);
  }

  return {
    headers: finalHeaders,
    rows: outRows,
    stats: { removedEmpty, removedDuplicates }
  };
}

/**
 * Append a newly extracted page dataset onto an existing accumulated dataset
 * (used for Multi-Page / Pagination Capture).
 */
export function mergeDatasets(base, incoming) {
  if (!base || !base.rows || base.rows.length === 0) {
    return {
      headers: [...(incoming.headers || [])],
      rows: (incoming.rows || []).map((r) => [...r]),
      links: (incoming.links || []).map((r) => [...r])
    };
  }
  const colCount = Math.max(base.headers.length, incoming.headers.length);
  const headers = [...base.headers];
  while (headers.length < colCount) {
    headers.push(incoming.headers[headers.length] || `Column ${headers.length + 1}`);
  }
  const pad = (row) => {
    const copy = [...(row || [])];
    while (copy.length < colCount) copy.push("");
    return copy;
  };
  return {
    headers,
    rows: [...base.rows.map(pad), ...(incoming.rows || []).map(pad)],
    links: [...(base.links || []).map(pad), ...(incoming.links || []).map(pad)]
  };
}

function escapeCsvCell(val) {
  const s = String(val ?? "");
  if (/[",\r\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function toCSV(headers, rows, includeBom = true) {
  const lines = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(","));
  return (includeBom ? "\uFEFF" : "") + lines.join("\r\n");
}

export function toTSV(headers, rows) {
  return [headers, ...rows]
    .map((row) => row.map((cell) => String(cell ?? "").replace(/[\t\r\n]+/g, " ")).join("\t"))
    .join("\n");
}

export function toMarkdown(headers, rows) {
  const escapeMd = (v) => String(v ?? "").replace(/\|/g, "\\|").replace(/\r?\n/g, " ");
  const headerLine = `| ${headers.map(escapeMd).join(" | ")} |`;
  const sepLine = `| ${headers.map(() => "---").join(" | ")} |`;
  const bodyLines = rows.map((row) => `| ${headers.map((_, i) => escapeMd(row[i] ?? "")).join(" | ")} |`);
  return [headerLine, sepLine, ...bodyLines].join("\n");
}

export function toJSON(headers, rows) {
  const objects = rows.map((row) => {
    const obj = {};
    headers.forEach((h, i) => {
      obj[h] = row[i] ?? "";
    });
    return obj;
  });
  return JSON.stringify(objects, null, 2);
}

export function toSQL(headers, rows, tableName = "extracted_data") {
  const safeTable = String(tableName || "extracted_data")
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "") || "extracted_data";

  const safeCols = headers.map((h, i) => {
    const col = String(h || `col_${i + 1}`)
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, "_")
      .replace(/^_+|_+$/g, "");
    return col || `col_${i + 1}`;
  });

  const escapeSql = (v) => {
    const s = String(v ?? "");
    if (s === "") return "NULL";
    if (/^-?\d+(\.\d+)?$/.test(s) && !/^0\d+/.test(s)) return s;
    return `'${s.replace(/'/g, "''")}'`;
  };

  const ddl = `CREATE TABLE IF NOT EXISTS ${safeTable} (\n  ${safeCols.map((c) => `"${c}" TEXT`).join(",\n  ")}\n);\n`;
  if (rows.length === 0) return ddl;

  const colList = safeCols.map((c) => `"${c}"`).join(", ");
  const inserts = rows.map(
    (r) => `INSERT INTO ${safeTable} (${colList}) VALUES (${safeCols.map((_, i) => escapeSql(r[i] ?? "")).join(", ")});`
  );
  return `${ddl}\n${inserts.join("\n")}\n`;
}
