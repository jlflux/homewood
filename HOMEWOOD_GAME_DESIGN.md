# HOMEWOOD

*Build your own Homewood.*

**Foundational Game Design Document | v0.1 | December 6, 2026**

**Status:** Initial design baseline; no implementation claimed. This is a living document for designers, developers and AI coding agents. The player-facing principles are binding unless the project owner changes them; specific balance values, visual treatments and implementation choices are proposals to validate in playtests.

## 01 / Identity & creative direction

**Elevator pitch.** Homewood is a persistent, fully 3D cozy sandbox RPG and village builder for desktop and mobile browsers. Start with a small homestead in a beautiful wilderness. Farm, fish, hunt, forage, cook, craft, build and invite residents into your community. There is no prescribed story, objective or ending. Make a place that feels like home, at your own pace, for as long as you want.

The name honors Homewood, Alabama, the city where the creator grew up. The fictional world does not need to reproduce the real city. Its spirit is rooted in belonging, community and the comfort of returning to a familiar place.

### Design pillars
- **Freedom over instruction.** No mandatory quests, task chains, scripted rewards, completion target or required path. Optional contextual help explains controls, not what the player must accomplish.
- **A person in a place.** The player is a character who physically inhabits the world, not a disembodied mayor. The landscape, movement and atmosphere are as important as the economy.
- **Progression without obligation.** Skills, equipment, new residents and expanded building options open possibilities, not compulsory milestones. No overall level or village tier is required to succeed.
- **A world that belongs to you.** Players shape the layout, appearance, population and economy. There is no correct build or optimal playstyle required.
- **Respect the player's time.** No energy bars, daily chores, mandatory login streaks, crop death from absence, hunger penalties or paid timer acceleration. A break from the game is never a failure.

### Audience & experience
Players who enjoy the freedom of Minecraft, the warmth of Animal Crossing, the professions of RuneScape and the farming/cooking of Stardew Valley. The desired feeling is calm curiosity, tactile satisfaction and ownership. Sessions range from a minute on a phone to hours on a computer. There is no need to appeal to competitive survival players.

## 02 / World, character & presentation

### The starting experience
Choose a name and a basic character appearance, then enter a quiet landscape with a modest starter cabin, a little cleared ground, simple tools and a handful of seeds. Nearby: forest, meadow, river or lake, accessible stone deposits and room to build. A short dismissible control overlay is the only required instructional interface; the player can walk in any direction immediately. No NPC commands the player to complete a task.

Use a handcrafted starter map with a deterministic seed for the initial release. A fixed, thoughtfully composed environment is easier to polish and test than procedural generation. Expandable regions, seed-based variants, new biomes and terrain editing are later additions; a seamless infinite world is not an initial requirement. Existing saves must survive map/content updates.

### Character and camera
- Cute, readable stylized humanoid with a recognizable silhouette, customizable appearance and clothing. No class selection that locks out professions.
- Real 3D movement on the ground with collision, terrain following and smooth acceleration; idle, walk, run and interaction animations.
- Elevated third-person camera that follows the player, with rotation and zoom. Default perspective keeps character, nearby resources and terrain legible. Camera cannot clip through the ground or buildings.
- Desktop: WASD/arrow movement, mouse camera orbit, scroll zoom, E/context interaction, clickable tools and inventory. Touch: virtual movement stick, drag/pinch camera, large context action and toolbar. Bindings and gesture details are provisional.

### Art, sound & atmosphere
Low-poly but not primitive: rounded forms, handcrafted proportions, soft warm light, subtle shadows, lush greens, muted blue water, timber, terracotta and cream. Avoid generic flat geometric placeholders as the shipped art direction. Modular GLB assets share scale, palette and material style. Build a small art kit before expanding content: character, cabin, trees, rocks, flowers, grass, soil, crops, water and tools. Asset licensing and attribution must be tracked.

Use gentle acoustic/ambient music, spatial environmental sound, footsteps, chopping impacts, birds, water and weather. Day/night is aesthetic first; darkness never blocks ordinary play. Later, seasons, rain, fireflies, fireplaces and festivals deepen atmosphere without imposing chores. Provide independent music/SFX controls, reduced motion and readable UI.

## 03 / Activities & progression

