import { createContext, useContext, useEffect, type MutableRefObject } from 'react'

/** Meldet der Shell, ob gerade ein Test oder Fall läuft (für die Rückfrage beim Script-Wechsel). */
export const BusyContext = createContext<MutableRefObject<boolean> | null>(null)

export function useBusy(active: boolean) {
  const ref = useContext(BusyContext)
  useEffect(() => {
    if (!ref || !active) return
    ref.current = true
    return () => { ref.current = false }
  }, [ref, active])
}
