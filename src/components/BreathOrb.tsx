import { useEffect, useRef, type CSSProperties } from 'react'
import type { SessionStatus } from '../hooks/useBreathingSession'
import { formatCountdown } from '../lib/format'
import type { BreathPhase } from '../lib/techniques'
import { CheckIcon } from './icons'

interface BreathOrbProps {
  phase: BreathPhase
  phaseIndex: number
  phaseDurationMs: number
  phaseRemainingMs: number
  status: SessionStatus
  runId: number
  sessionProgress: number | null
  hue: number
  patternText: string
  cycles: number
}

const MIN_SCALE = 0.62
const RING_RADIUS = 49
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS

function scaleFor(volume: number): number {
  return MIN_SCALE + volume * (1 - MIN_SCALE)
}

export function BreathOrb({
  phase,
  phaseIndex,
  phaseDurationMs,
  phaseRemainingMs,
  status,
  runId,
  sessionProgress,
  hue,
  patternText,
  cycles,
}: BreathOrbProps) {
  const orbRef = useRef<HTMLDivElement>(null)
  const animationRef = useRef<Animation | null>(null)

  // A new phase (or a fresh run) gets a fresh Web Animations animation.
  // Pausing is handled separately so the orb freezes exactly where it is.
  useEffect(() => {
    const element = orbRef.current
    if (!element) return

    const animation = element.animate(
      [
        { transform: `scale(${scaleFor(phase.from)})` },
        { transform: `scale(${scaleFor(phase.to)})` },
      ],
      {
        duration: Math.max(phaseDurationMs, 80),
        easing: 'cubic-bezier(0.37, 0, 0.63, 1)',
        fill: 'both',
      },
    )

    animationRef.current = animation
    if (status === 'running') {
      animation.play()
    } else {
      animation.pause()
    }

    return () => {
      animation.cancel()
      if (animationRef.current === animation) {
        animationRef.current = null
      }
    }
    // phase/status are read at creation time on purpose; status changes are
    // handled by the effect below so pausing never restarts the animation.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phaseIndex, runId, phaseDurationMs])

  useEffect(() => {
    const animation = animationRef.current
    if (!animation) return

    if (status === 'running') {
      animation.play()
    } else if (status === 'paused' || status === 'complete') {
      animation.pause()
    } else {
      animation.currentTime = 0
      animation.pause()
    }
  }, [status, runId])

  const label =
    status === 'idle'
      ? 'Ready'
      : status === 'complete'
        ? 'Complete'
        : status === 'paused'
          ? 'Paused'
          : phase.label

  const countdown = formatCountdown(phaseRemainingMs, phase.seconds)

  return (
    <div
      className="orb-shell relative aspect-square w-[min(82vw,27rem)] select-none"
      style={{ '--orb-hue': hue } as CSSProperties}
      role="img"
      aria-label={
        status === 'running' || status === 'paused'
          ? `Breathing guide: ${label}, ${countdown} seconds remaining`
          : status === 'complete'
            ? `Session complete, ${cycles} breaths taken`
            : 'Breathing guide, ready to begin'
      }
    >
      <div className="decorative absolute inset-0 rounded-full border border-white/[0.055]" />
      <div className="decorative absolute inset-[7%] rounded-full border border-dashed border-white/[0.06]" />
      <div className="decorative absolute inset-[17%] rounded-full border border-white/[0.045]" />

      <svg
        className="absolute inset-0 h-full w-full -rotate-90"
        viewBox="0 0 100 100"
        aria-hidden="true"
      >
        <circle
          cx="50"
          cy="50"
          r={RING_RADIUS}
          fill="none"
          stroke="rgba(255,255,255,0.07)"
          strokeWidth="0.55"
        />
        {sessionProgress !== null ? (
          <circle
            cx="50"
            cy="50"
            r={RING_RADIUS}
            fill="none"
            stroke={`hsl(${hue} 85% 66%)`}
            strokeWidth="0.8"
            strokeLinecap="round"
            strokeDasharray={RING_CIRCUMFERENCE}
            strokeDashoffset={
              RING_CIRCUMFERENCE * (1 - Math.max(sessionProgress, 0.002))
            }
            className="transition-[stroke-dashoffset] duration-200 ease-linear"
          />
        ) : (
          <circle
            cx="50"
            cy="50"
            r={RING_RADIUS}
            fill="none"
            stroke={`hsl(${hue} 85% 66% / 0.5)`}
            strokeWidth="0.8"
            strokeLinecap="round"
            strokeDasharray="10 44"
            className="orb-progress-open"
          />
        )}
      </svg>

      <div className="orb-halo absolute inset-[13%] rounded-full" aria-hidden="true" />

      <div className="absolute inset-[9%]">
        <div
          ref={orbRef}
          className="breath-orb h-full w-full rounded-full"
          data-kind={phase.kind}
          style={{ transform: `scale(${scaleFor(phase.from)})` }}
        />
      </div>

      <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
        <div className="flex w-[52%] flex-col items-center gap-1 text-center">
          <span className="text-[0.62rem] font-medium uppercase tracking-[0.32em] text-white/55">
            {label}
          </span>

          {status === 'idle' ? (
            <span className="mt-1 font-display text-2xl font-normal italic leading-tight text-white/85 sm:text-3xl">
              {patternText}
            </span>
          ) : status === 'complete' ? (
            <span className="mt-2 flex flex-col items-center gap-1">
              <CheckIcon className="h-12 w-12 text-white/90" strokeWidth={1.1} />
              <span className="text-[0.65rem] uppercase tracking-[0.24em] text-white/50">
                {cycles} {cycles === 1 ? 'breath' : 'breaths'}
              </span>
            </span>
          ) : (
            <span className="orb-number text-[3.4rem] font-extralight leading-none tracking-tight text-white/95 sm:text-[4.25rem]">
              {countdown}
            </span>
          )}
        </div>
      </div>
    </div>
  )
}