The core loop is optional and cyclical: **explore or gather → use, trade or store materials → build or customize → enjoy the world → repeat whenever desired.** Each activity is worthwhile by itself. No global quest log or mandatory loop.

| System | Intended behavior | Initial scope |
|---|---|---|
| Farming | Till/prepare soil, plant, water, harvest; more crops, orchards and livestock later. Mature crops wait indefinitely. | A few crops, real elapsed growth, harvest and replant. |
| Fishing | Cast at water, wait for a bite, optional gentle timing interaction, catch based on habitat and equipment. | One fishing location type, several fish, simple rod. |
| Woodcutting & mining | Interact with resource nodes, collect materials, use better tools to access new resources. | Trees, rocks, wood and stone. Renewable nodes or replanting. |
| Foraging & hunting | Find wild plants and mushrooms; track wildlife and gather animal resources. Hunting is optional, non-graphic and not needed for basic survival. | Berries/mushrooms early; wildlife and hunting after core loop. |
| Cooking | Discover recipes through ingredients and experimentation; food is useful for trade, decoration or optional bonuses, never required for survival. | Simple recipes at a campfire or kitchen. |
| Crafting | Convert raw materials into tools, furniture, building pieces and supplies. | A small data-driven recipe catalog, clear costs. |
| Building | Place, rotate, move and remove buildings, paths, fences and furniture. | A small set of outdoor placeable objects and plots. |

Skills are independent and grow through successful related actions. Early candidates: farming, fishing, woodcutting, mining, foraging, hunting, cooking, crafting and construction. Unlocks might include new recipes, tools, visual items and efficiencies; they should never be necessary for all other playstyles. Experience curves, cap (if any), rarities and item values are balance decisions, not fixed requirements.

Tools may be upgraded, but routine durability repair and inventory friction should not become chores. No mandatory combat, player death loop or hunger/thirst system. Discovery catalogs (fish, crops, recipes) and a photo journal can offer optional self-directed collecting, never completion pressure.

## 04 / Resources, construction & time

### Resources and economy
Inventory is stack-based, with clear item icons, counts, search/filtering and storage access. Start generously; storage expansion can be enjoyable but basic inventory should not constantly interrupt play. Core raw resources: wood, stone, seeds, crops, fish, berries and mushrooms. Processed goods later include planks, flour, bread, furniture and metal tools.

An optional currency and local shops allow specialization: a player who prefers fishing can sell fish and obtain building materials. Essential early supplies must be attainable without waiting for a specific resident. No irreversible economic dead end, no forced grinding and no default premium currency. Purchases, crafting and building consume materials exactly once; canceling or invalid placement must not consume anything.

### Construction & personalization
Use a forgiving snap grid or placement lattice for foundations/plots, with rotation and previews; permit finer decoration placement where feasible. Preview valid/invalid placement, cost, collision and blocked access before confirming. Move objects easily; provide a generous refund policy (full materials for early furniture and structures is a starting proposal). Preserve saved positions and rotations. Players can leave the land wild, build a tiny fishing hamlet or grow into a busy town. No required housing density or population quota.

### Persistent time
Real-world timers progress when the game is closed. Store start/completion timestamps, not a running countdown. On return, calculate completed work from timestamps. Crops cannot wither because the player was absent; finished recipes and jobs wait to be collected. Offline production is bounded by actual inputs, storage and queued jobs; never produce unlimited resources through absence. No timer-dependent depletion or disaster while offline.

| Example activity | Proposed duration |
|---|---|
| Quick crops / wheat | 15 minutes |
| Tomatoes | 45 minutes |
| Pumpkins | 4 hours |
| Fruit tree growth | 24 hours |
| Bread / smelting | 2 / 5 minutes |
| Resident expedition | 1 hour |

These are test values, not final balance. Active gathering and crafting should remain available while timers run. Day/night lighting can use a separate accelerated world clock; it must not change real-world completion times. Optional quick management actions use the same rules and resources as in-world interactions.

## 05 / Residents & community

Residents are individuals, not resource-producing units. The player can invite someone to settle in Homewood because they like them. NPCs have names, appearances, personalities, interests, preferred surroundings, skills, homes and relationships. They can exist without an assigned job. Population expansion is a choice, never a progression requirement.

