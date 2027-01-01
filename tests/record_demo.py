"""Record actual browser interaction, no synthetic screenshot mockups."""
import os, subprocess, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parent.parent
with tempfile.TemporaryDirectory() as out:
 with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get("CHROMIUM_PATH"),args=["--no-sandbox"])
    c=b.new_context(record_video_dir=out,viewport={"width":1440,"height":900},record_video_size={"width":1440,"height":900},accept_downloads=True)
    page=c.new_page();page.goto((ROOT/"index.html").as_uri())
    page.evaluate("""() => {const cur=document.createElement('div');cur.style.cssText='position:fixed;z-index:10000;pointer-events:none;width:18px;height:18px;border:2px solid #b8ec8c;border-radius:50%;box-shadow:0 0 0 4px #14251b88;left:-100px;top:-100px;';document.body.append(cur);document.addEventListener('mousemove',e=>{cur.style.left=e.clientX-9+'px';cur.style.top=e.clientY-9+'px';});}""")
    def wait(ms=2600):page.wait_for_timeout(ms)
    def move_click(selector):
      loc=page.locator(selector).first;loc.scroll_into_view_if_needed();box=loc.bounding_box();page.mouse.move(box["x"]+box["width"]/2,box["y"]+box["height"]/2,steps=18);page.wait_for_timeout(300);loc.click()
    wait(2600);page.mouse.move(600,400,steps=18);wait(1300)
    move_click('[data-view="columns"]');page.locator("#columnSelect").select_option("revenue");wait(4200)
    move_click('[data-view="clean"]');wait(900)
    move_click("#trim");move_click("#dedupe");move_click("#fill");page.locator("#target").select_option("region");page.locator("#fillValue").fill("Unknown");wait(900)
    move_click("#preview");wait(3800);move_click("#apply");wait(2000)
    move_click('[data-view="overview"]');wait(3000)
    move_click('[data-view="table"]');page.locator("#search").fill("ORD-1002");wait(2500)
    move_click("#download");wait(2000)
    move_click('[data-view="overview"]');wait(2000)
    video=page.video.path();c.close();b.close()
 subprocess.run(["ffmpeg","-y","-v","error","-i",video,"-c:v","libx264","-crf","20","-pix_fmt","yuv420p","-movflags","+faststart",str(ROOT/"docs/demo.mp4")],check=True)
print("Recorded actual browser walkthrough to docs/demo.mp4")
