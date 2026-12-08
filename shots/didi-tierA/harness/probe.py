import sys, json
from playwright.sync_api import sync_playwright
js = sys.argv[1]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True, args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    pg = b.new_page(viewport={"width": 1440, "height": 900})
    pg.goto("http://127.0.0.1:5192/demo.html#/"); pg.wait_for_function("document.documentElement.dataset.didiReady === '1'", timeout=120000)
    pg.evaluate("() => { const d=document.createElement('div'); d.id='shot-slot'; d.dataset.didiSlot='shot'; d.dataset.span='full'; d.dataset.k='2.5'; d.style.cssText='position:fixed;left:40px;top:40px;width:340px;height:680px;background:#6A0A0E;z-index:2'; document.body.prepend(d); }")
    pg.wait_for_timeout(1500)
    print(json.dumps(pg.evaluate(js), indent=1))
    b.close()
