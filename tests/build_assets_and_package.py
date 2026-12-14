import shutil
import subprocess
from pathlib import Path

ROOT = Path("/Users/zhaoziting/.gemini/antigravity/scratch/tablesnap-pro")
EXT_DIR = ROOT / "extension"
ICONS_DIR = EXT_DIR / "icons"
ASSETS_DIR = ROOT / "store-assets"
DIST_DIR = ROOT / "dist"
ARTIFACT_DIR = Path("/Users/zhaoziting/.gemini/antigravity/brain/2ddc0430-72f1-494d-8d7f-21bff7512e62")
TMP_HTML = ARTIFACT_DIR / "scratch" / "tablesnap_assets_html"

for d in (ICONS_DIR, ASSETS_DIR, DIST_DIR, TMP_HTML):
    d.mkdir(parents=True, exist_ok=True)

CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"

def render_html(html: str, out_png: Path, width: int, height: int, scale: int = 1):
    hp = TMP_HTML / f"{out_png.stem}_{width}x{height}.html"
    hp.write_text(html, encoding="utf-8")
    subprocess.run(
        [
            CHROME,
            "--headless=new",
            "--disable-gpu",
            "--hide-scrollbars",
            f"--window-size={width},{height}",
            f"--force-device-scale-factor={scale}",
            f"--screenshot={out_png}",
            f"file://{hp}",
        ],
        check=True,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )

# 1. Render crisp 128x128 icon and resize to 48, 32, 16 via sips
ICON_HTML = """<!DOCTYPE html><html><head><meta charset="utf-8"><style>
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:128px;height:128px;background:transparent;overflow:hidden}
.wrap{
  width:128px;height:128px;border-radius:28px;
  background:linear-gradient(135deg,#059669 0%,#10b981 52%,#38bdf8 100%);
  display:flex;align-items:center;justify-content:center;
  position:relative;overflow:hidden;
}
.grid{
  width:82px;height:74px;background:#07111f;border-radius:14px;
  padding:10px;display:grid;grid-template-rows:16px 1fr 1fr;gap:6px;
  box-shadow:0 10px 24px rgba(0,0,0,0.35);
}
.hdr{background:linear-gradient(90deg,#10b981,#38bdf8);border-radius:5px;}
.row{display:grid;grid-template-columns:1.3fr 1fr;gap:6px;}
.cell{background:#1e293b;border-radius:4px;}
.cell.hi{background:#334155;}
</style></head><body>
<div class="wrap">
  <div class="grid">
    <div class="hdr"></div>
    <div class="row"><div class="cell hi"></div><div class="cell"></div></div>
    <div class="row"><div class="cell"></div><div class="cell hi"></div></div>
  </div>
</div>
</body></html>"""

icon128 = ICONS_DIR / "icon128.png"
render_html(ICON_HTML, icon128, 128, 128, scale=1)
for sz in (48, 32, 16):
    out = ICONS_DIR / f"icon{sz}.png"
    shutil.copyfile(icon128, out)
    subprocess.run(["sips", "-z", str(sz), str(sz), str(out)], check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)

