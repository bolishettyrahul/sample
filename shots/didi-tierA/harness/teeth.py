import json, io
from playwright.sync_api import sync_playwright
from PIL import Image
import numpy as np
F=["neutral","happy","reassure","think","concern","worried","sorry","listening"]
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True, args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    pg = b.new_page(viewport={"width": 1440, "height": 900})
    pg.goto("http://127.0.0.1:5192/demo.html#/"); pg.wait_for_function("document.documentElement.dataset.didiReady === '1'", timeout=120000)
    pg.add_style_tag(content="#root{visibility:hidden!important}")
    pg.evaluate("""() => { const d=document.createElement('div'); d.id='shot-slot'; d.dataset.didiSlot='shot'; d.dataset.span='head'; d.dataset.k='2.5'; d.dataset.yaw='0';
      d.style.cssText='position:fixed;left:40px;top:40px;width:480px;height:560px;background:#6A0A0E;z-index:2'; document.body.prepend(d);
      window.__didi.model.traverse(o => { if (o.isMesh && (o.name==='Teeth' || o.name==='Tongue')) { o.material = o.material.clone(); o.material.color.setRGB(0,1,0); o.material.map=null; o.material.emissive && o.material.emissive.setRGB(0,1,0); o.material.needsUpdate=true; } }); }""")
    res={}
    for f in F:
        face = f if f in F else "happy"
        pg.evaluate(f"() => {{ window.__didi.freeze={{loop:'idle_listen',time:1,face:'{face}'}}; }}")
        pg.wait_for_timeout(900)
        im=np.array(Image.open(io.BytesIO(pg.screenshot(clip={"x":40,"y":40,"width":480,"height":560}))).convert('RGB')).astype(int)
        g=(im[:,:,1]>im[:,:,0]+40)&(im[:,:,1]>im[:,:,2]+40)
        res[f]=int(g.sum())
    # control: hide the Body mesh so the teeth are unobstructed, proving the probe sees green teeth when they show
    pg.evaluate("() => { window.__didi.freeze={loop:'idle_listen',time:1,face:'neutral'}; window.__didi.model.traverse(o => { if (o.isMesh && o.name==='Body') o.visible=false; }); }")
    pg.wait_for_timeout(900)
    im=np.array(Image.open(io.BytesIO(pg.screenshot(clip={"x":40,"y":40,"width":480,"height":560}))).convert('RGB')).astype(int)
    res["control_body_hidden"]=int(((im[:,:,1]>im[:,:,0]+40)&(im[:,:,1]>im[:,:,2]+40)).sum())
    print(json.dumps(res, indent=1)); b.close()
