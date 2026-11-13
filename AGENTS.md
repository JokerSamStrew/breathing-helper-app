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
pnpm dev        # Vite dev server, http://localhost:5173
pnpm build      # tsc -b && vite build
pnpm lint       # oxlint
pnpm preview    # serve dist/
```

Run `pnpm build && pnpm lint` before handing work back. There is no test runner;
browser verification is done manually or with a temporary Playwright script
(remove it and its dependency afterwards).

## Architecture

- `src/App.tsx` — page shell, background, persisted settings (`useStoredState`),
  document title.
- `src/components/BreathingStage.tsx` — owns the session via
  `useBreathingSession`, wires audio cues, keyboard shortcuts, controls and
  stats.
- `src/components/BreathOrb.tsx` — visual orb. It does not animate itself: each
  frame it samples the live session clock (`samplePhase`) and writes its
  transform directly, so it can never drift from the phase timing.
- `src/hooks/useBreathingSession.ts` — the clock. A `requestAnimationFrame` loop
  mutates a ref and publishes a snapshot to React roughly every 90 ms, plus on
  phase changes and completion. It is the source of truth for `status`,
  `phaseIndex`, elapsed times and cycles.
- `src/lib/techniques.ts` — technique data and helpers. All phase timings are
  stored at 1× pace; `scalePhases` divides by the speed multiplier.
- `src/lib/audio.ts` — lazily created `AudioContext` and short filtered sine
  chimes per phase kind. `primeAudio()` must run inside a user gesture.
- `src/lib/favicon.ts` — stage hue map and a cached SVG-data-URL favicon
  generator. `useStageFavicon` (called from `BreathingStage`) rewrites
  `<link rel="icon">` when the phase or status changes.
- `src/index.css` — Tailwind import, font imports, theme tokens, and custom
  classes for the orb, halo, aurora, grain, buttons and range input. Most layout
  and typography is Tailwind utilities in components.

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
- **The clock caps frame deltas at 250 ms** (`clamp(now - lastTick, 0, 250)`) so
  background-tab throttling does not skip whole phases on return.
- **Phase changes can cross multiple phases in one tick** (e.g. very fast breath
  of fire); the loop consumes `remaining` in a `while` loop. Preserve that.
- **Completion clamps `totalElapsedMs` to the limit** before setting `complete`,
  and stops the rAF loop without scheduling another frame.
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

## Adding or editing a technique

1. Add an entry to `TECHNIQUES` in `src/lib/techniques.ts` using the
   `inhale` / `hold` / `exhale` / `rest` helpers.
2. Volumes are 0–1 and must be continuous across phases: each phase's `from`
   should equal the previous phase's `to`, otherwise the orb visibly jumps.
3. Give it a unique `id`, a `hue`, and copy in the voice of the existing entries
   (calm, plain language, no medical claims).
4. Nothing else needs registering; the grid, pattern label, pace scaling and
   persistence all derive from this array.
5. Update the README technique table if you add or remove one.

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
