"""Run with python tests/browser_check.py after installing playwright and Chromium."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import json, tempfile, os
ROOT=Path(__file__).resolve().parent.parent
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox"])
    ctx=b.new_context(viewport={"width":1440,"height":1050},accept_downloads=True)
    page=ctx.new_page()
    errors=[]; page.on("pageerror",lambda err:errors.append(str(err)))
    page.goto((ROOT/"index.html").as_uri())
    page.screenshot(path=str(ROOT/"docs/overview.png"),full_page=True)
    assert page.locator("#metrics .metric").count()==4
    assert page.locator("#metrics .metric .n").nth(0).inner_text()=="125"
    page.get_by_role("button",name="Columns",exact=False).first.click()
    page.locator("#columnSelect").select_option("revenue")
    assert "Mean" in page.locator("#columnDetails").inner_text()
    page.get_by_role("button",name="Clean data").click()
    page.locator("#trim").check();page.locator("#dedupe").check()
    page.locator("#fill").check();page.locator("#target").select_option("region")
    page.locator("#fillValue").fill("Unknown")
    page.locator("#preview").click()
    assert page.locator("#apply").is_enabled()
    page.screenshot(path=str(ROOT/"docs/cleaning.png"),full_page=True)
    page.locator("#apply").click()
    assert "120 rows" in page.locator("#filemeta").inner_text()
    page.locator("#undo").click()
    assert "125 rows" in page.locator("#filemeta").inner_text()
    page.get_by_role("button",name="Data explorer").click()
    page.locator("#search").fill("ORD-1002")
    assert page.locator("#pageInfo").inner_text()=="Rows 1–1 of 1"
    page.locator("#search").fill("")
    page.locator("#next").click()
    assert "16–30" in page.locator("#pageInfo").inner_text()
    with page.expect_download() as d:page.locator("#download").click()
    assert d.value.suggested_filename=="retail-orders-export.csv"
    with page.expect_download() as d:page.locator("#report").click()
    assert json.loads(Path(d.value.path()).read_text())["rows"]==125
    page.locator("#file").set_input_files({"name":"custom.csv","mimeType":"text/csv","buffer":b'col1,col2\n1,<script>window.x=1</script>\n2,\n'})
    assert "2 rows" in page.locator("#filemeta").inner_text()
    page.get_by_role("button",name="Data explorer").click()
    assert "<script>" in page.locator("#dataGrid").inner_text()
    assert page.evaluate("window.x === undefined")
    page.locator("#file").set_input_files({"name":"bad.csv","mimeType":"text/csv","buffer":b'a,b\n1'})
    page.wait_for_function("document.querySelector('#status').textContent.includes('expected')")
    assert "2 rows" in page.locator("#filemeta").inner_text()
    assert not errors,errors
    mobile=b.new_page(viewport={"width":390,"height":844},is_mobile=True,has_touch=True)
    mobile.goto((ROOT/"index.html").as_uri())
    assert mobile.evaluate("document.documentElement.scrollWidth <= innerWidth")
    mobile.get_by_role("button",name="Clean data").click()
    assert mobile.evaluate("document.documentElement.scrollWidth <= innerWidth")
    mobile.screenshot(path=str(ROOT/"docs/mobile.png"),full_page=True)
    b.close()
print("PASS: direct file launch, overview, column profile, preview/apply/undo, filtered explorer, pagination, CSV/JSON download, upload and XSS-safe display, invalid upload preservation, mobile layout, no JS errors.")
