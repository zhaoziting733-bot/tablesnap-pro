import zipfile
import xml.etree.ElementTree as ET
from pathlib import Path

xlsx_path = Path("/Users/zhaoziting/.gemini/antigravity/scratch/tablesnap-pro/tests/output_sample.xlsx")
assert xlsx_path.exists(), f"Missing {xlsx_path}"

with zipfile.ZipFile(xlsx_path, "r") as zf:
    bad = zf.testzip()
    assert bad is None, f"Corrupted zip entry: {bad}"
    names = set(zf.namelist())
    expected = {
        "[Content_Types].xml",
        "_rels/.rels",
        "xl/workbook.xml",
        "xl/_rels/workbook.xml.rels",
        "xl/styles.xml",
        "xl/worksheets/sheet1.xml",
    }
    assert expected.issubset(names), f"Missing expected OOXML parts: {expected - names}"

    # Verify every XML part parses cleanly with strict ElementTree XML parser
    for name in sorted(names):
        ET.fromstring(zf.read(name))

    sheet = ET.fromstring(zf.read("xl/worksheets/sheet1.xml"))
    ns = {"s": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
    rows = sheet.findall(".//s:sheetData/s:row", ns)
    assert len(rows) == 4, f"Expected 1 header + 3 data rows, got {len(rows)}"

    # Check B2 (189.00) is numeric cell (<v>189</v>) and B4 (01234) stays string
    b2 = sheet.find('.//s:c[@r="B2"]', ns)
    assert b2 is not None and b2.attrib.get("t") is None, "B2 should be typed numeric"
    assert float(b2.find("s:v", ns).text) == 189.0

    b4 = sheet.find('.//s:c[@r="B4"]', ns)
    assert b4 is not None and b4.attrib.get("t") == "inlineStr", "B4 (01234) should stay string"
    assert b4.find("s:is/s:t", ns).text == "01234"

    # Check XML escaping of '&' and '<>'
    a2 = sheet.find('.//s:c[@r="A2"]/s:is/s:t', ns)
    assert a2.text == "Pro & Noise-Canceling <Headset>"

    # Check frozen pane + autofilter
    assert sheet.find(".//s:pane[@state='frozen']", ns) is not None
    assert sheet.find(".//s:autoFilter", ns) is not None

print("XLSX OOXML INTEGRITY & SCHEMA VERIFICATION PASSED 100%!")
