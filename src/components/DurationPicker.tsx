import type { CSSProperties } from 'react'
import { DURATION_VALUES } from '../lib/settings'

interface DurationPickerProps {
  value: number
  onChange: (minutes: number) => void
  hue: number
}

export function DurationPicker({
  value,
  onChange,
  hue,
}: DurationPickerProps) {
  return (
    <div className="flex flex-col gap-2.5">
      <span className="text-[0.68rem] font-medium uppercase tracking-[0.2em] text-white/55">
        Session length
      </span>
      <div
        className="flex items-center gap-1 rounded-full border border-white/[0.07] bg-white/[0.025] p-1"
        role="group"
        aria-label="Session length in minutes"
      >
        {DURATION_VALUES.map((option) => {
          const selected = value === option
          const label = option === 0 ? '∞' : String(option)
          return (
            <button
              key={option}
              type="button"
              onClick={() => onChange(option)}
              aria-pressed={selected}
              aria-label={
                option === 0
                  ? 'Open-ended session'
                  : `${option} minute session`
              }
              title={
                option === 0
                  ? 'Open-ended session'
                  : `${option} minute session`
              }
              className={`min-w-8 rounded-full px-2.5 py-1.5 text-xs font-medium tabular-nums transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 ${
                selected
                  ? 'text-[#061016]'
                  : 'text-white/50 hover:bg-white/[0.06] hover:text-white/80'
              }`}
              style={
                selected
                  ? ({
                      background: `hsl(${hue} 82% 66%)`,
                      outlineColor: `hsl(${hue} 82% 66%)`,
                    } as CSSProperties)
                  : undefined
              }
            >
              {label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
