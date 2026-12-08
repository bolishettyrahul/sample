import sys, json
from playwright.sync_api import sync_playwright
from PIL import Image
import numpy as np, io
configs = json.loads(sys.argv[1])
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True, args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    pg = b.new_page(viewport={"width": 1440, "height": 900})
    pg.goto("http://127.0.0.1:5192/demo.html#/"); pg.wait_for_function("document.documentElement.dataset.didiReady === '1'", timeout=120000)
    pg.add_style_tag(content="#root{visibility:hidden!important}")
    pg.evaluate("() => { const d=document.createElement('div'); d.id='shot-slot'; d.dataset.didiSlot='shot'; d.dataset.span='head'; d.dataset.k='2.5'; d.dataset.yaw='0'; d.style.cssText='position:fixed;left:40px;top:40px;width:480px;height:560px;background:#6A0A0E;z-index:2'; document.body.prepend(d); window.__didi.freeze={loop:'idle_listen',time:1,face:'neutral'}; }")
    pg.wait_for_timeout(1500)
    ims=[]
    for c in configs:
        pg.evaluate(f"""() => {{ const D=window.__didi; D.renderer.toneMappingExposure={c['exp']};
          D.scene.children.filter(o=>o.isHemisphereLight).forEach(h=>h.intensity={c['hemi']}); }}""")
        pg.wait_for_timeout(600)
        png=pg.screenshot(clip={"x":40,"y":40,"width":480,"height":560}); im=np.array(Image.open(io.BytesIO(png)).convert('RGB')).astype(float); ims.append(Image.open(io.BytesIO(png)))
        out={k:'#%02X%02X%02X'%tuple(int(v) for v in im[y-6:y+6,x-6:x+6].reshape(-1,3).mean(0)) for k,(x,y) in {'forehead':(240,205),'cheekL':(185,315),'cheekR':(295,315),'neck':(240,450)}.items()}
        print(c, out)
    w=sum(i.width for i in ims); s=Image.new('RGB',(w,560)); x=0
    for i in ims: s.paste(i,(x,0)); x+=i.width
    s.save('/tmp/tune.png')
    b.close()
