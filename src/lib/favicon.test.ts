import { describe, expect, it } from 'vitest'
import { FAVICON_STAGE_HUES, stageFaviconHue } from './favicon'

describe('stageFaviconHue', () => {
  it('uses the technique hue while idle', () => {
    expect(stageFaviconHue('idle', 326)).toBe(326)
  })

  it('maps every breathing stage to its fixed hue', () => {
    expect(stageFaviconHue('inhale', 999)).toBe(FAVICON_STAGE_HUES.inhale)
    expect(stageFaviconHue('hold', 999)).toBe(FAVICON_STAGE_HUES.hold)
    expect(stageFaviconHue('exhale', 999)).toBe(FAVICON_STAGE_HUES.exhale)
    expect(stageFaviconHue('rest', 999)).toBe(FAVICON_STAGE_HUES.rest)
    expect(stageFaviconHue('complete', 999)).toBe(
      FAVICON_STAGE_HUES.complete,
    )
  })

  it('keeps stage hues far enough apart to tell them apart in a tab', () => {
    const hues = [
      FAVICON_STAGE_HUES.inhale,
      FAVICON_STAGE_HUES.hold,
      FAVICON_STAGE_HUES.exhale,
      FAVICON_STAGE_HUES.rest,
    ]

    for (const first of hues) {
      for (const second of hues) {
        if (first === second) continue
        const distance = Math.abs(first - second)
        expect(Math.min(distance, 360 - distance)).toBeGreaterThan(30)
      }
    }
  })
})
