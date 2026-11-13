import {
  phaseAt,
  type BreathPhase,
  type BreathPhases,
} from './techniques'

export type SessionStatus = 'idle' | 'running' | 'paused' | 'complete'

export interface SessionSnapshot {
  status: SessionStatus
  phaseIndex: number
  phaseElapsedMs: number
  totalElapsedMs: number
  cycles: number
  /** Increments whenever a fresh session starts, so the visual can reset. */
  runId: number
}

export interface PhaseCue {
  phase: BreathPhase
  phaseIndex: number
}

export interface AdvanceResult {
  state: SessionSnapshot
  /** Phases entered during this tick, in the order they were entered. */
  cues: PhaseCue[]
  phaseChanged: boolean
  completed: boolean
}

/** Shortest phase the clock will run, even at extreme paces. */
const MIN_PHASE_MS = 80

/** A visible frame gap is capped so a stall cannot skip whole phases. */
export const MAX_VISIBLE_FRAME_MS = 250

/** Gaps above this are treated as a background jump rather than real time. */
export const BACKGROUND_GAP_MS = 1500

export function phaseDurationMs(phase: BreathPhase): number {
  return Math.max(phase.seconds * 1000, MIN_PHASE_MS)
}

export function cycleDurationMs(phases: readonly BreathPhase[]): number {
  return phases.reduce((total, phase) => total + phaseDurationMs(phase), 0)
}

export function createIdleSession(runId = 0): SessionSnapshot {
  return {
    status: 'idle',
    phaseIndex: 0,
    phaseElapsedMs: 0,
    totalElapsedMs: 0,
    cycles: 0,
    runId,
  }
}

/**
 * Advance the clock by `deltaMs`. Pure: the caller owns the snapshot. Cues are
 * returned as data so the hook stays a thin requestAnimationFrame wrapper and
 * the timing rules can be tested without timers.
 */
export function advanceSession(
  state: SessionSnapshot,
  deltaMs: number,
  phases: BreathPhases,
  limitMs: number,
): AdvanceResult {
  if (state.status !== 'running' || deltaMs <= 0) {
    return { state, cues: [], phaseChanged: false, completed: false }
  }

  const next: SessionSnapshot = { ...state }
  const cues: PhaseCue[] = []
  const suppressCues = deltaMs > BACKGROUND_GAP_MS
  const limited = Number.isFinite(limitMs)
  const cycleMs = cycleDurationMs(phases)

  // Timed sessions can never advance past their limit, which also keeps the
  // loop below bounded even after a very long background gap.
  let remaining = limited
    ? Math.min(deltaMs, Math.max(limitMs - next.totalElapsedMs, 0))
    : deltaMs
  let phaseChanged = false
  let completed = false
  let landedIndex = next.phaseIndex

  // An open-ended session left running for hours can span thousands of cycles.
  // Skip complete cycles arithmetically so a catch-up tick stays O(phases)
  // instead of O(gap / phase). Cues are suppressed for gaps this large, so
  // only the phase we land on needs to be reported.
  if (suppressCues && !limited) {
    const offset =
      next.phaseElapsedMs +
      phases
        .slice(0, next.phaseIndex)
        .reduce((total, phase) => total + phaseDurationMs(phase), 0)
    const toCycleEnd = Math.max(cycleMs - offset, 0)

    if (toCycleEnd > 0 && remaining >= toCycleEnd) {
      remaining -= toCycleEnd
      next.totalElapsedMs += toCycleEnd
      next.cycles += 1
      next.phaseIndex = 0
      next.phaseElapsedMs = 0
      phaseChanged = true
      landedIndex = 0

      if (remaining >= cycleMs) {
        const fullCycles = Math.floor(remaining / cycleMs)
        remaining -= fullCycles * cycleMs
        next.totalElapsedMs += fullCycles * cycleMs
        next.cycles += fullCycles
      }
    }
  }

  while (remaining > 0 && !completed) {
    const phase = phaseAt(phases, next.phaseIndex)
    const phaseMs = phaseDurationMs(phase)
    const leftInPhase = phaseMs - next.phaseElapsedMs
    const step = Math.max(Math.min(remaining, leftInPhase), 0)

    next.phaseElapsedMs += step
    next.totalElapsedMs += step
    remaining -= step

    if (limited && next.totalElapsedMs >= limitMs) {
      next.totalElapsedMs = limitMs
      next.status = 'complete'
      completed = true
      break
    }

    if (next.phaseElapsedMs >= phaseMs - 0.001) {
      next.phaseElapsedMs = 0
      const nextIndex = (next.phaseIndex + 1) % phases.length
      next.phaseIndex = nextIndex
      landedIndex = nextIndex
      if (nextIndex === 0) next.cycles += 1
      phaseChanged = true
      if (!suppressCues) {
        cues.push({ phase: phaseAt(phases, nextIndex), phaseIndex: nextIndex })
      }
    }
  }

  if (suppressCues && phaseChanged && !completed) {
    cues.push({ phase: phaseAt(phases, landedIndex), phaseIndex: landedIndex })
  }

  return { state: next, cues, phaseChanged, completed }
}
