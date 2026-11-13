import { useEffect } from 'react'

interface WakeLockSentinelLike {
  released: boolean
  release: () => Promise<void>
  addEventListener: (type: 'release', listener: () => void) => void
}

interface WakeLockLike {
  request: (type: 'screen') => Promise<WakeLockSentinelLike>
}

type NavigatorWithWakeLock = Navigator & { wakeLock?: WakeLockLike }

/**
 * Keep the screen awake while a session is running. Silently does nothing when
 * the Screen Wake Lock API is unavailable (for example in some webviews) or
 * permission is denied; breathing should never depend on it.
 */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || typeof navigator === 'undefined') return

    const wakeLock = (navigator as NavigatorWithWakeLock).wakeLock
    if (!wakeLock) return

    let cancelled = false
    let sentinel: WakeLockSentinelLike | null = null

    const request = async () => {
      if (cancelled || document.visibilityState !== 'visible') return
      if (sentinel && !sentinel.released) return

      try {
        const acquired = await wakeLock.request('screen')
        if (cancelled) {
          void acquired.release().catch(() => {})
          return
        }

        sentinel = acquired
        acquired.addEventListener('release', () => {
          if (sentinel === acquired) sentinel = null
        })
      } catch {
        // Denied or unsupported; the session still works.
      }
    }

    const onVisibilityChange = () => {
      // The browser releases the lock when the page is hidden, so ask again
      // when the user comes back.
      if (document.visibilityState === 'visible') void request()
    }

    void request()
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', onVisibilityChange)
      const current = sentinel
      sentinel = null
      if (current && !current.released) {
        void current.release().catch(() => {})
      }
    }
  }, [active])
}
