import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { clamp } from '../lib/format'
import type { BreathPhase } from '../lib/techniques'

export type SessionStatus = 'idle' | 'running' | 'paused' | 'complete'

/** A frame-accurate view of the clock, read directly from the live state. */
export interface LivePhase {
  status: SessionStatus
  phaseIndex: number
  from: number
  to: number
  phaseElapsedMs: number
  phaseDurationMs: number
}

interface SessionSnapshot {
  status: SessionStatus
  phaseIndex: number
  phaseElapsedMs: number
  totalElapsedMs: number
  cycles: number
  /** Increments whenever a fresh session starts, so the visual can reset. */
  runId: number
}

interface UseBreathingSessionOptions {
  /** Phases already adjusted for the chosen pace. */
  phases: BreathPhase[]
  /** 0 means an open-ended session. */
  durationMinutes: number
  onPhaseStart?: (phase: BreathPhase, phaseIndex: number) => void
}

const createIdle = (runId = 0): SessionSnapshot => ({
  status: 'idle',
  phaseIndex: 0,
  phaseElapsedMs: 0,
  totalElapsedMs: 0,
  cycles: 0,
  runId,
})

export function useBreathingSession({
  phases,
  durationMinutes,
  onPhaseStart,
}: UseBreathingSessionOptions) {
  const [snapshot, setSnapshot] = useState<SessionSnapshot>(() =>
    createIdle(),
  )
  const stateRef = useRef(snapshot)
  const onPhaseStartRef = useRef(onPhaseStart)

  useEffect(() => {
    onPhaseStartRef.current = onPhaseStart
  }, [onPhaseStart])

  const publish = useCallback(() => {
    setSnapshot({ ...stateRef.current })
  }, [])

  const begin = useCallback(
    (status: 'running' | 'paused' = 'running', playCue = true) => {
      stateRef.current = {
        status,
        phaseIndex: 0,
        phaseElapsedMs: 0,
        totalElapsedMs: 0,
        cycles: 0,
        runId: stateRef.current.runId + 1,
      }
      publish()
      const firstPhase = phases[0]
      if (firstPhase && status === 'running' && playCue) {
        onPhaseStartRef.current?.(firstPhase, 0)
      }
    },
    [phases, publish],
  )

  const pause = useCallback(() => {
    if (stateRef.current.status !== 'running') return
    stateRef.current = { ...stateRef.current, status: 'paused' }
    publish()
  }, [publish])

  const resume = useCallback(() => {
    if (stateRef.current.status !== 'paused') return
    stateRef.current = { ...stateRef.current, status: 'running' }
    publish()
  }, [publish])

  const reset = useCallback(() => {
    stateRef.current = createIdle(stateRef.current.runId + 1)
    publish()
  }, [publish])

  /**
   * Start a fresh session with the current phases, keeping the previous
   * running/paused state. Used when technique, pace or length changes: an
   * active session should keep going instead of dropping back to idle.
   * `playCue` is false for continuous changes (dragging the pace slider) so
   * the phase chime does not fire on every step.
   */
  const restart = useCallback(
    (playCue = true) => {
      const status = stateRef.current.status
      if (status === 'running' || status === 'paused') {
        begin(status, playCue)
      } else {
        reset()
      }
    },
    [begin, reset],
  )

  const toggle = useCallback(() => {
    const status = stateRef.current.status
    if (status === 'running') {
      pause()
    } else if (status === 'paused') {
      resume()
    } else {
      begin()
    }
  }, [begin, pause, resume])

  // The clock is a requestAnimationFrame loop. It only nudges React ~10×/sec;
  // the orb itself is animated by the Web Animations API for smoothness.
  useEffect(() => {
    if (snapshot.status !== 'running') return

    let frame = 0
    let lastTick = performance.now()
    let lastPublish = 0

    /**
     * Advance the clock to `now`. While the page is hidden (window minimized,
     * folded or occluded) the delta is not capped, so the session keeps real
     * time and phase cues keep firing. The 250 ms cap stays in place for the
     * visible frame loop so returning to the app never skips phases.
     */
    const tick = (now: number, stalled = false) => {
      const state = stateRef.current
      if (state.status !== 'running') return

      const background =
        stalled ||
        (typeof document !== 'undefined' &&
          document.visibilityState === 'hidden')
      const delta = background
        ? Math.max(now - lastTick, 0)
        : clamp(now - lastTick, 0, 250)
      lastTick = now

      const limitMs =
        durationMinutes > 0 ? durationMinutes * 60_000 : Number.POSITIVE_INFINITY
      let remaining = delta
      let phaseChanged = false
      let complete = false
      let lastPhaseIndex = state.phaseIndex
      // A long background gap can span many phases at once. Playing every
      // missed chime would be a burst, so cue only the phase we land on.
      const suppressCues = delta > 1500

      while (remaining > 0 && !complete) {
        const phase = phases[state.phaseIndex]
        const phaseMs = Math.max(phase.seconds * 1000, 80)
        const leftInPhase = phaseMs - state.phaseElapsedMs
        const step = Math.min(remaining, leftInPhase)

        state.phaseElapsedMs += step
        state.totalElapsedMs += step
        remaining -= step

        if (state.totalElapsedMs >= limitMs) {
          state.totalElapsedMs = limitMs
          state.status = 'complete'
          complete = true
          break
        }

        if (state.phaseElapsedMs >= phaseMs - 0.001) {
          state.phaseElapsedMs = 0
          const nextIndex = (state.phaseIndex + 1) % phases.length
          state.phaseIndex = nextIndex
          lastPhaseIndex = nextIndex
          if (nextIndex === 0) state.cycles += 1
          phaseChanged = true
          if (!suppressCues) {
            onPhaseStartRef.current?.(phases[nextIndex], nextIndex)
          }
        }
      }

      if (suppressCues && phaseChanged && !complete) {
        onPhaseStartRef.current?.(phases[lastPhaseIndex], lastPhaseIndex)
      }

      if (phaseChanged || complete || now - lastPublish >= 90) {
        lastPublish = now
        publish()
      }
    }

    const loop = (now: number) => {
      tick(now)
      if (stateRef.current.status === 'running') {
        frame = requestAnimationFrame(loop)
      }
    }

    frame = requestAnimationFrame(loop)

    // Windows and Linux ignore Tauri's backgroundThrottling setting and may
    // pause requestAnimationFrame while the window is hidden. This watchdog
    // steps the same clock from a timer so a running session — and its audio
    // cues — never stop until the user pauses or the session completes.
    const watchdog = window.setInterval(() => {
      const now = performance.now()
      if (now - lastTick > 400) tick(now, true)
    }, 500)

    return () => {
      cancelAnimationFrame(frame)
      window.clearInterval(watchdog)
    }
  }, [snapshot.status, phases, durationMinutes, publish])

  const phase = phases[snapshot.phaseIndex] ?? phases[0]
  const phaseDurationMs = Math.max((phase?.seconds ?? 1) * 1000, 80)
  const phaseElapsedMs = Math.min(snapshot.phaseElapsedMs, phaseDurationMs)
  const phaseRemainingMs = Math.max(phaseDurationMs - phaseElapsedMs, 0)
  const phaseProgress = phaseElapsedMs / phaseDurationMs

  const sessionTotalMs = durationMinutes > 0 ? durationMinutes * 60_000 : 0
  const sessionProgress =
    sessionTotalMs > 0
      ? clamp(snapshot.totalElapsedMs / sessionTotalMs, 0, 1)
      : null

  /**
   * Read the clock without waiting for the next React publish. The orb uses
   * this every animation frame so it never lags behind a phase boundary.
   */
  const samplePhase = useCallback((): LivePhase => {
    const state = stateRef.current
    const livePhase = phases[state.phaseIndex] ?? phases[0]
    const phaseDurationMs = Math.max((livePhase?.seconds ?? 1) * 1000, 80)
    return {
      status: state.status,
      phaseIndex: state.phaseIndex,
      from: livePhase?.from ?? 0,
      to: livePhase?.to ?? 0,
      phaseElapsedMs: Math.min(state.phaseElapsedMs, phaseDurationMs),
      phaseDurationMs,
    }
  }, [phases])

  const session = useMemo(
    () => ({
      ...snapshot,
      phase,
      phaseDurationMs,
      phaseRemainingMs,
      phaseProgress,
      sessionProgress,
      sessionTotalMs,
    }),
    [
      snapshot,
      phase,
      phaseDurationMs,
      phaseRemainingMs,
      phaseProgress,
      sessionProgress,
      sessionTotalMs,
    ],
  )

  return {
    ...session,
    begin,
    pause,
    resume,
    reset,
    restart,
    samplePhase,
    toggle,
  }
}

export type BreathingSession = ReturnType<typeof useBreathingSession>
