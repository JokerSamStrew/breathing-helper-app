import { describe, expect, it } from 'vitest'
import {
  advanceSession,
  createIdleSession,
  cycleDurationMs,
  phaseDurationMs,
  type SessionSnapshot,
} from './session'
import type { BreathPhase, BreathPhases, PhaseKind } from './techniques'

function makePhase(kind: PhaseKind, seconds: number): BreathPhase {
  return { kind, label: kind, seconds, from: 0, to: 0, hint: '' }
}

const box: BreathPhases = [
  makePhase('inhale', 4),
  makePhase('hold', 4),
  makePhase('exhale', 4),
  makePhase('rest', 4),
]

const fire: BreathPhases = [makePhase('inhale', 0.75), makePhase('exhale', 0.75)]

const OPEN = Number.POSITIVE_INFINITY

function running(overrides: Partial<SessionSnapshot> = {}): SessionSnapshot {
  return { ...createIdleSession(1), status: 'running', ...overrides }
}

describe('phaseDurationMs', () => {
  it('keeps a floor so fast techniques cannot produce zero-length phases', () => {
    expect(phaseDurationMs(makePhase('inhale', 0.75))).toBe(750)
    expect(phaseDurationMs(makePhase('inhale', 0))).toBe(80)
  })
})

describe('cycleDurationMs', () => {
  it('sums every phase in a cycle', () => {
    expect(cycleDurationMs(box)).toBe(16_000)
    expect(cycleDurationMs(fire)).toBe(1500)
  })
})

describe('advanceSession', () => {
  it('leaves idle and paused sessions untouched', () => {
    const idle = createIdleSession(3)
    expect(advanceSession(idle, 5000, box, OPEN).state).toBe(idle)

    const paused = running({ status: 'paused' })
    expect(advanceSession(paused, 5000, box, OPEN).state).toBe(paused)
  })

  it('advances within a phase without emitting a cue', () => {
    const result = advanceSession(running(), 1000, box, OPEN)

    expect(result.state.totalElapsedMs).toBe(1000)
    expect(result.state.phaseElapsedMs).toBe(1000)
    expect(result.state.phaseIndex).toBe(0)
    expect(result.phaseChanged).toBe(false)
    expect(result.cues).toEqual([])
  })

  it('crosses a phase boundary and cues the new phase', () => {
    const result = advanceSession(
      running({ phaseElapsedMs: 3900, totalElapsedMs: 3900 }),
      200,
      box,
      OPEN,
    )

    expect(result.state.phaseIndex).toBe(1)
    expect(result.state.phaseElapsedMs).toBeCloseTo(100)
    expect(result.cues.map((cue) => cue.phaseIndex)).toEqual([1])
  })

  it('crosses multiple phases in one tick and cues each in order', () => {
    const result = advanceSession(running(), 1500, fire, OPEN)

    expect(result.state.totalElapsedMs).toBe(1500)
    expect(result.state.phaseIndex).toBe(0)
    expect(result.state.cycles).toBe(1)
    expect(result.cues.map((cue) => cue.phaseIndex)).toEqual([1, 0])
  })

  it('counts a full cycle and lands back on the first phase', () => {
    const result = advanceSession(running(), 16_000, box, OPEN)

    expect(result.state.totalElapsedMs).toBe(16_000)
    expect(result.state.phaseIndex).toBe(0)
    expect(result.state.phaseElapsedMs).toBe(0)
    expect(result.state.cycles).toBe(1)
    expect(result.cues.map((cue) => cue.phaseIndex)).toEqual([0])
  })

  it('completes a timed session at its limit and clamps elapsed time', () => {
    const limit = 2 * 60_000
    const result = advanceSession(running(), 10 * 60_000, box, limit)

    expect(result.completed).toBe(true)
    expect(result.state.status).toBe('complete')
    expect(result.state.totalElapsedMs).toBe(limit)
    expect(result.cues).toEqual([])
  })

  it('keeps an open-ended session running past many cycles', () => {
    const result = advanceSession(running(), 60_000, box, OPEN)

    expect(result.completed).toBe(false)
    expect(result.state.status).toBe('running')
    expect(result.state.totalElapsedMs).toBe(60_000)
  })

  it('skips whole cycles after a very long background gap', () => {
    const threeDays = 3 * 24 * 60 * 60 * 1000
    const result = advanceSession(running(), threeDays, fire, OPEN)

    expect(result.state.totalElapsedMs).toBe(threeDays)
    expect(result.state.cycles).toBe(threeDays / 1500)
    expect(result.state.phaseIndex).toBe(0)
    expect(result.state.phaseElapsedMs).toBe(0)
    // The gap is far too large to play every missed cue.
    expect(result.cues.map((cue) => cue.phaseIndex)).toEqual([0])
  })

  it('plays only the landed cue when a gap spans several phases', () => {
    const result = advanceSession(
      running({ phaseElapsedMs: 3900, totalElapsedMs: 3900 }),
      2000,
      box,
      OPEN,
    )

    expect(result.state.phaseIndex).toBe(1)
    expect(result.cues.map((cue) => cue.phaseIndex)).toEqual([1])
  })

  it('applies the minimum phase duration to tiny phases', () => {
    const tiny: BreathPhases = [makePhase('inhale', 0), makePhase('exhale', 0)]
    const result = advanceSession(running(), 160, tiny, OPEN)

    expect(result.state.cycles).toBe(1)
    expect(result.cues.map((cue) => cue.phaseIndex)).toEqual([1, 0])
  })
})