# 2. Chrome Web Store Promo Screenshot 1 (1280x800)
PROMO_1 = """<!DOCTYPE html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1280px;height:800px;overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display",sans-serif;color:#f8fafc;
  background:radial-gradient(circle at 18% 18%,rgba(16,185,129,.22),transparent 45%),radial-gradient(circle at 85% 80%,rgba(56,189,248,.18),transparent 48%),linear-gradient(145deg,#070b14,#0f172a);}
.wrap{width:1280px;height:800px;padding:52px 60px;display:grid;grid-template-columns:1fr 520px;gap:44px;align-items:center}
.eyebrow{display:inline-flex;align-items:center;gap:8px;padding:7px 14px;border-radius:999px;background:rgba(16,185,129,.15);border:1px solid rgba(52,211,153,.35);color:#6ee7b7;font-size:13px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;margin-bottom:18px}
h1{font-size:50px;font-weight:900;line-height:1.08;letter-spacing:-.03em;margin-bottom:18px}
p{font-size:19px;color:#94a3b8;line-height:1.55;margin-bottom:26px}
.checks{display:flex;flex-direction:column;gap:12px;font-size:16px;font-weight:600;color:#e2e8f0}
.checks div{display:flex;align-items:center;gap:10px}
.ck{width:22px;height:22px;border-radius:50%;background:rgba(16,185,129,.2);color:#34d399;display:inline-flex;align-items:center;justify-content:center;font-weight:900;font-size:13px}
.mock{background:#0b1120;border:1px solid rgba(148,163,184,.28);border-radius:18px;box-shadow:0 32px 80px rgba(0,0,0,.6);overflow:hidden}
.top{padding:14px 18px;background:#0f172a;border-bottom:1px solid rgba(148,163,184,.16);display:flex;justify-content:space-between;align-items:center}
.brand{display:flex;align-items:center;gap:10px;font-weight:800;font-size:16px}
.l{width:30px;height:30px;border-radius:8px;background:linear-gradient(135deg,#10b981,#38bdf8);color:#052e16;font-weight:900;display:grid;place-items:center}
.pro{padding:4px 10px;border-radius:999px;background:rgba(16,185,129,.2);color:#34d399;font-size:11px;font-weight:800}
.pills{padding:12px 18px;display:flex;gap:8px;border-bottom:1px solid rgba(148,163,184,.12)}
.pill{padding:6px 12px;border-radius:7px;font-size:12px;font-weight:700;background:rgba(30,41,59,.7);color:#94a3b8}
.pill.on{background:rgba(16,185,129,.18);border:1px solid #10b981;color:#6ee7b7}
.toggles{padding:10px 18px;display:flex;gap:14px;font-size:12px;color:#cbd5e1;border-bottom:1px solid rgba(148,163,184,.12)}
table{width:100%;border-collapse:collapse;font-size:13px}
th{background:#1e293b;padding:10px 14px;text-align:left;color:#f1f5f9;font-size:11.5px;text-transform:uppercase}
td{padding:11px 14px;border-bottom:1px solid rgba(148,163,184,.1);color:#cbd5e1}
.foot{padding:14px 18px;background:#0f172a;display:flex;gap:10px}
.b1{flex:1;padding:10px;border-radius:8px;background:#1e293b;text-align:center;font-weight:700;font-size:13px}
.b2{flex:1.4;padding:10px;border-radius:8px;background:#10b981;color:#052e16;text-align:center;font-weight:900;font-size:13px}
</style></head><body>
<div class="wrap">
  <div>
    <div class="eyebrow">● 100% Local &amp; Private Chrome Extension</div>
    <h1>Web Tables &amp; Lists to Clean Excel in 1 Click.</h1>
    <p>Auto-detects HTML tables, ARIA grids, and repeating product lists on any page. Clean duplicates &amp; prices locally, then export styled .xlsx or CSV.</p>
    <div class="checks">
      <div><span class="ck">✓</span> Styled Native Excel (.xlsx) with Auto-Width &amp; Numeric Typing</div>
      <div><span class="ck">✓</span> Multi-Page Append + Cross-Page Deduplication</div>
      <div><span class="ck">✓</span> Strip Currency ($189.00 → 189.00) &amp; Extract Hidden URLs</div>
      <div><span class="ck">✓</span> Copy Markdown / Google Sheets + Export CSV, JSON, SQL</div>
    </div>
  </div>
  <div class="mock">
    <div class="top"><div class="brand"><div class="l">T</div>TableSnap Pro</div><div class="pro">PRO ACTIVE</div></div>
    <div class="pills"><div class="pill on">⊞ Pricing Table (248)</div><div class="pill">☰ Product Cards (48)</div></div>
    <div class="toggles"><span>☑ Clean &amp; Trim</span><span>☑ Deduplicate</span><span>☑ $ → Number</span><span>☑ Extract URLs</span></div>
    <table>
      <thead><tr><th>Product</th><th>Price</th><th>Stock</th><th>Rating</th></tr></thead>
      <tbody>
        <tr><td>Pro Headset</td><td>189.00</td><td>In Stock</td><td>4.8 ★</td></tr>
        <tr><td>140W GaN Charger</td><td>64.99</td><td>In Stock</td><td>4.7 ★</td></tr>
        <tr><td>Wireless Keyboard</td><td>129.50</td><td>Low (4)</td><td>4.9 ★</td></tr>
        <tr><td>4K Desk Monitor</td><td>419.00</td><td>In Stock</td><td>4.6 ★</td></tr>
        <tr><td>Thunderbolt Dock</td><td>249.00</td><td>In Stock</td><td>4.8 ★</td></tr>
      </tbody>
    </table>
    <div class="foot"><div class="b1">Copy Markdown</div><div class="b1">CSV / JSON</div><div class="b2">Export Excel .XLSX</div></div>
  </div>
</div>
</body></html>"""

