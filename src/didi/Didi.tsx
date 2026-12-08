// Didi, live 3D in the doorway. One fullscreen transparent canvas: each frame the camera projects her into the box of
// her CSS slot (setViewOffset), so the intro → docked glide is a lerp of that box and of the framing, never a resize.
// Layer 1 (body loop) lives here; the face and head layers are in face.ts and run after mixer.update.
import { useEffect, useImperativeHandle, useRef, useState, type Ref } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { speaking } from './voice';
import { createFace, lerp, toward, type Recipe } from './face';
import { DidiStatus, type DidiLoad } from './DidiStatus';

export type Mood = 'neutral' | 'happy' | 'reassuring' | 'thinking' | 'concerned' | 'worried' | 'apologetic';
export type Framing = 'full' | 'waist';
export interface DidiApi { setMood(m: Mood): void; present(on: boolean): void; setLite(on: boolean): void }

const ASSET = '/assets/didi/';
const FACE: Record<Mood, string> = { neutral: 'neutral', happy: 'happy', reassuring: 'reassure', thinking: 'think',
  concerned: 'concern', worried: 'worried', apologetic: 'sorry' };
const TALK: Record<Mood, string> = { neutral: 'talk_neutral', happy: 'talk_happy', reassuring: 'talk_reassure',
  thinking: 'think', concerned: 'talk_sad', worried: 'talk_sad', apologetic: 'talk_sad' };
const FOV = 18;

function makeRenderer(host: HTMLElement) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.className = 'didi-canvas';
  host.append(renderer.domElement);
  return renderer;
}

/** Daylight comes from outside the door, in front of her; the dim room behind gives a cool rim. */
function makeScene() {
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xfff4ea, 0x8a6f60, 1.5));
  const lights: [number, number, number[]][] = [[0xffe2c8, 2.4, [1.2, 2.4, 2.2]], [0xe8eeff, 0.6, [-1.4, 1.6, 1.4]], [0xffffff, 1.4, [-0.8, 2.0, -2.0]]];
  for (const [color, power, [x, y, z]] of lights) { const l = new THREE.DirectionalLight(color, power); l.position.set(x, y, z); scene.add(l); }
  return scene;
}

/** A soft radial shadow that grounds her on the muggu in the full-figure framing. */
function contactShadow(x: number, y: number, z: number) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d')!, grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, 'rgba(74,20,0,.42)'); grad.addColorStop(1, 'rgba(74,20,0,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.42),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  mesh.rotation.x = -Math.PI / 2; mesh.position.set(x, y + 0.002, z);
  return mesh;
}

function dispose(scene: THREE.Scene, renderer: THREE.WebGLRenderer) {
  scene.traverse(o => {
    const m = o as THREE.Mesh;
    m.geometry?.dispose();
    for (const mat of ([] as THREE.Material[]).concat(m.material ?? [])) {
      for (const v of Object.values(mat)) if (v instanceof THREE.Texture) v.dispose();
      mat.dispose();
    }
  });
  renderer.dispose();
  renderer.domElement.remove();
}

