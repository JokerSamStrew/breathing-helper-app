# AGENTS.md

Project context for coding agents working on **Breathe**, a no-signup breathing
visualizer.

## What this is

A single-page Vite + React 19 + TypeScript app that paces breathing with an orb.
Ten fixed techniques, a pace multiplier, a session timer, optional Web Audio
cues, and `localStorage` preferences. There is no backend, routing, auth, or
network data layer. Keep it that way unless asked.

## Commands

```bash
pnpm install
pnpm dev            # Vite dev server, http://localhost:1420
pnpm build          # tsc -b && vite build
pnpm lint           # oxlint
pnpm test           # vitest run
pnpm preview        # serve dist/
pnpm desktop:dev    # native Tauri window (Rust required)
pnpm desktop:build  # native release bundle
```

Run `pnpm test && pnpm build && pnpm lint` before handing work back. The unit
tests cover the pure clock and technique data; browser verification is done
manually or with a temporary Playwright script (remove it and its dependency
afterwards). Rust 1.90+ and the platform build tools are only needed for
`desktop:*`; the web app builds without them.

## Architecture

- `src/App.tsx` — page shell, background, persisted settings (`useStoredState`),
  document title.
- `src/components/BreathingStage.tsx` — owns the session via
  `useBreathingSession`, wires audio cues, keyboard shortcuts, controls and
  stats.
- `src/components/BreathOrb.tsx` — visual orb. It does not animate itself: each
  frame it samples the live session clock (`samplePhase`) and writes its
  transform directly, so it can never drift from the phase timing.
- `src/hooks/useBreathingSession.ts` — the clock wrapper. A
  `requestAnimationFrame` loop mutates a ref and publishes a snapshot to React
  roughly every 90 ms, plus on phase changes and completion. It is the source of
  truth for `status`, `phaseIndex`, elapsed times and cycles. All timing math is
  delegated to the pure `advanceSession` in `src/lib/session.ts`.
- `src/lib/session.ts` — pure session clock: phase/cycle math, completion,
  minimum phase duration, background catch-up and cue events. No React, no
  timers, fully unit-tested.
- `src/lib/settings.ts` — storage keys, duration options, pace bounds and the
  validators used when reading persisted preferences.
- `src/lib/techniques.ts` — technique data and helpers. All phase timings are
  stored at 1× pace; `scalePhases` divides by the speed multiplier. Technique
  phases are a non-empty tuple; `phaseAt` is the safe indexed read.
- `src/lib/audio.ts` — lazily created `AudioContext` and short filtered sine
  chimes per phase kind. `primeAudio()` must run inside a user gesture.
- `src/lib/favicon.ts` — stage hue map and a cached SVG-data-URL favicon
  generator. `useStageFavicon` (called from `BreathingStage`) rewrites
  `<link rel="icon">` when the phase or status changes.
- `src/hooks/useWakeLock.ts` — best-effort screen wake lock while a session is
  running. Unsupported browsers/webviews simply ignore it.
- `src/index.css` — Tailwind import, font imports, theme tokens, and custom
  classes for the orb, halo, aurora, grain, buttons and range input. Most layout
  and typography is Tailwind utilities in components.
- `src-tauri/` — native shell. `tauri.conf.json` holds the window, CSP and
  bundle config; `src/lib.rs` registers the window-state plugin; capabilities
  live in `capabilities/default.json`. The Vite build is embedded as-is, so
  desktop and web share every component.
- `vite.config.ts` — fixed dev port 1420 (strict) so `pnpm dev` and
  `tauri dev` never race for 5173. `tauri.conf.json`'s `devUrl`, the dev CSP
  `connect-src`, and this port must stay in sync. The same file configures
  `vite-plugin-pwa`: the manifest and service worker are web-only, and
  `src/main.tsx` registers the worker only outside Tauri.

## Invariants and gotchas

- **The orb must read the live clock, not the React snapshot.** `BreathOrb`
  calls `samplePhase()` from `useBreathingSession` on every animation frame and
  writes `element.style.transform` itself. The 10 Hz React snapshot is only for
  text and stats. Do not switch the orb to a CSS transition, a keyframe
  animation, or a transform derived from snapshot props: any of those reintroduce
  a snap at phase boundaries. `runId` changes and non-running statuses are
  positioned with `useLayoutEffect` before paint.
- **Settings changes restart an active session, they don't stop it.** The effect
  in `BreathingStage` calls `restart()` when technique, pace or duration changes.
  Running sessions begin again with the new phases (and cue the first inhale);
  paused sessions stay paused at the start; idle/complete sessions return to
  idle. Pace changes pass `false` so dragging the slider does not fire a cue on
  every step. Do not replace this with `reset()` — stopping the session on a
  technique switch is a known regression. The work is done in an effect rather
  than by remounting so the pace slider keeps focus while dragged.
- **`durationMinutes === 0` means open-ended.** Do not treat it as falsy/finished.
  `sessionProgress` is `null` in that mode and the orb ring switches to a
  spinning dashed ring.
- **The visible clock caps frame deltas at 250 ms**
  (`MAX_VISIBLE_FRAME_MS` in `src/lib/session.ts`) so a stalled frame does not
  skip whole phases on return. When the document is hidden, deltas are uncapped
  instead: a running session must keep real time (and keep chiming) while the
  window is minimized. A 500 ms watchdog interval steps the same `tick` when
  `requestAnimationFrame` is paused. `advanceSession` suppresses per-phase cues
  for gaps over `BACKGROUND_GAP_MS` (1500 ms) and returns only the landing cue,
  so returning from the background never plays a burst of chimes.
