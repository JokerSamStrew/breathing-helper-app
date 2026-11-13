export type PhaseKind = 'inhale' | 'hold' | 'exhale' | 'rest'

export interface BreathPhase {
  kind: PhaseKind
  label: string
  /** Length of this phase at 1× speed, in seconds. */
  seconds: number
  /** Orb volume as the phase begins, from 0 (empty) to 1 (full). */
  from: number
  /** Orb volume as the phase ends. */
  to: number
  hint: string
}

/** Every technique has at least one phase; the tuple keeps that guarantee. */
export type BreathPhases = readonly [BreathPhase, ...BreathPhase[]]

export interface Technique {
  id: string
  name: string
  category: string
  description: string
  /** Accent hue used for the orb, cards and page glow. */
  hue: number
  phases: BreathPhases
}

const LABELS: Record<PhaseKind, string> = {
  inhale: 'Inhale',
  hold: 'Hold',
  exhale: 'Exhale',
  rest: 'Rest',
}

const HINTS: Record<PhaseKind, string> = {
  inhale: 'Breathe in slowly through your nose',
  hold: 'Stay soft — no need to strain',
  exhale: 'Let the breath leave slowly',
  rest: 'Rest at the bottom of the breath',
}

function phase(
  kind: PhaseKind,
  seconds: number,
  from: number,
  to: number,
  hint = HINTS[kind],
): BreathPhase {
  return { kind, seconds, from, to, hint, label: LABELS[kind] }
}

const inhale = (seconds: number, from = 0, to = 1, hint?: string) =>
  phase('inhale', seconds, from, to, hint)
const hold = (seconds: number, volume = 1, hint?: string) =>
  phase('hold', seconds, volume, volume, hint)
const exhale = (seconds: number, from = 1, to = 0, hint?: string) =>
  phase('exhale', seconds, from, to, hint)
const rest = (seconds: number, hint?: string) =>
  phase('rest', seconds, 0, 0, hint)

export const TECHNIQUES: readonly [Technique, ...Technique[]] = [
  {
    id: 'box',
    name: 'Box Breathing',
    category: 'Focus & stress',
    description:
      'Four equal parts — in, hold, out, hold. A steady, square rhythm for a busy mind.',
    hue: 172,
    phases: [inhale(4), hold(4), exhale(4), rest(4)],
  },
  {
    id: '4-7-8',
    name: '4–7–8 Relax',
    category: 'Sleep & calm',
    description:
      'A longer exhale tells your body it is safe to slow down. A favourite before bed.',
    hue: 264,
    phases: [inhale(4), hold(7), exhale(8)],
  },
  {
    id: 'coherent',
    name: 'Coherent Breathing',
    category: 'Heart rate variability',
    description:
      'Slow, even breaths at roughly five and a half seconds each. Smooth, simple and steady.',
    hue: 204,
    phases: [inhale(5.5), exhale(5.5)],
  },
  {
    id: 'physiological-sigh',
    name: 'Physiological Sigh',
    category: 'Quick reset',
    description:
      'A double inhale followed by one long exhale — a fast way down from a spike of stress.',
    hue: 32,
    phases: [
      inhale(2.5, 0, 0.62, 'Fill your belly, then your chest'),
      inhale(1, 0.62, 1, 'Take one more small sip of air'),
      exhale(6, 1, 0, 'A long, unhurried sigh out'),
      rest(1),
    ],
  },
  {
    id: 'pursed-lip',
    name: 'Pursed Lip',
    category: 'Respiratory calm',
    description:
      'A short inhale and a long, gentle exhale through pursed lips. Easy on the breath.',
    hue: 146,
    phases: [
      inhale(2),
      exhale(4, 1, 0, 'Blow out gently, as if through a straw'),
    ],
  },
  {
    id: 'nadi-shodhana',
    name: 'Nadi Shodhana',
    category: 'Balance & focus',
    description:
      'A traditional alternate-nostril rhythm with a soft pause at the top of each breath.',
    hue: 326,
    phases: [inhale(4), hold(4), exhale(4)],
  },
  {
    id: 'belly',
    name: 'Belly Breathing',
    category: 'Everyday grounding',
    description:
      'Slow diaphragmatic breaths that let the belly soften and expand. The simplest place to begin.',
    hue: 188,
    phases: [inhale(4), exhale(6)],
  },
  {
    id: 'buteyko',
    name: 'Buteyko Breathing',
    category: 'Light nasal breathing',
    description:
      'Gentle, reduced-volume breaths with an easy pause after the exhale. Keep everything light.',
    hue: 48,
    phases: [inhale(3), exhale(3), rest(3)],
  },
  {
    id: 'wim-hof',
    name: 'Wim Hof Breathing',
    category: 'Energy & resilience',
    description:
      'Bright, full breaths with a relaxed rhythm. Traditionally practised in rounds of thirty.',
    hue: 12,
    phases: [inhale(1.5), exhale(1.5)],
  },
  {
    id: 'breath-of-fire',
    name: 'Breath of Fire',
    category: 'Energy & alertness',
    description:
      'Quick, rhythmic breaths through the nose. Keep them light, even and comfortable.',
    hue: 300,
    phases: [inhale(0.75), exhale(0.75)],
  },
]

export const DEFAULT_TECHNIQUE_ID = 'box'

export function isTechniqueId(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    TECHNIQUES.some((technique) => technique.id === value)
  )
}

export function getTechnique(id: string): Technique {
  return (
    TECHNIQUES.find((technique) => technique.id === id) ?? TECHNIQUES[0]
  )
}

/** Apply a pace multiplier: a higher speed makes every phase shorter. */
export function scalePhases(
  phases: BreathPhases,
  speed: number,
): BreathPhases {
  const [first, ...rest] = phases
  const scale = (breathPhase: BreathPhase): BreathPhase => ({
    ...breathPhase,
    seconds: breathPhase.seconds / speed,
  })
  return [scale(first), ...rest.map(scale)]
}

/** Read a phase by index, falling back to the first phase if it is missing. */
export function phaseAt(phases: BreathPhases, index: number): BreathPhase {
  return phases[index] ?? phases[0]
}

export function formatSeconds(seconds: number): string {
  return Number.isInteger(seconds) ? String(seconds) : seconds.toFixed(1)
}

export function patternLabel(phases: readonly BreathPhase[]): string {
  return phases.map((breathPhase) => formatSeconds(breathPhase.seconds)).join(' · ')
}

export function cycleSeconds(phases: readonly BreathPhase[]): number {
  return phases.reduce((total, breathPhase) => total + breathPhase.seconds, 0)
}