export function Didi({ ref, framing, listening, onTap, label }:
  { ref?: Ref<DidiApi>; framing: Framing; listening?: boolean; onTap?: () => void; label: string }) {
  const slot = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [load, setLoad] = useState<DidiLoad>('loading');
  const [attempt, setAttempt] = useState(0);
  const ctl = useRef({ mood: 'neutral' as Mood, present: false, lite: matchMedia('(prefers-reduced-motion: reduce)').matches,
    framing, listening: !!listening });
  ctl.current.framing = framing;
  ctl.current.listening = !!listening;

  useImperativeHandle(ref, () => ({
    setMood: m => { ctl.current.mood = m; },
    present: on => { ctl.current.present = on; },
    setLite: on => { ctl.current.lite = on; },
  }), []);

  useEffect(() => {
    let alive = true;
    setLoad('loading');
    let renderer: THREE.WebGLRenderer;
    try { renderer = makeRenderer(stage.current!); } catch { setLoad('error'); return; }   // no WebGL: she is still heard
    const fit = () => renderer.setSize(innerWidth, innerHeight, false);
    fit(); addEventListener('resize', fit);
    const scene = makeScene();
    const camera = new THREE.PerspectiveCamera(FOV, 1, 0.05, 30);
    const glb = new URLSearchParams(location.search).get('didi') === 'missing' ? 'missing.glb' : 'didi_motion.glb';

    (async () => {
      const [gltf, exp] = await Promise.all([
        new GLTFLoader().loadAsync(ASSET + glb),
        fetch(ASSET + 'expressions.json').then(r => { if (!r.ok) throw new Error(`expressions.json ${r.status}`); return r.json() as Promise<Record<string, Recipe>>; }),
      ]);
      if (!alive) return;
      const model = gltf.scene;
      scene.add(model);
      model.traverse(o => { o.frustumCulled = false; });              // skinned bounds do not follow morphs or loops
      const head = model.getObjectByName('head') as THREE.Bone | undefined, spine = model.getObjectByName('spine_01');
      if (!head || !spine) throw new Error('rig is missing head or spine_01');
      model.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(model), hp = head.getWorldPosition(new THREE.Vector3());
      const M = { top: box.max.y, feet: box.min.y, waist: spine.getWorldPosition(new THREE.Vector3()).y, x: hp.x, z: hp.z };
      const shadow = contactShadow(M.x, M.feet, M.z);
      scene.add(shadow);
      const face = createFace(model, head, exp);

      const mixer = new THREE.AnimationMixer(model);
      const loops = new Map(gltf.animations.filter(c => c.name.startsWith('Didi_loop_')).map(c => [c.name.slice(10), mixer.clipAction(c)]));
      let loopNow: THREE.AnimationAction | undefined;
      const loop = (name: string) => {
        const next = loops.get(name);
        if (!next || next === loopNow) return;
        next.reset().play();
        loopNow?.crossFadeTo(next, 0.4, false);
        loopNow = next;
      };

      const rect = { x: 0, y: 0, w: 0, h: 0, init: false };
      let f = ctl.current.framing === 'waist' ? 1 : 0, frames = 0, acc = 0;
      const timer = new THREE.Timer();
      renderer.setAnimationLoop(() => {
        timer.update();
        const dt = Math.min(timer.getDelta(), 0.1), t = timer.getElapsed(), c = ctl.current, talking = speaking();
        loop(talking ? TALK[c.mood] : c.mood === 'thinking' ? 'think' : 'idle_listen');
        face.resetHead();
        mixer.update(dt);
        face.update(dt, t, { face: c.listening && !talking ? 'listening' : FACE[c.mood], talking, present: c.present, lite: c.lite });

        // camera: f eases full figure (0) → waist-up (1); the slot box eases to wherever CSS puts it this phase
        const r = slot.current?.getBoundingClientRect();
        if (r?.width && r.height) {
          const snap = c.lite || !rect.init, kr = snap ? 1 : toward(dt, 0.12);
          rect.x = lerp(rect.x, r.left, kr); rect.y = lerp(rect.y, r.top, kr);
          rect.w = lerp(rect.w, r.width, kr); rect.h = lerp(rect.h, r.height, kr); rect.init = true;
          f = lerp(f, c.framing === 'waist' ? 1 : 0, snap ? 1 : toward(dt, 0.25));
          const H = M.top - M.feet, yTop = M.top + 0.05 * H, yBot = lerp(M.feet - 0.01 * H, M.waist, f);
          const cy = (yTop + yBot) / 2, dist = (yTop - yBot) / 2 / Math.tan(THREE.MathUtils.degToRad(FOV / 2));
          camera.position.set(M.x, cy, M.z + dist); camera.lookAt(M.x, cy, M.z);
          camera.aspect = rect.w / rect.h;
          camera.setViewOffset(rect.w, rect.h, -rect.x, -rect.y, innerWidth, innerHeight);
          (shadow.material as THREE.MeshBasicMaterial).opacity = 1 - f;
        }
        renderer.render(scene, camera);
        frames++; acc += dt;
        if (acc > 1 && import.meta.env.DEV) { (window as unknown as { __didiFps: number }).__didiFps = Math.round(frames / acc); frames = 0; acc = 0; }
      });
      setLoad('ready');
    })().catch(e => { if (alive) { console.error('Didi failed to load', e); setLoad('error'); } });

    return () => { alive = false; renderer.setAnimationLoop(null); removeEventListener('resize', fit); dispose(scene, renderer); };
  }, [attempt]);

  return (
    <>
      <div className="didi-stage" ref={stage} data-ready={load === 'ready' || undefined} aria-hidden="true" />
      <div className="didi" ref={slot} data-load={load} data-listening={listening || undefined}>
        <button type="button" className="didi-hit" onClick={onTap} aria-label={label} />
        {load !== 'ready' && <DidiStatus state={load} onRetry={() => setAttempt(a => a + 1)} />}
      </div>
    </>
  );
}
