"""Repeatable Didi screenshots through the app's own renderer (demo.html + window.__didi freeze hook).
usage: python3 shots.py <outdir> [--faces] [--stats] [--loops]"""
import sys, os, json, time
from playwright.sync_api import sync_playwright
out = sys.argv[1]; os.makedirs(out, exist_ok=True)
URL = os.environ.get("DIDI_URL", "http://127.0.0.1:5192/demo.html#/")
FRAMES = [("head_0", "head", 0, 480, 560), ("head_-15", "head", -15, 480, 560),
          ("waist_-10", "waist", -10, 480, 600), ("full_0", "full", 0, 340, 680)]
FACES = ["neutral", "happy", "reassure", "think", "concern", "worried", "sorry", "listening"]
LOOPS = ["idle_listen", "talk_neutral", "talk_happy", "talk_reassure", "talk_sad", "think"]
def run():
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True,
                              args=["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        pg = b.new_page(viewport={"width": 1440, "height": 900})
        logs = []; pg.on("console", lambda m: logs.append(f"{m.type}: {m.text}"))
        pg.goto(URL); pg.wait_for_function("document.documentElement.dataset.didiReady === '1'", timeout=120000)
        pg.add_style_tag(content="#root{visibility:hidden!important} body{background:#2a0406!important}")
        pg.evaluate("""() => { const d = document.createElement('div'); d.id='shot-slot'; d.dataset.didiSlot='shot';
            d.style.cssText='position:fixed;left:40px;top:40px;background:#6A0A0E;z-index:2';
            document.body.prepend(d); }""")
        def slot(span, yaw, w, h, k=2.5):
            pg.evaluate(f"""() => {{ const d=document.getElementById('shot-slot'); d.dataset.span='{span}'; d.dataset.yaw='{yaw}';
                d.dataset.k='{k}'; d.style.width='{w}px'; d.style.height='{h}px'; }}""")
        def freeze(loop, t, face, talking=False):
            pg.evaluate(f"() => {{ window.__didi.freeze = {{loop:'{loop}', time:{t}, face:'{face}', talking:{str(talking).lower()}}}; }}")
        def snap(name, w, h, wait=1.6):
            pg.wait_for_timeout(int(wait * 1000))
            pg.screenshot(path=os.path.join(out, name + ".png"), clip={"x": 40, "y": 40, "width": w, "height": h})
        res = {}
        if "--faces" not in sys.argv[2:] or "--all" in sys.argv[2:]:
            freeze("idle_listen", 1.0, "neutral")
            for name, span, yaw, w, h in FRAMES:
                slot(span, yaw, w, h); snap(name, w, h)
            res["calls"] = pg.evaluate("() => window.__didi.calls"); res["tris"] = pg.evaluate("() => window.__didi.tris")
        if "--faces" in sys.argv[2:] or "--all" in sys.argv[2:]:
            slot("head", 0, 360, 420)
            for f in FACES:
                freeze("idle_listen", 1.0, f); snap("face_" + f, 360, 420, 1.2)
        if "--loops" in sys.argv[2:]:
            slot("full", 0, 340, 680)
            ext = json.load(open(os.environ["DIDI_EXTREMES"])) if os.environ.get("DIDI_EXTREMES") else {}
            for lp in LOOPS:
                for t in ext.get(lp, [0.0]):
                    freeze(lp, t, "neutral"); snap(f"loop_{lp}_{t:.2f}", 340, 680, 0.8)
        if "--stats" in sys.argv[2:]:
            pg.evaluate("() => { window.__didi.freeze = null; window.__didi.frames = []; }")
            slot("waist", -10, 480, 600); pg.wait_for_timeout(6000)
            fr = pg.evaluate("() => window.__didi.frames")
            d = [b2 - a for a, b2 in zip(fr, fr[1:])]
            res["frame_ms_avg"] = sum(d) / len(d) if d else None; res["frames"] = len(d)
            res["calls_live"] = pg.evaluate("() => window.__didi.calls")
        res["console_errors"] = [l for l in logs if l.startswith("error")][:10]
        json.dump(res, open(os.path.join(out, "stats.json"), "w"), indent=1); print(json.dumps(res, indent=1))
        b.close()
run()
