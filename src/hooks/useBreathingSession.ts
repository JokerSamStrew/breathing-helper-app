import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { clamp } from '../lib/format'
import {
  MAX_VISIBLE_FRAME_MS,
  advanceSession,
  createIdleSession,
  phaseDurationMs,
  type SessionSnapshot,
  type SessionStatus,
} from '../lib/session'
import {
  phaseAt,
  type BreathPhase,
  type BreathPhases,
} from '../lib/techniques'

export type { SessionStatus } from '../lib/session'

/** A frame-accurate view of the clock, read directly from the live state. */
export interface LivePhase {
  status: SessionStatus
  phaseIndex: number
  from: number
  to: number
  phaseElapsedMs: number
  phaseDurationMs: number
}

interface UseBreathingSessionOptions {
  /** Phases already adjusted for the chosen pace. */
  phases: BreathPhases
  /** 0 means an open-ended session. */
  durationMinutes: number
  onPhaseStart?: (phase: BreathPhase, phaseIndex: number) => void
}

export function useBreathingSession({
  phases,
  durationMinutes,
  onPhaseStart,
}: UseBreathingSessionOptions) {
  const [snapshot, setSnapshot] = useState<SessionSnapshot>(() =>
    createIdleSession(),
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
        ...createIdleSession(stateRef.current.runId + 1),
        status,
      }
      publish()
      if (status === 'running' && playCue) {
        onPhaseStartRef.current?.(phases[0], 0)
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
    stateRef.current = createIdleSession(stateRef.current.runId + 1)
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
  // the orb samples the same clock every frame and writes its own transform.
  useEffect(() => {
    if (snapshot.status !== 'running') return

    let frame = 0
    let lastTick = performance.now()
    let lastPublish = 0

    /**
     * Advance the clock to `now`. While the page is hidden (window minimized,
     * folded or occluded) the delta is not capped, so the session keeps real
     * time and phase cues keep firing. The visible frame loop stays capped so
     * returning to the app never skips phases.
     */
    const tick = (now: number, stalled = false) => {
      if (stateRef.current.status !== 'running') return

      const background =
        stalled ||
        (typeof document !== 'undefined' &&
          document.visibilityState === 'hidden')
      const delta = background
        ? Math.max(now - lastTick, 0)
        : clamp(now - lastTick, 0, MAX_VISIBLE_FRAME_MS)
      lastTick = now

      const limitMs =
        durationMinutes > 0 ? durationMinutes * 60_000 : Number.POSITIVE_INFINITY
      const result = advanceSession(
        stateRef.current,
        delta,
        phases,
        limitMs,
      )

      stateRef.current = result.state
      for (const cue of result.cues) {
        onPhaseStartRef.current?.(cue.phase, cue.phaseIndex)
      }

      if (result.phaseChanged || result.completed || now - lastPublish >= 90) {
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

  const phase = phaseAt(phases, snapshot.phaseIndex)
  const durationMs = phaseDurationMs(phase)
  const phaseElapsedMs = Math.min(snapshot.phaseElapsedMs, durationMs)
  const phaseRemainingMs = Math.max(durationMs - phaseElapsedMs, 0)
  const phaseProgress = phaseElapsedMs / durationMs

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
    const livePhase = phaseAt(phases, state.phaseIndex)
    const liveDurationMs = phaseDurationMs(livePhase)
    return {
      status: state.status,
      phaseIndex: state.phaseIndex,
      from: livePhase.from,
      to: livePhase.to,
      phaseElapsedMs: Math.min(state.phaseElapsedMs, liveDurationMs),
      phaseDurationMs: liveDurationMs,
    }
  }, [phases])

  const session = useMemo(
    () => ({
      ...snapshot,
      phase,
      phaseDurationMs: durationMs,
      phaseRemainingMs,
      phaseProgress,
      sessionProgress,
      sessionTotalMs,
    }),
    [
      snapshot,
      phase,
      durationMs,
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
