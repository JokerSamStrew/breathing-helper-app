import { useCallback, useEffect, useState } from 'react'

type Validator<T> = (value: unknown) => value is T

function read<T>(key: string, fallback: T, validate?: Validator<T>): T {
  try {
    const stored = window.localStorage.getItem(key)
    if (stored === null) return fallback
    const parsed: unknown = JSON.parse(stored)
    if (validate && !validate(parsed)) return fallback
    return parsed as T
  } catch {
    return fallback
  }
}

/**
 * Small localStorage-backed state helper. No account, no server.
 *
 * Values are validated on read so stale or hand-edited storage cannot put the
 * app in an impossible state. Persistence runs in an effect rather than inside
 * the state updater, and changes made in another tab are picked up live.
 */
export function useStoredState<T>(
  key: string,
  fallback: T,
  validate?: Validator<T>,
) {
  const [value, setValue] = useState<T>(() => read(key, fallback, validate))

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // Storage can be unavailable (private mode); the app still works.
    }
  }, [key, value])

  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key !== key) return
      if (event.newValue === null) {
        setValue(fallback)
        return
      }

      try {
        const parsed: unknown = JSON.parse(event.newValue)
        if (validate && !validate(parsed)) return
        setValue(parsed as T)
      } catch {
        // Another tab wrote something unreadable; keep the current value.
      }
    }

    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [key, fallback, validate])

  const update = useCallback((next: T | ((previous: T) => T)) => {
    setValue((previous) =>
      typeof next === 'function'
        ? (next as (previous: T) => T)(previous)
        : next,
    )
  }, [])

  return [value, update] as const
}
