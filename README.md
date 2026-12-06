# Homewood

*Build your own Homewood.*

A persistent, cozy 3D sandbox village game for desktop and mobile browsers. No mandatory quests, no endgame, no energy meter, no punishment for absence.

## Current milestone: A Place to Live (0.4.0 pre-alpha — Atmosphere pass)

This is a walkable, authored meadow prototype, not the full game. It uses original procedural tapered meshes, locally painted textures, layered vegetation and a joint-animated character; no imported asset packs. The woodland art pass introduces timber and masonry details, clustered grasses, irregular conifers and broadleaf trees, subdued daylight and textured water. The final art style is not locked. Crop growing, gathering, fishing, building, NPCs and cloud accounts are intentionally out of scope.

## Run locally

Node 20.19+ or 22+ recommended.

```sh
npm install
npm run dev
npm run build
```

Vite produces `dist/`; import this repository into Vercel using the Vite preset, build command `npm run build`, output directory `dist`. No environment variables required for this milestone.

## Controls

- WASD / arrows or touch joystick: move relative to camera.
- Drag: rotate camera; scroll or pinch: zoom.
- Home: return to cottage; View: hide HUD; Sound: optional synthesized ambience.
- Position is saved locally, not synced to other devices.

## Architecture

- `src/main.tsx`: React HUD and touch input.
- `src/world.ts`: Babylon.js scene, geometry, animation and movement.
- `src/vegetation.ts`: original painted, alpha-tested vegetation cards and wind.
- `src/water.ts`: original depth-tinted water, planar reflections, moving normal map.
- `src/gait.ts`: phase-based two-link inverse kinematics for articulated walking.
- `src/art.ts`: original mesh profiles, painted textures and meadow detail.
- `src/terrain.ts`: deterministic map rules and terrain queries.
- `src/audio.ts`: opt-in Web Audio ambience.
- `HOMEWOOD_GAME_DESIGN.md`: source of truth for design.

## Acceptance checklist (manual, pending browser testing)

- [ ] Desktop Chromium and Safari: load, move, orbit, zoom, resize.
- [ ] Android Chrome and iOS Safari: simultaneous joystick and orbit; pinch and UI controls.
- [ ] Terrain, lake and cottage collision; no movement through trees or rocks.
- [ ] Reload retains position; corrupt or disabled storage falls back safely.
- [ ] No major frame drops or rendering errors during a 20-minute walk.
- [ ] Sound toggles only after interaction; photo mode returns to normal controls.

No live deployment, device benchmarks or automated browser tests are claimed by this initial commit.