### Resident lifecycle
1. Encounter a potential resident through exploration, a visitor, or a future notice board that is informational rather than quest-driven.
2. Converse and learn about their personality and preferences. Invite them if the player wishes; offer a suitable available home.
3. The resident moves in, develops a daily routine, explores, socializes and optionally performs work.
4. The player may enable shared production or assign a workplace; residents retain leisure and personal interests. The player can change arrangements without punitive consequences.

| Example resident | Personality & behavior |
|---|---|
| Arthur | A quiet fisherman who likes a lakeside cottage, morning fishing and sharing his catch. |
| Hazel | An enthusiastic gardener who tends flowers and might run a plant shop. |
| Oliver | A carpenter who enjoys woodworking, furniture and improving his own home. |
| Poppy | A baker whose shop might become a gathering place for neighbors. |

These names are illustrative, not a fixed cast. Later residents may own shops, trade supplies, decorate their homes, build friendships and gather at local events. A player may remain alone indefinitely. Never require the player to recruit an NPC to progress in a profession.

### AI architecture
Start with deterministic schedules, needs/preferences, navigation, simple relationship variables and authored dialogue. Use a state machine or utility scoring to choose activities; avoid an LLM call for ordinary walking, work or inventory changes. Later, optional generative AI can personalize conversations, using a bounded character profile and relevant memories. Keep rules and inventory mutations in game code, not generated dialogue. Validate any AI-suggested action; cap latency and cost, use fallback authored lines, and avoid transmitting sensitive player data. Offline simulation is timestamp-based, not continuous AI inference. Residents do not abandon the world or starve while the player is away.

## 06 / Interface, platform & persistence

### Two interfaces, one world
Desktop and mobile both support the actual 3D world. Desktop prioritizes an immersive viewport with a compact toolbar, contextual interaction hints and lightweight inventory/build panels. Mobile supports touch movement and camera plus an optional quick management view: harvest ready crops, plant available seeds, collect work, queue recipes, inspect storage or residents. No mobile-only resources or separate progression. Portrait quick actions and landscape exploration are useful defaults, not hard requirements.

Keep the viewport uncluttered. Core views: world, inventory/storage, crafting/cooking, building catalog, skills, resident directory and settings. No task feed or daily reward modal. Use explicit feedback for actions, readable status labels, adequate touch targets, scalable text, and controls that remain reachable without scrolling during normal world play.

### Proposed stack
| Component | Proposed implementation |
|---|---|
| 3D engine | Babylon.js with WebGL 2 baseline; optional WebGPU after testing. |
| Client | TypeScript, React, Vite; separate simulation and UI from rendering. |
| Assets | GLB/glTF models and animations, texture atlases, shared materials. |
| Local persistence | IndexedDB with versioned saves and export/import for debugging/recovery. |
| Accounts & sync | Supabase Auth/Postgres; server-validated mutations and per-user access policies before public use. |
| Deployment | GitHub repository, Vercel static client hosting; server functions for protected operations. |
| Mobile | Responsive browser UI, optional PWA install; reduced graphics settings. |

Keep engine-specific APIs in adapters; game rules should be testable without a renderer. Use data-driven definitions for items, recipes, crops, nodes, buildings and NPC archetypes. Source code structure proposal: src/game (rules), src/world (scene and assets), src/ui, src/data, src/persistence, tests. Exact package versions and deployment choices must be verified at implementation time.

### Save and security contract
A save includes schema version, world seed/map version, player identity and position, inventory/storage, skills, plots and timestamps, placed objects, resource nodes, residents, job queues and settings. Stable IDs support future content migration. Save after meaningful changes and periodically; restore after reload. In cloud mode, authenticate ownership, use authoritative timestamps and atomic/idempotent mutations, and reject stale writes or reconcile explicitly. Never silently overwrite a newer save from another device. Keep secrets server-side. Prototype local saves are not yet cross-device saves.

## 07 / Build plan & first playable

Development priority: **prove the world is enjoyable to inhabit before building a large management system.** Establish mobile compatibility and save architecture early, then implement one complete small activity loop. A feature is not done just because its menu exists.

