# Breathe — a breathing visualizer

A small, calm web app that paces your breathing with an expanding and
softening orb. Ten guided rhythms, adjustable pace, session timer and optional
soft audio cues. No accounts, no backend, no tracking.

Inspired by the core experience of
[deepbreathingexercises.com/breathing-visualizer](https://deepbreathingexercises.com/breathing-visualizer).

## Features

- **Visual breathing guide** — the orb grows on the inhale, holds, and softens
  on the exhale. Phase, countdown and live coaching cue are shown in the centre.
- **10 techniques** — box breathing, 4–7–8, coherent breathing, physiological
  sigh, pursed lip, nadi shodhana, belly breathing, Buteyko, Wim Hof and breath
  of fire.
- **Pace control** — stretch or shorten every phase from 0.6× to 1.5×.
- **Session length** — 1, 2, 3, 5 or 10 minutes, or an open-ended session.
- **Live stats** — elapsed time, completed cycles and breaths per minute.
- **Optional audio cues** — a quiet chime marks each new phase, generated with
  the Web Audio API.
- **Keyboard shortcuts** — space starts/pauses, `R` resets.
- **Saved preferences** — technique, pace, length and sound are stored locally.
- **Responsive and accessible** — works on phones and desktops, with live
  announcements, reduced-motion support and clear focus states.

## Stack

- React 19 + TypeScript
- Vite
- Tailwind CSS 4
- pnpm

## Run locally

```bash
pnpm install
pnpm dev
```

Then open <http://localhost:5173>.

## Build

```bash
pnpm build
pnpm preview
```

## Notes

The timer uses a `requestAnimationFrame` clock while the orb animation uses the
Web Animations API, so pausing freezes the visual exactly where it is. Audio is
created lazily on the first user gesture to satisfy browser autoplay rules.

This is a wellness tool, not medical advice. Stop if you feel dizzy, tingly or
short of breath.
