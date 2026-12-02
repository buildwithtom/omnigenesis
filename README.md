# OmniGenesis

OmniGenesis is a native-scroll journey through cosmic and geological history. It opens on a single point of light. In Act II, one three-dimensional globe accumulates a crust, survives a giant impact, cools and develops oceans.

| Entry | Journey |
| --- | --- |
| `/` | Cosmos passes through the solar nebula into seven Earth scenes and ends beneath the ancient ocean at the Act III handoff. |
| `/cosmos/` | The original twelve Cosmos scenes, including the young Earth study, followed by the coeval formation scene and the early-life handoff. |
| `/earth/` | All ten geological milestones, including oxygenation, the two Cryogenian glaciations and Pangaea. |

Scene IDs work as fragments, for example `/earth/#great-collision` and `/earth/#restless-planet`. Home and End seek within the current edition. Both standalone acts open with a point of light and the scroll cue. The diamond opens the chapter index. Select a scene’s caption for its scientific interpretation and sources.

## Run locally

Use Node.js 20.19+ or 22.12+ and npm.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Scroll, swipe, or use the arrow keys. Select a caption for evidence. The diamond opens the index. Select a section for its page, or use the bottom gear for settings. The waveform in the lower corner switches the score on or off. Select an epoch in the index to jump there, or open Evidence for its science notes. “Replay this chapter” in the notes plays the scene from its beginning and rests before the next transition.

## Build and deploy

```sh
npm run build
npm run preview
```

The production site is the contents of `dist/`. For Cloudflare Pages, select `npm run build` and the `dist` output directory. For GitHub Pages, upload that directory as a Pages deployment artifact. Vite emits relative asset paths and a real index file for each chapter directory. Direct links work under project subdirectories on static hosts. The site uses local fonts and runs without a server-side application, credentials or paid services.

## How the experience works

- **Timeline.** Native document scroll determines one global progress value. Chapter weights assign each epoch a share of the scroll range. A pure evaluator returns the chapter, local progress and transition amount. A single fling can reach the adjacent chapter. In both acts the image travels at a bounded speed and eases into the landing. A reversal cancels pending travel. Chapter links and Home/End seek directly. A history-entry position restores the journey across reloads.
- **Rendering.** A single WebGL context draws an oversized triangle with deterministic procedural fragment shaders. Each scene ID selects a field. Scroll sets its historical state. A separate ambient clock drives cloud flow, stellar parallax, disk motion and Earth’s rotation. Neighbouring fields share a spatial transition over the end of an epoch. The renderer issues one draw for an isolated chapter or two during a transition. The opening is a single symbolic light.
- **Performance.** The opening paints before the shader module loads. All chapter fields share one linked program. The engine animates the active field while the journey is visible. It rests on the opening, pauses behind the menu and sleeps in a hidden tab. Reduced motion pauses ambient animation and preserves deterministic scene poses. Auto quality uses sustained frame intervals and a longer recovery window to adjust the pixel budget, star sampling and noise detail. A lost context leaves navigation and text available while the renderer rebuilds its resources.
- **Captions.** Each chapter settles into view before its sentence fades in. A deliberate scroll releases the lettering into a 1.75-second drift. Small nudges leave the line readable. Once dispersed, the line stays hidden for that visit. Its evidence remains available in the index. Revisiting or replaying the chapter brings the line back. A small 2D canvas samples its actual glyph positions and carries their grains along curved paths. Font loading and resizing invalidate the glyph map. Reduced motion presents the line immediately.
- **Interface.** Scientific details, sound and chapter navigation live in the diamond menu. A native modal dialog handles focus containment. Reduced motion follows the system preference until overridden, and keeps a representative pose for each chapter. After 30 seconds without input, autoplay advances the journey and holds each landing for 9 seconds. User input interrupts playback. Open menus, hidden tabs and reduced motion suspend autoplay. Sound starts muted on a first visit. Enabling it adds the original score and a filtered Earth ambience that changes with the scene. Sound, autoplay and visual preferences persist across visits.
- **Extending the journey.** Add a chapter record with a unique ID, positive weight, evidence notes and references. Route its ID to a field in the renderer and add its GLSL evaluator. Scroll ranges and chapter navigation derive from the records. Edition itineraries in `src/content/journey.ts` refer to shared scientific events. Future acts can reuse the `first-spark` event for the start of the biological record.

## Earth rendering and chronology

The Earth chapter reuses the Cosmos context, fullscreen triangle, adaptive pixel budget, native scroll loop, audio engine and dialog. The renderer intersects a sphere analytically and samples a locally baked spherical crust field. Shader layers add fault heat, cloud shadows, atmospheric scattering, water, ice, orbital material and the Moon. At the shoreline the camera settles over a basalt bench. Scrolling takes the lens through the waterline to a sediment-bound microbial mat. A traced mask confines moving surf to the water, and refracted light moves across the submerged rock. The illustrated positions and materials are artistic controls.