PROMO_2 = """<!DOCTYPE html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:1280px;height:800px;overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display",sans-serif;color:#f8fafc;
  background:radial-gradient(circle at 80% 20%,rgba(99,102,241,.24),transparent 45%),radial-gradient(circle at 18% 82%,rgba(16,185,129,.18),transparent 45%),linear-gradient(145deg,#070914,#10142a);}
.wrap{width:1280px;height:800px;padding:56px 64px;display:flex;flex-direction:column;justify-content:space-between}
h1{font-size:48px;font-weight:900;letter-spacing:-.03em;margin-bottom:10px}
.sub{font-size:20px;color:#94a3b8}
.cards{display:grid;grid-template-columns:repeat(3,1fr);gap:24px;margin-top:34px;flex:1}
.card{background:rgba(15,23,42,.86);border:1px solid rgba(148,163,184,.22);border-radius:18px;padding:28px;display:flex;flex-direction:column;justify-content:space-between}
.badge{display:inline-block;width:fit-content;padding:5px 12px;border-radius:999px;font-size:12px;font-weight:800;margin-bottom:14px}
.b-g{background:rgba(16,185,129,.18);color:#34d399}
.b-b{background:rgba(56,189,248,.18);color:#7dd3fc}
.b-p{background:rgba(129,140,248,.2);color:#c7d2fe}
.card h2{font-size:24px;font-weight:800;margin-bottom:10px}
.card p{font-size:15.5px;color:#94a3b8;line-height:1.55}
.code{margin-top:18px;background:#070b14;border:1px solid rgba(148,163,184,.16);border-radius:12px;padding:16px;font-family:Menlo,monospace;font-size:13px;line-height:1.65;color:#cbd5e1}
.hi{color:#34d399;font-weight:700}
</style></head><body>
<div class="wrap">
  <div>
    <h1>Built for Analysts, Researchers &amp; Developers</h1>
    <div class="sub">Zero cloud uploads. Clean messy web data directly inside Chrome and export in 6 formats.</div>
  </div>
  <div class="cards">
    <div class="card">
      <div>
        <div class="badge b-g">MULTI-PAGE CAPTURE</div>
        <h2>Merge Paginated Tables</h2>
        <p>Click Next on any directory or catalog and hit “+ Append Page”. Automatically merges pages and strips duplicate rows.</p>
      </div>
      <div class="code">Page 1: 50 rows<br>Page 2: +50 rows<br>Page 3: +50 rows<br><span class="hi">→ 142 unique clean rows</span></div>
    </div>
    <div class="card">
      <div>
        <div class="badge b-b">REAL EXCEL .XLSX</div>
        <h2>Formula-Ready Spreadsheets</h2>
        <p>Frozen dark headers, auto-sized columns, Excel AutoFilter, and numeric cells so SUM() works immediately.</p>
      </div>
      <div class="code">"$1,299.50" → <span class="hi">1299.50</span><br>"$64.99"    → <span class="hi">64.99</span><br>Frozen Header: <span class="hi">Row 1</span><br>AutoFilter: <span class="hi">Enabled</span></div>
    </div>
    <div class="card">
      <div>
        <div class="badge b-p">DEV FORMATS</div>
        <h2>Markdown, JSON &amp; SQL</h2>
        <p>Paste crisp Markdown tables into Notion/GitHub, download JSON arrays, or generate ready-to-run SQL INSERT statements.</p>
      </div>
      <div class="code">INSERT INTO products<br>(name, price) VALUES<br>('Pro Headset', <span class="hi">189.00</span>);<br><span class="hi">✓ Ready in 1 click</span></div>
    </div>
  </div>
</div>
</body></html>"""

