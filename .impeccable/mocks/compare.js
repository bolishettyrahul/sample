import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const mode = new URLSearchParams(location.search).get('m') || 'full';   // full | head
const anim = new URLSearchParams(location.search).get('a') || 'idle';
const list = [['DIDI (current)', '/assets/didi/didi_motion.glb'], ...['a','b','c','d','e','f'].map(x => ['female-' + x, './kenney/character-female-' + x + '.glb']), ['male-a', './kenney/character-male-a.glb'], ['male-c', './kenney/character-male-c.glb']];
const loader = new GLTFLoader(); let done = 0;
for (const [label, url] of list) {
  const c = document.createElement('div'); c.className = 'c'; c.innerHTML = `<b>${label}</b>`; document.getElementById('g').appendChild(c);
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setPixelRatio(1); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .95; r.outputColorSpace = THREE.SRGBColorSpace;
  c.appendChild(r.domElement); const w = c.clientWidth, h = c.clientHeight; r.setSize(w, h);
  const s = new THREE.Scene();
  s.add(new THREE.HemisphereLight(0xfff1e6, 0x7a5646, 1.1));
  const k = new THREE.DirectionalLight(0xffe4cc, 2.2); k.position.set(1.4, 2.3, 2.6); s.add(k);
  const f = new THREE.DirectionalLight(0xe6ecff, .8); f.position.set(-2.2, 1.5, 1.8); s.add(f);
  const rim = new THREE.DirectionalLight(0xfff0dc, 4); rim.position.set(-1, 2.2, -2.2); s.add(rim);
  const g = await loader.loadAsync(url); const o = g.scene; s.add(o);
  const box = new THREE.Box3().setFromObject(o), size = box.getSize(new THREE.Vector3()), ctr = box.getCenter(new THREE.Vector3());
  const cam = new THREE.PerspectiveCamera(20, w / h, .01, 100);
  const H = size.y; let ty, span;
  if (mode === 'head') { const head = o.getObjectByName('head'); const hp = new THREE.Vector3(); head ? head.getWorldPosition(hp) : hp.set(ctr.x, box.max.y - H * .15, ctr.z);
    span = label.startsWith('DIDI') ? H * .17 : H * .42; ty = label.startsWith('DIDI') ? box.max.y - span * .55 : box.max.y - span * .5; }
  else { span = H * 1.08; ty = ctr.y; }
  const dist = (span / 2) / Math.tan(THREE.MathUtils.degToRad(10));
  cam.position.set(ctr.x, ty, ctr.z + dist); cam.lookAt(ctr.x, ty, ctr.z);
  const mix = new THREE.AnimationMixer(o);
  const clip = g.animations.find(a => a.name === anim) || g.animations.find(a => /idle/i.test(a.name)) || g.animations[0];
  if (clip) mix.clipAction(clip).play();
  const t = new THREE.Timer();
  r.setAnimationLoop(() => { t.update(); mix.update(Math.min(t.getDelta(), .1)); r.render(s, cam); });
  if (++done === list.length) document.documentElement.dataset.ready = '1';
}
