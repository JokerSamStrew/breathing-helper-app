import type { CSSProperties } from 'react'
import { clamp } from '../lib/format'
import { PACE_MAX, PACE_MIN } from '../lib/settings'

interface PaceSliderProps {
  value: number
  hue: number
  onChange: (speed: number) => void
}

export function PaceSlider({ value, hue, onChange }: PaceSliderProps) {
  const fill = ((value - PACE_MIN) / (PACE_MAX - PACE_MIN)) * 100

  return (
    <div className="flex min-w-[13rem] flex-1 flex-col gap-2.5 sm:max-w-xs">
      <div className="flex items-baseline justify-between gap-4">
        <label
          htmlFor="pace"
          className="text-[0.68rem] font-medium uppercase tracking-[0.2em] text-white/55"
        >
          Pace
        </label>
        <span className="text-xs font-medium tabular-nums text-white/70">
          {value.toFixed(1)}×
        </span>
      </div>
      <input
        id="pace"
        type="range"
        min={PACE_MIN}
        max={PACE_MAX}
        step={0.05}
        value={value}
        onChange={(event) =>
          onChange(clamp(Number(event.target.value), PACE_MIN, PACE_MAX))
        }
        className="pace-range"
        style={
          {
            '--fill': `${fill}%`,
            '--orb-hue': hue,
          } as CSSProperties
        }
        aria-label="Breathing pace"
      />
      <div className="flex justify-between text-[0.62rem] uppercase tracking-[0.16em] text-white/50">
        <span>Slower</span>
        <span>Faster</span>
      </div>
    </div>
  )
}
