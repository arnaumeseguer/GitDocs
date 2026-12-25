import { useEffect, useState } from 'react'

/** Like useState, but the value survives reloading the page. */
export function useStoredState<T>(key: string, initial: T, storage: () => Storage) {
  const [value, setValue] = useState<T>(() => {
    try {
      const saved = storage().getItem(key)
      return saved ? (JSON.parse(saved) as T) : initial
    } catch {
      return initial
    }
  })

  useEffect(() => {
    try {
      storage().setItem(key, JSON.stringify(value))
    } catch {
      // Storage blocked or full: the value still works for this visit.
    }
  }, [key, value, storage])

  return [value, setValue] as const
}

export const local = () => localStorage
export const session = () => sessionStorage
