export function formatClock(milliseconds: number): string {
  const totalSeconds = Math.max(0, Math.floor(milliseconds / 1000))
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${seconds.toString().padStart(2, '0')}`
}

export function formatCountdown(
  remainingMs: number,
  phaseSeconds: number,
): string {
  const remaining = Math.max(0, remainingMs / 1000)
  if (phaseSeconds <= 1.5) {
    return remaining.toFixed(1)
  }
  return String(Math.ceil(remaining))
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}