TILE_440 = """<!DOCTYPE html><html><head><meta charset="utf-8"><style>
*{box-sizing:border-box;margin:0;padding:0}
html,body{width:440px;height:280px;overflow:hidden;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display",sans-serif;color:#fff;
  background:radial-gradient(circle at 20% 20%,rgba(16,185,129,.28),transparent 55%),linear-gradient(135deg,#070b14,#0f172a);
  display:flex;flex-direction:column;justify-content:center;padding:30px;}
.row{display:flex;align-items:center;gap:14px;margin-bottom:16px}
.l{width:48px;height:48px;border-radius:12px;background:linear-gradient(135deg,#10b981,#38bdf8);color:#052e16;font-weight:900;font-size:26px;display:grid;place-items:center}
h1{font-size:28px;font-weight:900;letter-spacing:-.02em}
p{font-size:15px;color:#94a3b8;line-height:1.45;margin-bottom:18px}
.pills{display:flex;gap:8px}
.p{padding:5px 10px;border-radius:6px;background:rgba(16,185,129,.16);border:1px solid rgba(52,211,153,.35);color:#6ee7b7;font-size:12px;font-weight:700}
</style></head><body>
<div class="row"><div class="l">T</div><h1>TableSnap Pro</h1></div>
<p>Extract any web table or repeating list to clean Excel (.xlsx), CSV, Markdown &amp; JSON in 1 click.</p>
<div class="pills"><div class="p">.XLSX</div><div class="p">CSV</div><div class="p">Multi-Page</div><div class="p">100% Local</div></div>
</body></html>"""

p1 = ASSETS_DIR / "promo-1-hero-1280x800.png"
p2 = ASSETS_DIR / "promo-2-features-1280x800.png"
tile = ASSETS_DIR / "tile-440x280.png"
render_html(PROMO_1, p1, 1280, 800, scale=1)
render_html(PROMO_2, p2, 1280, 800, scale=1)
render_html(TILE_440, tile, 440, 280, scale=1)

# Copy store visuals into artifact dir so they can be embedded in the launch artifact
shutil.copyfile(p1, ARTIFACT_DIR / "tablesnap_promo_1.png")
shutil.copyfile(p2, ARTIFACT_DIR / "tablesnap_promo_2.png")

# Render live preview of actual extension popup.html & landing/index.html for visual QA
popup_preview = ARTIFACT_DIR / "tablesnap_popup_qa.png"
landing_preview = ARTIFACT_DIR / "tablesnap_landing_qa.png"
subprocess.run(
    [CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--window-size=500,580", "--force-device-scale-factor=2", f"--screenshot={popup_preview}", f"file://{EXT_DIR / 'src' / 'popup.html'}"],
    check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE
)
subprocess.run(
    [CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--window-size=1280,900", "--force-device-scale-factor=1", f"--screenshot={landing_preview}", f"file://{ROOT / 'landing' / 'index.html'}"],
    check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE
)

# 3. Package clean Chrome Web Store ZIP (extension/ contents at root of zip)
zip_path = DIST_DIR / "tablesnap-pro-v1.0.0.zip"
if zip_path.exists():
    zip_path.unlink()
shutil.make_archive(str(zip_path.with_suffix("")), "zip", root_dir=str(EXT_DIR))
print(f"Created Chrome Web Store ZIP: {zip_path} ({zip_path.stat().st_size} bytes)")
