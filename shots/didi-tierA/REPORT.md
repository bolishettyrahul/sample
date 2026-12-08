# Tier A report: app-side look (2026-12-08)

## What changed
- `src/didi/look.ts` (new): toon materials on a shared stepped ramp, warm shadows, toon rim, cheek/nose warmth, contact shading under the chin and in the armpits, cotton weave on the cloth, inverted-hull ink outline, the saree palette (reversible table `PALETTE`), and relaxed arms re-driven through `upperarm_half` + the shoulder correctives.
- `src/demo/DemoDidi.tsx`: calls `applyLook`, `look.arms()` after `mixer.update`, `look.frame()` before render. Exposure 0.95 -> 0.64, hemisphere 1.1 -> 0.5, fill 0.8 -> 0.55 (the toon ramp has no cosine fall-off and read about 25 % too bright). Adds a dev-only `window.__didi` hook (freeze a frame, read draw calls); production builds strip it.
- `public/assets/didi/expressions.json`: calmer recipes. The old file is kept as `expressions.prev.json`.
- `ASSETS.md`: 2 own-work rows (weave, ramps). No new npm dependency.

## Checks (real output in `checks/`)
| Check | Before | After |
|---|---|---|
| `npx tsc -b` | exit 0 | exit 0 |
| Teeth pixels at rest, 8 recipes, head framing (teeth painted green; control with Body hidden = 774 px) | happy 89, others 0 | **all 0** |
| Hands vs kurta, 6 loops (finger joint radius minus kurta radius at that height) | — | +3.1 cm at middle_03 (all loops) |
| Lit skin (forehead patch, head framing) vs swatch #EB9C77 | #D58662 | #E49972 |
| Draw calls (`renderer.info.render.calls`) | 24 frozen / 23 live | 32 / 31 |
| Rendered triangles | 52,742 | 99,082 (outline hulls) |
| Avg frame interval, **swiftshader software GL, headless — NOT representative** | 118.6 ms | 159.3 ms |
| prefers-reduced-motion | — | frozen pose, 2 screenshots 1.5 s apart: identical (no new motion) |

## Still wrong (ranked)
1. **The loops in the GLB do not rotate any bone** (only hip sway + morphs): an export bug in my pipeline (Euler bones, quaternion keys). Fix tested off-line; needs your go-ahead (touches the GLB).
2. **Skin reads lighter than before.** Matching the #EB9C77 swatch with flat toon bands makes her look paler than the PBR render; for a Telugu elder sister I would go darker (around #C98A63). Your call.
3. Blotchy patches on the face: the painted shading in `T_Skin` shows through the flat ramp.
4. Arms: the brief's 22-26 deg puts the middle fingertip 9 mm into the kurta; clamped to a 17 deg floor (13.4 deg drop on the current loops).
5. Hair shape (helmet) and the dupatta pinch: untouched (Tier B).

## Not done
- Ikat border on the dupatta: the dupatta has no UVs, so a clean border is impossible app-side. Logged as debt for B5.
- Real frame time on a phone or your Iris Xe: I only have software GL. In Chrome DevTools > Performance, record 5 s on `#/didi?q=covered`. The console also gives draw calls: `__didi.calls`.
- TECHDEBT.md: not edited (Tier A must not touch the Blender folder). The items above go in at the start of Tier B.
