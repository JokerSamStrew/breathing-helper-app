import type { PhaseKind } from '../lib/techniques'

type AudioContextConstructor = typeof AudioContext

let audioContext: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (audioContext) return audioContext

  const Constructor: AudioContextConstructor | undefined =
    window.AudioContext ??
    (window as Window & { webkitAudioContext?: AudioContextConstructor })
      .webkitAudioContext

  if (!Constructor) return null
  audioContext = new Constructor()
  return audioContext
}

function resumeContext(context: AudioContext): void {
  if (context.state === 'running') return
  // Safari can report an "interrupted" state; resuming is safe for every
  // non-running state, and a closed context rejects the promise.
  void context.resume().catch(() => {})
}

/**
 * Call from a user gesture so browsers allow audio later in the session.
 * Also used to wake the context after the window has been minimized: some
 * webviews suspend audio while the page is hidden.
 */
export function primeAudio(): void {
  const context = getAudioContext()
  if (context) resumeContext(context)
}

const CUE_FREQUENCIES: Record<PhaseKind, number> = {
  inhale: 523.25,
  hold: 392,
  exhale: 349.23,
  rest: 261.63,
}

/**
 * A soft, short chime for each phase. Deliberately quiet — it should sit
 * underneath the breath, not compete with it.
 */
export function playPhaseCue(kind: PhaseKind): void {
  const context = getAudioContext()
  if (!context) return
  resumeContext(context)

  const now = context.currentTime
  const frequency = CUE_FREQUENCIES[kind]
  const duration = 0.7

  const filter = context.createBiquadFilter()
  filter.type = 'lowpass'
  filter.frequency.setValueAtTime(1600, now)
  filter.Q.setValueAtTime(0.4, now)

  const gain = context.createGain()
  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.exponentialRampToValueAtTime(0.075, now + 0.03)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)

  const fundamental = context.createOscillator()
  fundamental.type = 'sine'
  fundamental.frequency.setValueAtTime(frequency, now)

  const overtone = context.createOscillator()
  overtone.type = 'sine'
  overtone.frequency.setValueAtTime(frequency * 2, now)

  const overtoneGain = context.createGain()
  overtoneGain.gain.setValueAtTime(0.18, now)

  fundamental.connect(gain)
  overtone.connect(overtoneGain)
  overtoneGain.connect(gain)
  gain.connect(filter)
  filter.connect(context.destination)

  fundamental.start(now)
  overtone.start(now)
  fundamental.stop(now + duration + 0.05)
  overtone.stop(now + duration + 0.05)
}
