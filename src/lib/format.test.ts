import { describe, expect, it } from 'vitest'
import { clamp, formatClock, formatCountdown } from './format'

describe('formatClock', () => {
  it('formats minutes and padded seconds', () => {
    expect(formatClock(0)).toBe('0:00')
    expect(formatClock(65_000)).toBe('1:05')
    expect(formatClock(600_000)).toBe('10:00')
  })

  it('never returns a negative clock', () => {
    expect(formatClock(-1)).toBe('0:00')
  })
})

describe('formatCountdown', () => {
  it('shows tenths for very short phases', () => {
    expect(formatCountdown(750, 1)).toBe('0.8')
  })

  it('rounds whole seconds up so a phase never starts at zero', () => {
    expect(formatCountdown(4_000, 4)).toBe('4')
    expect(formatCountdown(1, 4)).toBe('1')
    expect(formatCountdown(0, 4)).toBe('0')
  })
})

describe('clamp', () => {
  it('keeps values inside the range', () => {
    expect(clamp(0.5, 0.6, 1.5)).toBe(0.6)
    expect(clamp(2, 0.6, 1.5)).toBe(1.5)
    expect(clamp(1, 0.6, 1.5)).toBe(1)
  })
})
