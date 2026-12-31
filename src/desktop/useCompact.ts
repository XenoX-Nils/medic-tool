import { useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router'

/**
 * Kompaktmodus: Route `/kompakt` (Fenstergröße folgt der Route, siehe CompactView) und zurück zur vorherigen Route (sonst `/`).
 * Die Fenstergröße hängt am Ein-/Aushängen der Ansicht, damit Zurück/Vor im Verlauf nie Größe und Ansicht trennen.
 */
export function useCompact() {
  const navigate = useNavigate()
  const { pathname, state } = useLocation()
  return useCallback((compact: boolean) => {
    if (compact) navigate('/kompakt', { state: { from: pathname } })
    else {
      const from = (state as { from?: string } | null)?.from
      navigate(from && from !== '/kompakt' ? from : '/')
    }
  }, [navigate, pathname, state])
}
