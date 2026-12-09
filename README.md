# Suraksha Saathi — Didi prototype (Live + A2UI)

Practice prototype for the PBMT hackathon. Didi, a 3D Telugu-speaking helper, answers a family's insurance
questions by voice; a second model draws a matching on-screen panel while she talks.

## What it shows

1. **Gemini Live connection**: the browser gets a short-lived token from the Python server and streams the mic
   to Gemini Live (`src/live/session.ts`). Didi's mouth follows Gemini's audio; her mood follows `set_emotion`.
2. **A2UI**: `server/ui_gen.py` asks a separate text model for an A2UI surface from a small catalog
   (`server/catalog_didi.json`); `src/a2ui/GenPanel.tsx` renders it, guarded so no numbers or dates slip in.
3. **Two models in parallel**: when Live calls `show_ui` (NON_BLOCKING), the Agent screen posts to `/live/ui`
   without waiting; Didi keeps speaking and the panel appears when it is ready (newest request wins).
   Known topics (crop cover, 72-hour deadline, dates) show hand-built answers with the source passage instead.

## Run

```bash
npm install
# token + A2UI server (needs a Gemini key; point SURAKSHA_ENV_FILE at your .env, never commit it)
cd server && SURAKSHA_ENV_FILE=/path/to/.env uv run python -m uvicorn app:app --host 127.0.0.1 --port 8787
# app (proxies /live to :8787)
npm run dev        # then open the printed URL + #/didi
```

Routes: `#/` landing, `#/home`, `#/didi` Agent screen (Live + A2UI). Telugu/English toggle in the header.

## Layout

| Path | What |
|---|---|
| `src/demo/` | the screens: landing, home, Agent; `useLive.ts` + `liveMap.ts` wire Live into the Agent screen |
| `src/live/` | Gemini Live session, tools, guard, mic worklet, status pill, consent sheet |
| `src/a2ui/` | A2UI catalog and panel renderer |
| `src/didi/` | Didi's face rig, look (toon shading, palette) and voice playback |
| `server/` | FastAPI: `/live/token`, `/live/ui`, `/live/health`; Live config and Telugu system prompt |
| `tools/` | node tests (`node --test tools/*.test.mjs`), clip generator |

## Checks

```bash
npx tsc -b && node --test tools/*.test.mjs && (cd server && uv run python -m pytest -q)
```

Assets and licences: `ASSETS.md`. All Telugu is a machine draft and needs a native speaker's review.
