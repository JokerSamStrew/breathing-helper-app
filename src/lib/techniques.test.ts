import { describe, expect, it } from 'vitest'
import {
  TECHNIQUES,
  cycleSeconds,
  isTechniqueId,
  patternLabel,
  phaseAt,
  scalePhases,
} from './techniques'

describe('technique data', () => {
  it('has unique ids', () => {
    const ids = TECHNIQUES.map((technique) => technique.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('keeps orb volume continuous across every phase boundary', () => {
    for (const technique of TECHNIQUES) {
      const { phases } = technique
      expect(phases.length).toBeGreaterThan(0)

      for (const [index, phase] of phases.entries()) {
        if (index === 0) {
          expect(phase.from, `${technique.id} starts at rest`).toBe(0)
          continue
        }
        expect(
          phase.from,
          `${technique.id} phase ${index} must start where phase ${index - 1} ended`,
        ).toBe(phases[index - 1]?.to)
      }

      expect(
        phases[phases.length - 1]?.to,
        `${technique.id} ends at rest`,
      ).toBe(0)
    }
  })

  it('uses positive phase lengths', () => {
    for (const technique of TECHNIQUES) {
      for (const phase of technique.phases) {
        expect(phase.seconds, `${technique.id} ${phase.kind}`).toBeGreaterThan(0)
      }
    }
  })

  it('scales every phase by the pace multiplier', () => {
    const technique = TECHNIQUES[0]
    const scaled = scalePhases(technique.phases, 2)

    expect(scaled).toHaveLength(technique.phases.length)
    scaled.forEach((phase, index) => {
      expect(phase.seconds).toBeCloseTo(
        (technique.phases[index]?.seconds ?? 0) / 2,
      )
    })
  })

  it('falls back to the first phase for an out-of-range index', () => {
    const technique = TECHNIQUES[0]
    expect(phaseAt(technique.phases, 99)).toBe(technique.phases[0])
  })

  it('recognizes stored technique ids and rejects anything else', () => {
    expect(isTechniqueId(TECHNIQUES[0].id)).toBe(true)
    expect(isTechniqueId('not-a-technique')).toBe(false)
    expect(isTechniqueId(42)).toBe(false)
  })
})

describe('pattern helpers', () => {
  it('joins phase lengths with a middle dot', () => {
    expect(patternLabel(TECHNIQUES[0].phases)).toBe('4 · 4 · 4 · 4')
  })

  it('sums a full cycle in seconds', () => {
    expect(cycleSeconds(TECHNIQUES[0].phases)).toBe(16)
  })
})
