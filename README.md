# THE LONER — V16.2 Immersion Edition

ARKEDY Games | PC and mobile | Development build

## Quick play
Open `portable/index.html` in a compatible HTML editor/browser (internet needed for Three.js). On desktop, use a local HTTP server such as VS Code Live Server. On iPhone, use the HTML editor that worked with V15. Landscape recommended. Desktop intro skip: K; mobile: tap SKIP INTRO. E / USE interacts with doors, pickups, drawers and hiding spots. There is no scanner activation key: the minimap is permanent during gameplay.

## V16.2 hotfix

- Initialize the entity patrol only after the cinematic places it outside the elevator. Route it toward the main office first; reset stalled patrol state without teleporting.
- Regression tests run the actual movement loop for normal and skipped introductions using mocked rendering.

## V16.1 hotfix
- Hinged doors swing horizontally; wide openings use double leaves. Collision follows the rotating panels. Existing elevator animation unchanged.
- Each ammo box adds two cells without a five-cell cap. Pickups work before acquiring the launcher; acquiring it adds five cells. Chapter entry retains surplus and provides at least five cells. Checkpoints still save chapter only.

## V16 changes
- Permanent rotating circular objective minimap, offscreen edge markers, remaining objectives, supplies and exit status. No entity tracking.
- 20 animated hinged door assemblies (16 room/passage doors and four exit doors). Player and entity collision follows the door opening state. Door sounds, enemy automatic opening, timed exit transitions, objective locks and existing code gate. Existing elevator cinematic retained.
- Chapter briefings freeze simulation until dismissed; optional review from pause menu. Manager's intro can be skipped; essential gameplay state initializes.
- Basement: 11 registered hiding spots (previously 4); archive: 12 (previously 4). Additional cover tables and partitions. Central navigation routes maintained.
- Lighting warning flickers followed by either a false alarm (50%), short blackout (30%, 5–15 seconds), long blackout (15%, 15–30 seconds), or partial lighting failure (5%, 5–18 seconds). Quiet gaps 22–65 seconds; reduced-flash setting softens warning flicker.
- New `src/immersion.js` module for lighting, map coordinates and door geometry. Existing V15 campaign, settings, mobile controls, original assets, stamina and checkpoint system retained.

## Development and validation
`npm install` then `npm run dev` for Vite, `npm run build` for production. `npm run portable` generates the single-file version; `npm test` runs module tests; `npm run test:layout` runs mocked Three.js/DOM logic and navigation-grid checks. These checks are not actual WebGL rendering or full player playthroughs. The mock test checks reachable task locations and hiding spots with doors traversable, intro skip, transition scheduling, guide state, door collision and lighting state. Actual browser/iPhone performance, visual alignment of doors, audio, touch interactions and full campaign completion still require playtesting. CDN DNS unavailable in build environment, so no live rendering or production Vite build was verified. The portable HTML retains remote Three.js imports.

## V15 baseline notes (historical)
# THE LONER — Foundation Edition V15.0
ARKEDY Games | PC + mobile | Three.js 0.170.0

## Play now (no installation)
Open `portable/index.html` in a browser or a capable HTML preview/editor on iPhone. The portable build embeds the stylesheet, game source, original SVG and WAV assets. It still downloads Three.js and its addons from jsDelivr, so internet access is required. On desktop, use a local server if the browser blocks local module imports. Rotate phones to landscape and press New Game. Existing chapter checkpoints use the same storage key as V14; availability depends on the browser/editor origin.

## Development project
From the folder, run `npm install` and `npm run dev` (requires Node.js and internet for dependency installation). Vite prints a local URL. `npm run build` creates the deployable `dist/` folder; `npm run preview` serves it. The game can also run without npm via a static server (`python -m http.server 8000`) and the root index, with Three.js loaded from CDN. To regenerate the phone-friendly standalone file after changes, run `npm run portable`. `npm test` runs pure module tests without dependencies.

## Controls
PC: WASD, mouse, Shift sprint, C crouch, E use/hide, F flashlight, M scanner, Q or left-click pulse, Esc pause. Mobile: joystick, right-side swipe, USE/CROUCH/LIGHT/SCAN/PULSE/RUN and pause buttons; numeric keypad for archive puzzle. Settings offer sensitivity, camera-motion toggle, FPS display, graphics, volume and reduced flashes.

## Foundation update
- Stamina drains while sprinting and recovers faster while resting or hiding. Exhaustion blocks sprint until stamina reaches 30%. All four stages and the rooftop use smoother acceleration/turning with immediate stop when input is released. Existing collision checks remain in place.
- Office entity hearing is reduced behind occluding geometry and the entity may inspect the vicinity of the last remembered position after losing the trail. Existing hiding safety is retained.
- Preferences persist locally, independently of campaign checkpoints. FPS overlay shows actual render FPS and simulation callback rate.
- Low mobile preset disables antialiasing, uses a maximum 0.85 pixel ratio, and caps rendering at approximately 30 FPS (simulation remains independent). Cinematic postprocessing and environment lighting are initialized lazily when a higher preset is used. Medium/high keep the V14 bloom/film effects; multisample target is removed to lower memory cost.
- Original SVG security notice and original synthesized distant-impact WAV are separate assets, embedded in portable build. Existing procedural audio remains as fallback.
- All four V14 chapters, manager intro, randomized relic/drawer placement, launcher, scanner, death sequence and rooftop finale remain in the campaign source. V14 is not overwritten.

## Source map
- `src/campaign.js`: retained V14 campaign, world geometry, interactions, audio, rendering integration and touch input. This intentionally remains one module to avoid destabilizing the interconnected campaign state.
- `src/player.js`: stamina and movement model.
- `src/ai.js`: hearing and search-point helpers.
- `src/settings.js`: preferences and rendering scale.
- `src/performance.js`: frame pacing and metrics.
- `src/assets.js`, `assets/`: artwork and audio references/files.
- `src/style.css`: menu, HUD, touch UI.
- `tools/portable.mjs`: reproducible portable builder.
- `tests/`: six automated module tests.

## Validation and limitations
Both JavaScript entry formats pass Node syntax checks; all six module tests pass, and the portable build contains both assets inline. CDN DNS access is unavailable in the build environment, so a real browser/WebGL playthrough, iPhone FPS benchmark, and npm/Vite production build were not verified. No Windows executable is included. Existing campaign logic has not been fully refactored into individual map/audio modules; this is the first modular step. V15 is a test build, not a verified release.
