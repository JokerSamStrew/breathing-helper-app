import type { CSSProperties } from 'react'

const DURATION_OPTIONS = [
  { value: 1, label: '1' },
  { value: 2, label: '2' },
  { value: 3, label: '3' },
  { value: 5, label: '5' },
  { value: 10, label: '10' },
  { value: 0, label: '∞' },
]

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
      <span className="text-[0.68rem] font-medium uppercase tracking-[0.2em] text-white/40">
        Session length
      </span>
      <div
        className="flex items-center gap-1 rounded-full border border-white/[0.07] bg-white/[0.025] p-1"
        role="group"
        aria-label="Session length in minutes"
      >
        {DURATION_OPTIONS.map((option) => {
          const selected = value === option.value
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onChange(option.value)}
              aria-pressed={selected}
              aria-label={
                option.value === 0
                  ? 'Open-ended session'
                  : `${option.value} minute session`
              }
              title={
                option.value === 0
                  ? 'Open-ended session'
                  : `${option.value} minute session`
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
              {option.label}
            </button>
          )
        })}
      </div>
    </div>
  )
}