- **Long background gaps skip cycles arithmetically.** For an open-ended session
  the clock jumps whole cycles instead of looping over every missed phase, so a
  session left running for days catches up in O(phases). Timed sessions clamp
  the delta to their remaining limit, which also bounds the loop.
- **Phase changes can cross multiple phases in one tick** (e.g. very fast breath
  of fire); the loop consumes `remaining` in a `while` loop. Preserve that.
- **Completion clamps `totalElapsedMs` to the limit** before setting `complete`,
  and stops the rAF loop without scheduling another frame.
- **Small muted text stays at `text-white/50` or brighter.** The page base is
  `#05080f`; `/25`–`/40` fails WCAG AA at small sizes. Use low alpha for
  borders, glows and decoration, not for labels, hints or stats. The same floor
  applies to inline `rgba(255, 255, 255, …)` text colors.
- **The screen wake lock is best-effort.** `useWakeLock` only requests it while
  a session is running and silently gives up when the API is unavailable or
  denied. Never make breathing, timing or audio depend on it.
- **Audio defaults off.** Persisted `breathe.sound` controls cues. The toggle
  primes audio and plays one inhale cue when turning sound on.
- **Technique hue drives all accents.** Each technique has a `hue` (0–360); it is
  passed into CSS custom properties `--orb-hue` and `--page-hue`. Avoid hardcoded
  accent colors in new UI — derive them from the hue like the existing
  components do.
- **The favicon follows the breath, not the technique.** `FAVICON_STAGE_HUES` in
  `src/lib/favicon.ts` maps inhale/hold/exhale/rest/complete to fixed hues;
  idle falls back to the technique hue and paused uses the current stage hue,
  dimmed. Update both the favicon and this map if stage colors change.
- **`runId`** increments on every fresh begin/reset. It exists solely to make the
  orb reposition (and restart its frame loop) for a new session.
- **Reduced motion:** `prefers-reduced-motion` disables the aurora and open-ended
  ring spin and button translation in `index.css`. Keep new continuous
  animations behind that media query.

## Native shell gotchas

- The app runs from the `tauri://localhost` (production) or
  `http://localhost:1420` (dev) origin. The production CSP in
  `src-tauri/tauri.conf.json` allows `'self'`, `data:` images/fonts and Tauri
  IPC; the dev CSP additionally allows inline scripts and the Vite HMR socket.
  If you add a remote asset, API call or inline worker, update both.
- `@fontsource` fonts and audio are all bundled. The app must keep working
  offline and make no network requests; do not add a CDN dependency.
- `localStorage` is persisted by the system webview, so the same
  `breathe.*` keys work in the desktop app. No migration is needed.
- `backgroundThrottling: "disabled"` keeps the webview's timers, frame loop and
  audio running while the window is minimized. Do not remove it: the session
  clock, orb and phase chimes depend on it. The hook's watchdog interval covers
  platforms where Tauri ignores the setting, and `BreathingStage` re-primes the
  `AudioContext` on `visibilitychange`/`focus`.
- Window geometry is restored by `tauri-plugin-window-state`; the capability
  entry `window-state:default` is required if JS ever calls the plugin.
- The PWA service worker is web-only. `src/main.tsx` registers it only when
  `__TAURI_INTERNALS__` is absent; `vite-plugin-pwa` is configured with
  `injectRegister: false`. Do not switch back to injected registration or the
  desktop app will log a failed service-worker request.
- Changing the app icon: `pnpm tauri icon public/favicon.svg` regenerates
  `src-tauri/icons/` (all platforms) from the same orb artwork. The web PWA
  icons in `public/` are generated from the same SVG with `rsvg-convert`; the
  maskable variant uses a full-bleed square background so launchers can crop it
  to any shape.

## Adding or editing a technique

1. Add an entry to `TECHNIQUES` in `src/lib/techniques.ts` using the
   `inhale` / `hold` / `exhale` / `rest` helpers.
2. Volumes are 0–1 and must be continuous across phases: each phase's `from`
   should equal the previous phase's `to`, otherwise the orb visibly jumps.
3. Give it a unique `id`, a `hue`, and copy in the voice of the existing entries
   (calm, plain language, no medical claims).
4. Nothing else needs registering; the grid, pattern label, pace scaling and
   persistence all derive from this array.
5. Run `pnpm test` — the invariant test checks unique ids, continuous volumes,
   positive phase lengths, scaling and the pattern helpers.
6. Update the README technique table if you add or remove one.

## UI and accessibility conventions

- Dark theme (`#05080f`), Manrope for UI, Instrument Serif italic for display
  headings, generous letter-spacing for small uppercase labels.
- Use the existing `primary-button`, `secondary-button` and `pace-range` classes
  for controls; they read `--orb-hue`.
- Keep focus-visible outlines, `aria-pressed` on toggle/pill buttons, the
  live-region announcement in `BreathingStage`, and the hidden
  `role="progressbar"` in sync with any control changes.
- Icon-only buttons need `aria-label`. Controls already define keyboard behavior:
  <kbd>Space</kbd> toggles, <kbd>R</kbd> resets; the handler ignores events from
  inputs, buttons and links.
- Check at 320 px width; the app must not scroll horizontally.

## Known leftovers

These Vite template files are unreferenced and safe to remove if you have
permission to delete files: `src/App.css`, `src/assets/hero.png`,
`src/assets/react.svg`, `src/assets/vite.svg`, `public/icons.svg`. Do not import
them.

`.preview-*.png` files at the repo root are temporary screenshots and are
gitignored.
