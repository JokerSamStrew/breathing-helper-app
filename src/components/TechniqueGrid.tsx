import type { CSSProperties } from 'react'
import { patternLabel, TECHNIQUES, type Technique } from '../lib/techniques'

interface TechniqueGridProps {
  selectedId: string
  onSelect: (technique: Technique) => void
}

export function TechniqueGrid({ selectedId, onSelect }: TechniqueGridProps) {
  return (
    <section
      id="techniques"
      aria-labelledby="techniques-heading"
      className="mx-auto mt-24 w-full max-w-6xl px-5 pb-8 sm:px-8"
    >
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-[0.65rem] font-medium uppercase tracking-[0.28em] text-white/35">
            Ten rhythms
          </p>
          <h2
            id="techniques-heading"
            className="font-display text-3xl font-normal italic text-white/90 sm:text-4xl"
          >
            Choose your breath
          </h2>
        </div>
        <p className="max-w-xs text-sm leading-relaxed text-white/45">
          Each rhythm has a different shape. Switch at any time — the session
          begins again.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {TECHNIQUES.map((technique, index) => {
          const selected = technique.id === selectedId
          const hue = technique.hue

          return (
            <button
              key={technique.id}
              type="button"
              onClick={() => onSelect(technique)}
              aria-pressed={selected}
              className={`group relative flex min-h-[8.25rem] flex-col justify-between overflow-hidden rounded-2xl border p-4 text-left transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 ${
                selected
                  ? 'border-transparent'
                  : 'border-white/[0.065] bg-white/[0.022] hover:-translate-y-0.5 hover:border-white/15 hover:bg-white/[0.045]'
              }`}
              style={
                {
                  '--orb-hue': hue,
                  ...(selected
                    ? {
                        borderColor: `hsl(${hue} 80% 66% / 0.4)`,
                        background: `linear-gradient(155deg, hsl(${hue} 82% 58% / 0.16), hsl(${hue} 82% 50% / 0.025) 72%)`,
                        boxShadow: `0 22px 50px -32px hsl(${hue} 90% 58% / 0.9)`,
                        outlineColor: `hsl(${hue} 82% 66%)`,
                      }
                    : {}),
                } as CSSProperties
              }
            >
              <div className="flex items-center justify-between gap-3">
                <span
                  className="h-1.5 w-1.5 rounded-full transition-shadow"
                  style={{
                    background: `hsl(${hue} 82% 64%)`,
                    boxShadow: selected
                      ? `0 0 10px 1px hsl(${hue} 88% 64% / 0.85)`
                      : 'none',
                    opacity: selected ? 1 : 0.55,
                  }}
                />
                <span
                  className="rounded-full border px-2 py-0.5 text-[0.6rem] font-medium tabular-nums tracking-wide"
                  style={{
                    borderColor: selected
                      ? `hsl(${hue} 82% 66% / 0.32)`
                      : 'rgba(255,255,255,0.07)',
                    color: selected
                      ? `hsl(${hue} 85% 76%)`
                      : 'rgba(255,255,255,0.45)',
                  }}
                >
                  {patternLabel(technique.phases)}
                </span>
              </div>

              <div className="mt-5">
                <h3
                  className={`text-[0.94rem] font-semibold tracking-tight ${
                    selected ? 'text-white' : 'text-white/80'
                  }`}
                >
                  {technique.name}
                </h3>
                <p
                  className="mt-1 text-[0.7rem] tracking-wide"
                  style={{
                    color: selected
                      ? `hsl(${hue} 60% 72% / 0.9)`
                      : 'rgba(255,255,255,0.42)',
                  }}
                >
                  {technique.category}
                </p>
              </div>

              <span
                className="pointer-events-none absolute -right-8 -bottom-10 h-24 w-24 rounded-full opacity-0 blur-2xl transition-opacity duration-300 group-hover:opacity-100"
                style={{ background: `hsl(${hue} 85% 55% / 0.22)` }}
                aria-hidden="true"
              />
              <span className="sr-only">
                {index + 1} of {TECHNIQUES.length}
                {selected ? ', selected' : ''}
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
