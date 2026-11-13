import { useCallback, useEffect, useMemo, type CSSProperties } from 'react'
import { BreathingStage } from './components/BreathingStage'
import { TechniqueGrid } from './components/TechniqueGrid'
import { useStoredState } from './hooks/useStoredState'
import { clamp } from './lib/format'
import {
  DEFAULT_DURATION_MINUTES,
  DEFAULT_PACE,
  PACE_MAX,
  PACE_MIN,
  STORAGE_KEYS,
  isBoolean,
  isDurationValue,
  isPace,
} from './lib/settings'
import {
  DEFAULT_TECHNIQUE_ID,
  getTechnique,
  isTechniqueId,
  scalePhases,
  type Technique,
} from './lib/techniques'

function PageBackground({ hue }: { hue: number }) {
  return (
    <div
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden bg-[#05080f]"
      style={{ '--page-hue': hue } as CSSProperties}
      aria-hidden="true"
    >
      <div className="page-aurora absolute -top-[32rem] left-1/2 h-[68rem] w-[68rem] -translate-x-1/2" />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,transparent_0%,rgba(5,8,15,0.35)_52%,#05080f_88%)]" />
      <div className="grain absolute inset-0" />
    </div>
  )
}

function App() {
  const [storedTechniqueId, setTechniqueId] = useStoredState(
    STORAGE_KEYS.technique,
    DEFAULT_TECHNIQUE_ID,
    isTechniqueId,
  )
  const [storedDuration, setDuration] = useStoredState(
    STORAGE_KEYS.duration,
    DEFAULT_DURATION_MINUTES,
    isDurationValue,
  )
  const [storedSpeed, setSpeed] = useStoredState(
    STORAGE_KEYS.speed,
    DEFAULT_PACE,
    isPace,
  )
  const [soundOn, setSoundOn] = useStoredState(
    STORAGE_KEYS.sound,
    false,
    isBoolean,
  )

  const technique = getTechnique(storedTechniqueId)
  const durationMinutes = isDurationValue(storedDuration)
    ? storedDuration
    : DEFAULT_DURATION_MINUTES
  const speed = clamp(storedSpeed, PACE_MIN, PACE_MAX)

  const phases = useMemo(
    () => scalePhases(technique.phases, speed),
    [technique, speed],
  )

  const handleSelectTechnique = useCallback(
    (next: Technique) => setTechniqueId(next.id),
    [setTechniqueId],
  )

  const handleToggleSound = useCallback(
    () => setSoundOn((previous) => !previous),
    [setSoundOn],
  )

  useEffect(() => {
    document.title = `${technique.name} · Breathe`
  }, [technique.name])

  return (
    <div className="relative flex min-h-svh flex-col overflow-x-hidden">
      <PageBackground hue={technique.hue} />

      <a
        href="#main"
        className="sr-only z-50 rounded-full bg-white px-4 py-2 text-sm font-semibold text-black focus:not-sr-only focus:fixed focus:top-4 focus:left-4"
      >
        Skip to content
      </a>

      <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-5 pt-6 pb-2 sm:px-8 sm:pt-8">
        <a
          href="#top"
          className="group flex items-center gap-3 focus-visible:outline-2 focus-visible:outline-offset-4"
          aria-label="Breathe — back to top"
        >
          <span
            className="brand-orb"
            style={{ '--orb-hue': technique.hue } as CSSProperties}
            aria-hidden="true"
          />
          <span className="font-display text-[1.65rem] leading-none font-normal italic text-white/90">
            breathe<span className="text-white/50">.</span>
          </span>
        </a>

        <div className="flex items-center gap-5">
          <span className="hidden text-[0.6rem] font-medium uppercase tracking-[0.24em] text-white/50 sm:inline">
            No sign-up · just breathe
          </span>
          <a
            href="#techniques"
            className="rounded-full border border-white/[0.08] bg-white/[0.02] px-3.5 py-1.5 text-[0.68rem] font-medium text-white/50 transition-colors hover:border-white/15 hover:text-white/80 focus-visible:outline-2 focus-visible:outline-offset-4"
          >
            Techniques
          </a>
        </div>
      </header>

      <main id="main" className="relative z-10 flex-1">
        <BreathingStage
          technique={technique}
          phases={phases}
          speed={speed}
          durationMinutes={durationMinutes}
          soundOn={soundOn}
          onSpeedChange={setSpeed}
          onDurationChange={setDuration}
          onToggleSound={handleToggleSound}
        />
        <TechniqueGrid
          selectedId={technique.id}
          onSelect={handleSelectTechnique}
        />
      </main>

      <footer className="relative z-10 mx-auto mt-10 w-full max-w-6xl border-t border-white/[0.05] px-5 py-7 sm:px-8">
        <div className="flex flex-col gap-3 text-[0.65rem] leading-relaxed text-white/50 sm:flex-row sm:items-center sm:justify-between">
          <p>
            Breathe gently. Stop if you feel dizzy, tingly or short of breath.
          </p>
          <p className="text-white/50">
            Not medical advice · No account · No tracking
          </p>
        </div>
      </footer>
    </div>
  )
}

export default App
