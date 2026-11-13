import { describe, expect, it } from 'vitest'
import {
  DEFAULT_DURATION_MINUTES,
  DEFAULT_PACE,
  DURATION_VALUES,
  PACE_MAX,
  PACE_MIN,
  isBoolean,
  isDurationValue,
  isFiniteNumber,
  isPace,
  isString,
} from './settings'

describe('stored duration', () => {
  it('accepts every duration offered by the picker, including open-ended', () => {
    for (const value of DURATION_VALUES) {
      expect(isDurationValue(value)).toBe(true)
    }
    expect(isDurationValue(DEFAULT_DURATION_MINUTES)).toBe(true)
  })

  it('rejects values the picker cannot produce', () => {
    expect(isDurationValue(4)).toBe(false)
    expect(isDurationValue(-1)).toBe(false)
    expect(isDurationValue(Number.NaN)).toBe(false)
    expect(isDurationValue('2')).toBe(false)
  })
})

describe('stored pace', () => {
  it('accepts the slider range and its default', () => {
    expect(isPace(PACE_MIN)).toBe(true)
    expect(isPace(PACE_MAX)).toBe(true)
    expect(isPace(DEFAULT_PACE)).toBe(true)
    expect(isPace(1.25)).toBe(true)
  })

  it('rejects out-of-range, non-finite and non-number values', () => {
    expect(isPace(PACE_MIN - 0.01)).toBe(false)
    expect(isPace(PACE_MAX + 0.01)).toBe(false)
    expect(isPace(Number.NaN)).toBe(false)
    expect(isPace(Number.POSITIVE_INFINITY)).toBe(false)
    expect(isPace('1')).toBe(false)
  })
})

describe('primitive guards', () => {
  it('checks booleans and strings', () => {
    expect(isBoolean(true)).toBe(true)
    expect(isBoolean(false)).toBe(true)
    expect(isBoolean(0)).toBe(false)
    expect(isString('box')).toBe(true)
    expect(isString(null)).toBe(false)
  })

  it('rejects non-finite numbers', () => {
    expect(isFiniteNumber(0)).toBe(true)
    expect(isFiniteNumber(Number.POSITIVE_INFINITY)).toBe(false)
    expect(isFiniteNumber(Number.NaN)).toBe(false)
    expect(isFiniteNumber('1')).toBe(false)
  })
})
