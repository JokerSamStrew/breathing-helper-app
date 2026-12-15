import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  type CSSProperties,
} from 'react'
import { useBreathingSession } from '../hooks/useBreathingSession'
import { useWakeLock } from '../hooks/useWakeLock'
import { playPhaseCue, primeAudio } from '../lib/audio'
import { formatClock, formatCountdown } from '../lib/format'
import { setFaviconHue, FAVICON_STAGE_HUES, type FaviconStage } from '../lib/favicon'
import {
  cycleSeconds,
  formatSeconds,
  patternLabel,
  type BreathPhase,
  type BreathPhases,
  type Technique,
} from '../lib/techniques'

import { BreathOrb } from './BreathOrb'
import { DurationPicker } from './DurationPicker'
import { PaceSlider } from './PaceSlider'
import {
  PauseIcon,
  PlayIcon,
  ResetIcon,
  VolumeOffIcon,
  VolumeOnIcon,
} from './icons'

interface BreathingStageProps {
  technique: Technique
  phases: BreathPhases
  speed: number
  durationMinutes: number
  soundOn: boolean
  onSpeedChange: (speed: number) => void
  onDurationChange: (minutes: number) => void
  onToggleSound: () => void
}

export function BreathingStage({
  technique,
  phases,
  speed,
  durationMinutes,
  soundOn,
  onSpeedChange,
  onDurationChange,
  onToggleSound,
}: BreathingStageProps) {
  const handlePhaseStart = useCallback(
    (phase: BreathPhase) => {
      if (soundOn) playPhaseCue(phase.kind)
    },
    [soundOn],
  )

  const session = useBreathingSession({
    phases,
    durationMinutes,
    onPhaseStart: handlePhaseStart,
  })

  const { reset, restart, toggle } = session

  // Changing the rhythm, pace or length restarts an active session with the
  // new settings (and keeps it paused if it was paused). Using an effect
  // instead of remounting keeps the pace slider focused while dragged.
  const previousSettings = useRef({
    techniqueId: technique.id,
    durationMinutes,
  })

  useLayoutEffect(() => {
    const previous = previousSettings.current
    const changedRhythm =
      previous.techniqueId !== technique.id ||
      previous.durationMinutes !== durationMinutes
    previousSettings.current = { techniqueId: technique.id, durationMinutes }

    // Dragging the pace slider fires many updates; stay quiet on those so the
    // phase chime does not repeat on every step.
    restart(changedRhythm)
  }, [technique.id, durationMinutes, speed, restart])

  const handleToggle = useCallback(() => {
    primeAudio()
    toggle()
  }, [toggle])

  const handleToggleSound = useCallback(() => {
    if (!soundOn) {
      primeAudio()
      playPhaseCue('inhale')
    }
    onToggleSound()
  }, [soundOn, onToggleSound])

  // Keep cues audible while the window is minimized. Tauri disables WebKit's
  // background throttling, but the system can still suspend an audio context
  // when the window is hidden, so wake it whenever visibility changes.
  useEffect(() => {
    if (!soundOn) return
    const wakeAudio = () => primeAudio()
    document.addEventListener('visibilitychange', wakeAudio)
    window.addEventListener('focus', wakeAudio)
    return () => {
      document.removeEventListener('visibilitychange', wakeAudio)
      window.removeEventListener('focus', wakeAudio)
    }
  }, [soundOn])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        target?.closest('input, textarea, select, [contenteditable="true"]')
      ) {
        return
      }

      if (event.code === 'Space' && !target?.closest('button, a')) {
        event.preventDefault()
        handleToggle()
      }

      if (event.key.toLowerCase() === 'r' && !target?.closest('button, a')) {
        reset()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [handleToggle, reset])

  const {
    phase,
    phaseIndex,
    phaseRemainingMs,
    phaseProgress,
    phaseElapsedMs,
    status,
    cycles,
    totalElapsedMs,
    sessionProgress,
    sessionTotalMs,
    runId,
  } = session

  const bpm = 60 / cycleSeconds(phases)
  const activePhase = status === 'running' || status === 'paused'

  const faviconStage: FaviconStage =
    status === 'complete' ? 'complete' : status === 'idle' ? 'idle' : phase.kind
  const faviconHue =
    faviconStage === 'idle' ? technique.hue : FAVICON_STAGE_HUES[faviconStage]

  useEffect(() => {
    setFaviconHue(faviconHue, status === 'paused')
  }, [faviconHue, status])

  useWakeLock(status === 'running')

  const hint =
    status === 'idle'
      ? 'Press begin, then follow the orb as it grows and softens.'
      : status === 'complete'
        ? 'Session complete. Notice how you feel before you move on.'
        : status === 'paused'
          ? 'Paused. Continue whenever you are ready.'
          : phase.hint

  const announcement = useMemo(() => {
    if (status === 'running') {
      return `${phase.label} for ${Math.round(phase.seconds)} seconds. ${phase.hint}.`
    }
    if (status === 'paused') return 'Session paused.'
    if (status === 'complete') {
      return `Session complete. ${cycles} ${cycles === 1 ? 'breath' : 'breaths'} taken.`
    }
    return `Ready. ${technique.name}, ${patternLabel(phases)}.`
  }, [status, phase, cycles, technique.name, phases])

  const primaryLabel =
    status === 'running'
      ? 'Pause'
      : status === 'paused'
        ? 'Resume'
        : status === 'complete'
          ? 'Begin again'
          : 'Begin session'

  const accent = `hsl(${technique.hue} 82% 68%)`
  const accentDim = `hsl(${technique.hue} 82% 68% / 0.12)`
  const accentBorder = `hsl(${technique.hue} 82% 68% / 0.36)`

  return (
    <section
      className="relative z-10 mx-auto w-full max-w-6xl px-5 pt-4 sm:px-8 sm:pt-6"
      style={{ '--orb-hue': technique.hue } as CSSProperties}
      aria-labelledby="technique-title"
    >
      <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
        <div className="flex items-center gap-2.5 text-[0.62rem] font-medium uppercase tracking-[0.3em] text-white/55">
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ background: accent, boxShadow: `0 0 12px ${accentBorder}` }}
          />
          Breathing visualizer
        </div>

        <h1
          id="technique-title"
          className="mt-4 font-display text-[2.9rem] leading-[1.05] font-normal italic text-white/95 sm:text-6xl"
        >
          {technique.name}
        </h1>
        <p className="mt-3 max-w-lg text-[0.83rem] leading-relaxed text-white/50 sm:text-sm">
          {technique.description}
        </p>

        <div
          className="mt-6 flex flex-wrap items-center justify-center gap-1.5"
          aria-label="Breathing pattern"
        >
          {phases.map((phaseItem, index) => {
            const active = activePhase && index === phaseIndex
            return (
              <span
                key={`${phaseItem.kind}-${index}`}
                className={`flex items-baseline gap-1.5 rounded-full border px-2.5 py-1 text-[0.62rem] uppercase tracking-[0.14em] transition-colors duration-300 ${
                  active
                    ? 'text-white/90'
                    : 'border-white/[0.06] text-white/55'
                }`}
                style={
                  active
                    ? { borderColor: accentBorder, background: accentDim }
                    : undefined
                }
              >
                {phaseItem.label}
                <span className="text-[0.6rem] font-semibold tabular-nums tracking-normal text-white/50">
                  {formatSeconds(phaseItem.seconds)}s
                </span>
              </span>
            )
          })}
        </div>
      </div>

      <div className="mt-9 flex flex-col items-center">
        <BreathOrb
          phase={phase}
          phaseRemainingMs={phaseRemainingMs}
          status={status}
          runId={runId}
          sessionProgress={sessionProgress}
          hue={technique.hue}
          patternText={patternLabel(phases)}
          cycles={cycles}
          samplePhase={session.samplePhase}
        />

        <div className="mt-6 flex min-h-10 max-w-md items-center justify-center px-4 text-center">
          <p className="text-[0.82rem] leading-relaxed text-white/50">{hint}</p>
        </div>

        <dl className="mt-4 flex items-start justify-center gap-8 sm:gap-12">
          <div className="flex min-w-16 flex-col items-center gap-1">
            <dd className="text-xl font-light tabular-nums text-white/90">
              {formatClock(totalElapsedMs)}
            </dd>
            <dt className="text-[0.58rem] uppercase tracking-[0.2em] text-white/55">
              {sessionTotalMs > 0
                ? `of ${formatClock(sessionTotalMs)}`
                : 'open session'}
            </dt>
          </div>
          <div className="mt-1 h-8 w-px bg-white/[0.07]" aria-hidden="true" />
          <div className="flex min-w-16 flex-col items-center gap-1">
            <dd className="text-xl font-light tabular-nums text-white/90">
              {cycles}
            </dd>
            <dt className="text-[0.58rem] uppercase tracking-[0.2em] text-white/55">
              cycles
            </dt>
          </div>
          <div className="mt-1 h-8 w-px bg-white/[0.07]" aria-hidden="true" />
          <div className="flex min-w-16 flex-col items-center gap-1">
            <dd className="text-xl font-light tabular-nums text-white/90">
              {bpm.toFixed(1)}
            </dd>
            <dt className="text-[0.58rem] uppercase tracking-[0.2em] text-white/55">
              breaths / min
            </dt>
          </div>
        </dl>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleToggle}
            className="primary-button flex min-w-[10.5rem] items-center justify-center gap-2.5 rounded-full px-7 py-3.5 text-sm font-semibold tracking-tight focus-visible:outline-2 focus-visible:outline-offset-4"
            aria-label={`${primaryLabel}. Spacebar to toggle.`}
          >
            {status === 'running' ? (
              <PauseIcon className="h-4 w-4" />
            ) : (
              <PlayIcon className="h-4 w-4 translate-x-px" />
            )}
            {primaryLabel}
          </button>

          <button
            type="button"
            onClick={reset}
            disabled={status === 'idle'}
            className="secondary-button flex items-center gap-2 rounded-full px-4 py-3 text-xs font-medium text-white/55 transition-colors hover:text-white/85 disabled:pointer-events-none disabled:opacity-35 focus-visible:outline-2 focus-visible:outline-offset-4"
            aria-label="Reset session"
          >
            <ResetIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Reset</span>
          </button>

          <button
            type="button"
            onClick={handleToggleSound}
            aria-pressed={soundOn}
            className="secondary-button flex items-center gap-2 rounded-full px-4 py-3 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-4"
            style={
              soundOn
                ? { color: accent, borderColor: accentBorder }
                : { color: 'rgb(255 255 255 / 0.55)' }
            }
            aria-label={soundOn ? 'Turn sound cues off' : 'Turn sound cues on'}
          >
            {soundOn ? (
              <VolumeOnIcon className="h-4 w-4" />
            ) : (
              <VolumeOffIcon className="h-4 w-4" />
            )}
            <span className="hidden sm:inline">
              {soundOn ? 'Sound on' : 'Sound off'}
            </span>
          </button>
        </div>

        <p className="mt-5 hidden text-[0.58rem] uppercase tracking-[0.2em] text-white/50 sm:block">
          Press space to start or pause · R to reset
        </p>

        <div className="mt-9 w-full max-w-3xl rounded-3xl border border-white/[0.065] bg-white/[0.022] px-5 py-5 backdrop-blur-sm sm:px-7">
          <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-end sm:justify-between sm:gap-10">
            <DurationPicker
              value={durationMinutes}
              onChange={onDurationChange}
              hue={technique.hue}
            />
            <div
              className="hidden h-11 w-px shrink-0 self-center bg-white/[0.06] sm:block"
              aria-hidden="true"
            />
            <PaceSlider
              value={speed}
              hue={technique.hue}
              onChange={onSpeedChange}
            />
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.055] pt-4">
            <p className="text-[0.62rem] leading-relaxed text-white/50">
              Changing technique, pace or session length restarts the timer.
            </p>
            <p className="text-[0.62rem] leading-relaxed text-white/50">
              Your settings stay on this device.
            </p>
          </div>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {announcement}
      </p>

      {/* Phase progress is also exposed to assistive tech via this hidden meter. */}
      <div
        className="sr-only"
        role="progressbar"
        aria-label="Phase progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(phaseProgress * 100)}
        aria-valuetext={`${formatCountdown(phaseRemainingMs, phase.seconds)} seconds remaining`}
      >
        {formatSeconds(phaseElapsedMs / 1000)} seconds elapsed
      </div>
    </section>
  )
}
