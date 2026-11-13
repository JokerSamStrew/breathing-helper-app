import type { PhaseKind } from './techniques'

export type FaviconStage = PhaseKind | 'idle' | 'complete'

/**
 * A distinct tab-icon hue for each part of the breath. The favicon is tiny, so
 * these are intentionally far apart: green (inhale), amber (hold), violet
 * (exhale), blue (rest), and a soft green when a session finishes.
 */
export const FAVICON_STAGE_HUES: Record<FaviconStage, number> = {
  inhale: 162,
  hold: 43,
  exhale: 262,
  rest: 210,
  idle: 172,
  complete: 145,
}

export function stageFaviconHue(
  stage: FaviconStage,
  idleHue: number,
): number {
  return stage === 'idle' ? idleHue : FAVICON_STAGE_HUES[stage]
}

const cache = new Map<string, string>()

function buildFavicon(hue: number, dim: boolean): string {
  const key = `${Math.round(hue)}:${dim ? 'dim' : 'bright'}`
  const cached = cache.get(key)
  if (cached) return cached

  const h = Math.round(hue)
  const glowOpacity = dim ? 0.1 : 0.18
  const strokeOpacity = dim ? 0.24 : 0.42
  const shineOpacity = dim ? 0.14 : 0.28

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <defs>
    <radialGradient id="orb" cx="34%" cy="28%" r="78%">
      <stop offset="0" stop-color="hsl(${h} 100% ${dim ? 72 : 90}%)" />
      <stop offset="0.42" stop-color="hsl(${h} ${dim ? 42 : 82}% ${dim ? 44 : 60}%)" />
      <stop offset="0.82" stop-color="hsl(${h} 70% ${dim ? 24 : 32}%)" />
      <stop offset="1" stop-color="hsl(${h} 68% ${dim ? 15 : 20}%)" />
    </radialGradient>
  </defs>
  <rect width="64" height="64" rx="16" fill="#05080f" />
  <circle cx="32" cy="32" r="21" fill="hsl(${h} 85% 55%)" opacity="${glowOpacity}" />
  <circle cx="32" cy="32" r="18.5" fill="url(#orb)" stroke="hsl(${h} 100% 92%)" stroke-opacity="${strokeOpacity}" />
  <ellipse cx="26" cy="24" rx="6" ry="4" fill="#ffffff" opacity="${shineOpacity}" transform="rotate(-28 26 24)" />
</svg>`

  const href = `data:image/svg+xml,${encodeURIComponent(svg)}`
  cache.set(key, href)
  return href
}

/**
 * Recolour the browser-tab icon. Safe to call on every phase change; the
 * generated data URI is cached and the DOM is only touched when it differs.
 */
export function setFaviconHue(hue: number, dim = false): void {
  if (typeof document === 'undefined') return

  const link =
    document.querySelector<HTMLLinkElement>('link[rel="icon"]') ??
    document.querySelector<HTMLLinkElement>('link[rel="shortcut icon"]')

  if (!link) return

  const href = buildFavicon(hue, dim)
  if (link.getAttribute('href') === href) return

  link.setAttribute('type', 'image/svg+xml')
  link.setAttribute('href', href)
}
