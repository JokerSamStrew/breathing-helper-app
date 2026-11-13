/** Persisted preference keys. Kept in one place so the README and app agree. */
export const STORAGE_KEYS = {
  technique: 'breathe.technique',
  duration: 'breathe.duration',
  speed: 'breathe.speed',
  sound: 'breathe.sound',
} as const

/** Session lengths offered by the picker; 0 means open-ended. */
export const DURATION_VALUES = [1, 2, 3, 5, 10, 0] as const

export const DEFAULT_DURATION_MINUTES = 2
export const PACE_MIN = 0.6
export const PACE_MAX = 1.5
export const DEFAULT_PACE = 1

export function isString(value: unknown): value is string {
  return typeof value === 'string'
}

export function isBoolean(value: unknown): value is boolean {
  return typeof value === 'boolean'
}

export function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

export function isPace(value: unknown): value is number {
  return isFiniteNumber(value) && value >= PACE_MIN && value <= PACE_MAX
}

export function isDurationValue(value: unknown): value is number {
  return (
    typeof value === 'number' &&
    DURATION_VALUES.some((option) => option === value)
  )
}
