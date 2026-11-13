import { useEffect } from 'react'
import {
  setFaviconHue,
  stageFaviconHue,
  type FaviconStage,
} from '../lib/favicon'
import type { PhaseKind } from '../lib/techniques'
import type { SessionStatus } from './useBreathingSession'

/**
 * Tints the tab icon by breathing stage: inhale, hold, exhale, rest, the
 * technique's own hue while idle, and a celebratory green on completion.
 * A paused session keeps its stage hue, dimmed.
 */
export function useStageFavicon(
  phaseKind: PhaseKind,
  status: SessionStatus,
  techniqueHue: number,
): void {
  const stage: FaviconStage =
    status === 'complete' ? 'complete' : status === 'idle' ? 'idle' : phaseKind
  const hue = stageFaviconHue(stage, techniqueHue)

  useEffect(() => {
    setFaviconHue(hue, status === 'paused')
  }, [hue, status])
}
