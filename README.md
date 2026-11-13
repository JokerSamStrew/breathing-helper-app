# Breathe — a breathing visualizer

A small, calm web app that paces your breathing with an expanding and softening
orb. Ten guided rhythms, adjustable pace, a session timer and optional soft
audio cues. No accounts, no backend, no tracking.

Inspired by the core experience of
[deepbreathingexercises.com/breathing-visualizer](https://deepbreathingexercises.com/breathing-visualizer).

## Features

- **Visual breathing guide** — the orb grows on the inhale, holds, and softens
  on the exhale. Phase, countdown and a live coaching cue sit in the centre.
- **10 techniques** — box breathing, 4–7–8, coherent breathing, physiological
  sigh, pursed lip, nadi shodhana, belly breathing, Buteyko, Wim Hof and breath
  of fire. Switch at any time: a running session restarts with the new rhythm
  and keeps its audio cues.
- **Pace control** — stretch or shorten every phase from 0.6× to 1.5×.
- **Session length** — 1, 2, 3, 5 or 10 minutes, or an open-ended session.
- **Live stats** — elapsed time, completed cycles and breaths per minute.
- **Optional audio cues** — a quiet chime marks each new phase, generated with
  the Web Audio API. Off by default.
- **Keyboard shortcuts** — <kbd>Space</kbd> starts/pauses, <kbd>R</kbd> resets.
- **Saved preferences** — technique, pace, length and sound are stored locally.
- **Stage-tinted tab icon** — the favicon recolours as you breathe: green on
  inhale, amber on hold, violet on exhale, blue on rest, and soft green when a
  session completes. Idle shows the technique's own hue.
- **Responsive and accessible** — works on phones and desktops, with live
  announcements, a hidden progressbar, reduced-motion support and clear focus
  states.

## Stack

- React 19 + TypeScript
- Vite
- Tailwind CSS 4
- pnpm
- Tauri 2 (native macOS, Windows and Linux app shell)

## Run locally

```bash
pnpm install
pnpm dev
```

Then open <http://localhost:1420>.

## Run as a native app

Tauri wraps the same Vite build in a system webview, so there is one codebase
for web and desktop.

Prerequisites: [Rust](https://www.rust-lang.org/tools/install) plus the
platform build tools listed in the
[Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) (on macOS,
Xcode Command Line Tools).

```bash
pnpm install
pnpm desktop:dev     # native window with hot reload
pnpm desktop:build   # release bundle in src-tauri/target/release/bundle/
```

The desktop build produces `Breathe.app` and a `.dmg` on macOS, an `.msi`/`.exe`
on Windows and `.deb`/`.rpm`/`.AppImage` on Linux. The first Rust build takes a
few minutes; later builds are incremental.

The window remembers its size and position between launches via
`tauri-plugin-window-state`. Web assets, fonts and audio are all bundled — the
app makes no network requests.

## Scripts

| Command             | What it does                                    |
| ------------------- | ----------------------------------------------- |
| `pnpm dev`          | Start the Vite dev server                       |
| `pnpm build`        | Type-check with `tsc -b`, then bundle           |
| `pnpm preview`      | Serve the production build                      |
| `pnpm lint`         | Lint with oxlint                                |
| `pnpm desktop:dev`  | Run the Tauri app against the Vite dev server   |
| `pnpm desktop:build`| Build the native release bundle                 |

## Techniques

| Technique           | Pattern (seconds) | Focus                |
| ------------------- | ----------------- | -------------------- |
| Box Breathing       | 4 · 4 · 4 · 4     | Focus & stress       |
| 4–7–8 Relax         | 4 · 7 · 8         | Sleep & calm         |
| Coherent Breathing  | 5.5 · 5.5         | Heart rate variability|
| Physiological Sigh  | 2.5 · 1 · 6 · 1   | Quick reset          |
| Pursed Lip          | 2 · 4             | Respiratory calm     |
| Nadi Shodhana       | 4 · 4 · 4         | Balance & focus      |
| Belly Breathing     | 4 · 6             | Everyday grounding   |
| Buteyko Breathing   | 3 · 3 · 3         | Light nasal breathing|
| Wim Hof Breathing   | 1.5 · 1.5         | Energy & resilience  |
| Breath of Fire      | 0.75 · 0.75       | Energy & alertness   |

Patterns are defined at 1× pace in `src/lib/techniques.ts`; the chosen pace
multiplier scales every phase.

## Project structure

```
src/
  App.tsx                     app shell, persisted settings, background
  components/
    BreathingStage.tsx        main stage, controls, stats, session wiring
    BreathOrb.tsx             orb visual, driven by the live session clock
    TechniqueGrid.tsx         technique picker cards
    DurationPicker.tsx        session length pills
    PaceSlider.tsx            pace range input
    icons.tsx                 inline SVG icons
  hooks/
    useBreathingSession.ts    rAF session engine (timing, phases, completion)
    useStageFavicon.ts        tints the tab icon by breathing stage
    useStoredState.ts         localStorage-backed state helper
  lib/
    techniques.ts             technique definitions, phase helpers, formatting
    favicon.ts                stage colour map + cached SVG favicon generator
    audio.ts                  lazy AudioContext + soft phase chimes
    format.ts                 clock/countdown formatting, clamp
  index.css                   fonts, theme tokens, orb/background/control styles
src-tauri/
  tauri.conf.json             window, CSP and bundle configuration
  src/lib.rs                  native entry point + window-state plugin
  src/main.rs                 desktop executable entry
  capabilities/default.json   permissions for the main window
  icons/                      generated app icons (from public/favicon.svg)
```

## How it works

The session timer is a `requestAnimationFrame` loop that advances phase and
total elapsed time in small capped steps. React re-renders about ten times a
second for the countdown and stats. The orb reads that same clock every frame and
writes its transform directly, so its size is always exactly in step with the
phase — there is no second animation to fall out of sync. Pausing stops both the
clock and the orb, freezing it in place.

Changing the technique, pace or session length restarts an active session with
the new rhythm: a running session keeps running and keeps its cues, a paused one
stays paused at the start, and an idle one stays idle. This happens through an
effect rather than a remount — that keeps the pace slider focused while it is
being dragged.

Audio is created lazily on the first user gesture to satisfy browser autoplay
rules. The tab icon is a generated SVG data URL: `useStageFavicon` rewrites the
`<link rel="icon">` href when the breathing stage or session status changes, and
`src/lib/favicon.ts` caches the generated icons per hue and dim state.

Preferences live in `localStorage` under these keys:

| Key               | Value                              |
| ----------------- | ---------------------------------- |
| `breathe.technique` | Technique id (e.g. `box`)        |
| `breathe.duration`  | Minutes, `0` for open-ended      |
| `breathe.speed`     | Pace multiplier, `0.6`–`1.5`     |
| `breathe.sound`     | `true` / `false`                 |

Clearing site data resets the app to box breathing, 2 minutes, 1× pace and sound
off.

## Notes

This is a wellness tool, not medical advice. Stop if you feel dizzy, tingly or
short of breath.
