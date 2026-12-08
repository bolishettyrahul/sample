"""Hands vs kurta: for every loop at N times, are any hand/finger joints inside (or within 1 cm of) the deformed kurta?"""
import json, sys
from playwright.sync_api import sync_playwright
N = int(sys.argv[1]) if len(sys.argv) > 1 else 8
JS = """async ([N, R]) => {
  if (R !== null) window.__didi.relax = R;
  const D = window.__didi, m = D.model;
  const kurta = []; m.traverse(o => { if (o.isSkinnedMesh && (o.name.startsWith('Kurta')) && !o.name.endsWith('_ink')) kurta.push(o); });
  const pts = ['hand','index_03','middle_03','ring_03','pinky_03','thumb_03','index_01','pinky_01'];
  const loops = R !== null ? ['idle_listen'] : ['idle_listen','talk_neutral','talk_happy','talk_reassure','talk_sad','think'];
  const V = (x=0,y=0,z=0) => new (m.position.constructor)(x,y,z);
  const out = {};
  for (const lp of loops) {
    const clip = m.parent ? null : null;
    let worst = { margin: 9, t: 0, joint: '' };
    for (let k = 0; k < N; k++) {
      const t = k * 0.4;
      D.freeze = { loop: lp, time: t, face: 'neutral' };
      await new Promise(r => setTimeout(r, 220));
      m.updateMatrixWorld(true);
      const pel = V().setFromMatrixPosition(m.getObjectByName('pelvis').matrixWorld);
      // deformed kurta vertices in the hand height band
      const kv = [];
      for (const o of kurta) { const pos = o.geometry.attributes.position; const v = V();
        for (let i = 0; i < pos.count; i += 2) { o.getVertexPosition(i, v); v.applyMatrix4(o.matrixWorld); if (v.y > 0.55 && v.y < 1.0) kv.push([v.x, v.y, v.z]); } }
      for (const s of ['l','r']) for (const j of pts) {
        const b = m.getObjectByName(j + '_' + s); if (!b) continue;
        const p = V().setFromMatrixPosition(b.matrixWorld);
        const ang = Math.atan2(p.z - pel.z, p.x - pel.x), rp = Math.hypot(p.x - pel.x, p.z - pel.z);
        let rk = 0;
        for (const [x, y, z] of kv) { if (Math.abs(y - p.y) > 0.02) continue;
          let a = Math.atan2(z - pel.z, x - pel.x) - ang; a = Math.atan2(Math.sin(a), Math.cos(a));
          if (Math.abs(a) < 0.12) rk = Math.max(rk, Math.hypot(x - pel.x, z - pel.z)); }
        if (rk > 0 && rp - rk < worst.margin) worst = { margin: +(rp - rk).toFixed(4), t, joint: j + '_' + s };
      }
    }
    out[lp] = { ...worst, drop: D.look.lastDrop };
  }
  D.freeze = null; return out;
}"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True, args=["--use-angle=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
    pg = b.new_page(viewport={"width": 1440, "height": 900})
    pg.goto("http://127.0.0.1:5192/demo.html#/"); pg.wait_for_function("document.documentElement.dataset.didiReady === '1'", timeout=120000)
    pg.evaluate("() => { const d=document.createElement('div'); d.dataset.didiSlot='shot'; d.dataset.span='full'; d.style.cssText='position:fixed;left:0;top:0;width:340px;height:680px'; document.body.prepend(d); }")
    R = [float(x) for x in sys.argv[2].split(",")] if len(sys.argv) > 2 else [None]
    for r in R: print(r, json.dumps(pg.evaluate(JS, [N, r])))
    b.close()