| Milestone | Deliverable / exit gate |
|---|---|
| M0 — Foundation | Initialize repo, engine/client skeleton, content definitions, dev commands, asset provenance log and save schema. App opens and renders reliably. |
| M1 — A place to live | Polished compact 3D starter map, animated player, camera, collisions, desktop/touch controls, ambient lighting and sound. Explore without a goal. |
| M2 — First homestead | Gather wood/stone, store items, plant/water/harvest crops using timestamps, place a few objects and restore local progress. Add basic fishing when core interactions are stable. |
| M3 — Everyday life | Cooking, crafting, additional resources and skills, improved building and storage, polished UI. |
| M4 — A community | Invite initial NPCs, assign homes, navigation, schedules, dialogue and optional work. |
| M5 — Persistent release | Cloud accounts/sync, mobile quick actions, offline timer validation, security and performance testing. |
| M6+ — Growth | New biomes, livestock, hunting, richer residents, commerce, terrain editing, visits and optional community features. |

### First playable acceptance criteria (M1)
- A browser opens to a cohesive landscape with a cabin, clearing, trees, rocks and fishable-looking water; no placeholder-heavy world in the milestone review.
- The player can walk/run in any direction, traverse paths and stop without jitter; solid obstacles prevent passage. Camera orbit and zoom work without disorientation.
- Desktop and touch inputs work with the same controls abstraction; menus do not move the character or intercept unintended input.
- Test on a desktop Chromium browser and at least one real iOS Safari and Android Chrome device before calling mobile supported. Provisional targets: 60 FPS desktop and 30 FPS on a representative midrange phone at reduced quality; report measured results, not assumptions.
- The game survives a 30-minute session and repeated scene interactions without obvious growing memory use or control failures. Visual style is coherent enough to judge the game, not just the engine.
- No quests, forced onboarding, hunger, energy drain or login requirements. The world itself must feel inviting.

M2 adds an end-to-end test: gather material, plant a seed, close/reopen, harvest after its ready time, place an object, reload and verify all counts and positions. Test duplicate actions, blocked placements, inventory capacity and corrupted/migrated saves. Use browser automation for repeatable checks and real-device testing for graphics/controls.

## 08 / Scope boundaries & working agreement

### Not in the first playable
Multiplayer, public trading, massive procedural worlds, advanced terrain sculpting, building interiors, full animal husbandry, generative conversations, complex simulation economies, extensive item catalogs, monetization and elaborate character creation. These are not rejected; they are deliberately deferred so we can validate the world first. There is no requirement for an MMO, PvP, leaderboards or social competition. Later social features must be optional and preserve a private personal world.

### Performance and maintainability
Use instanced repeated scenery, distance culling, limited draw calls, shared materials, compressed textures, pooled effects and lightweight collision shapes. Keep simulation updates independent of rendering; pause expensive graphics when the tab is hidden, then reconcile elapsed time. Load world assets progressively and provide a low-quality mode. Profile real hardware before expanding the map or adding AI. Build for long sessions, not only a screenshot.

### Open decisions to revisit through prototypes
- Exact camera distance, movement feel, proportions and art kit selection; confirm through M1 playtesting.
- Starting map size, crop timers, skill unlock curves, inventory limits and resource regeneration; balance through M2/M3.
- NPC recruitment interface, resident cap, economy and degree of autonomy; test in M4.
- Cloud conflict strategy, offline support boundaries, production caps and public release security; finalize before M5.
- Commercial name availability, licensing, hosting costs and monetization; not yet researched or approved. Avoid spending on these before the core game is proven.

### Development workflow
Treat this document as the reference, not an immutable implementation contract. Store it in the repository at docs/HOMEWOOD_GAME_DESIGN.md. Record significant decisions and changes with date, reason and approval status. Keep a concise README with setup/run/test instructions, an asset license manifest and a changelog. Make small reviewable changes, test them, and avoid replacing functioning systems simply to add features. When a proposed feature conflicts with the design pillars, surface the conflict before implementing it. Distinguish planned, implemented and verified features in all development reports.

**Next action:** create a dedicated Homewood repository and commit this document. Build M0 and M1: one lovely, walkable 3D homestead with a consistent art style, a real character, satisfying movement and working touch controls. Do not implement the entire design at once. Evaluate the feel of that world before proceeding.

**North star:** Homewood is a place you want to spend time, not a game you feel compelled to finish.