- [Earth scenes](src/content/earth.ts) hold narration, uncertainty notes and dates. [Chronological events](src/content/events.ts) give each event an identity independent of the act that presents it. [Geological time](src/engine/geological-time.ts) formats the clock and event intervals.
- [Planet poses](src/engine/planet.ts) interpolate surface and camera parameters. The [Earth shader](src/shaders/earth.glsl) derives the collision, debris and lunar assembly from scroll position. The shore and microbial-mat scenes use two locally bundled original reconstruction plates in both WebGL and fallback modes. The other eight fallback stills are orbital shader renders.
- [Earth references](src/content/earthSources.ts) include NASA, USGS, the Smithsonian, original isotope and microbial studies, and the PaleoMAP dataset. The four coastline frames represent 400, 300, 200 and approximately 100 million years ago. Intermediate coastlines are illustrative blends. [Attribution and processing notes](public/licenses/palaeogeography.txt)
- [Original artwork and sound credits](public/licenses/earth-artwork.txt) cover the remaining Earth assets. Running `node scripts/make-crust.mjs` with the optional `cwebp` encoder installed regenerates the crust map. The production build uses the bundled assets.

## Science and artwork

Chapter text, dates, confidence notes, pacing weights and source IDs live in [chapters.ts](src/content/chapters.ts). [sources.ts](src/content/sources.ts) records authoritative URLs, known publication dates and verification dates. Evidence panels identify observations, hypotheses and artistic interpretations. Epochs overlap and the journey uses non-linear pacing. The opening zero represents an undefined clock.

Chapter 07 includes the dated Webb observation of MoM-z14 at about 280 million years after the Big Bang. Its evidence panel links to [NASA’s January 28, 2026 release](https://science.nasa.gov/missions/webb/nasa-webb-pushes-boundaries-of-observable-universe-closer-to-big-bang/).

The shader fields, lettering effects and audio were created for this project. The Milky Way flight enters a spiral arm and shares a focal cloud with the solar-system scene. The synthesised score pairs low sustained tones with a sparse forty-second melody. The menu pairs self-hosted Radley headings with Charter or a system serif for longer notes. The last-scattering veils, young planets and molten surface are artistic interpretations. Radley, Instrument Serif and IBM Plex Mono are self-hosted under the SIL Open Font License. The licences ship in [public/licenses](public/licenses/).

## Verification

```sh
npm test
npm run test:browser
npx playwright install webkit
WEBKIT=1 npm run test:browser
```

The browser suite defaults to installed Google Chrome. It can use another Chromium channel through `PLAYWRIGHT_CHANNEL`. The WebKit run uses Playwright’s installed WebKit build. Tests start Vite automatically or reuse the server on port 5173. Screenshots are written to the ignored `test-results/` directory.

The tests cover weighted boundaries, reverse traversal, reconstruction of a reduced-motion scene, ambient movement at rest, delayed caption appearance, glyph dispersal, source integrity, native wheel scrolling, rapid touch swipes, keyboard seeking, reload restoration, viewport rotation, menu focus, sound controls, idle playback, settings switches, the quality slider, user preferences, missing graphics code, context loss and restoration.

The Earth checks cover forward and reverse impact scrubbing, direct links, the early-life handoff, all ten evidence panels, shared caption and diamond-menu navigation, mobile orientation, context loss and decoding fallback imagery under a static project subpath. The npm build includes the strict TypeScript check. This project has no separate lint script.

**Act I visual checks.** Inspected the minimal opening, Cosmic Dawn, moving Earth and the dust leaving the letterforms. Compact-phone checks keep captions within the viewport. The WebKit run checks the interface and graphics on the desktop engine. Physical iPhone, Android, trackpad hardware and audible output still need device checks.

**Performance diagnostic.** Open the development server with `?diagnostics=1` to see the frame interval, estimated FPS, draw count and active quality. It is omitted from production builds. The traversal test records median and 95th-percentile animation-frame intervals over 180 frames at 1280 × 800. These are browser frame-delivery measurements rather than GPU timer queries.

On a MacBook Air with Apple M1, 8 GB memory and macOS 26.6.2, a 180-frame sample at Balanced quality returned these intervals on the local development build.

| Browser environment | Median | 95th percentile |
| --- | ---: | ---: |
| Headless Google Chrome, ANGLE Metal | 16.7 ms | 16.7 ms |
| Playwright WebKit 26.0, Apple GPU | 17 ms | 18 ms |

For a manual device check, reverse direction during the first stellar ignition, then jump to Earth and back through the index. Rotate the device while the chapter is visible and check the caption above the corner controls. Toggle the score with the waveform, background the tab and return. Select the caption and open its evidence links.
# omnigenesis
