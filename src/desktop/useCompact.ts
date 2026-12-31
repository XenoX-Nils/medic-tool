import { useCallback } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { useDesktop } from './context'
import { setCompact } from './window'

/** Kompaktmodus: Fenster 420×640 und Route `/kompakt`; zurück zur vorherigen Route (sonst `/`). */
export function useCompact() {
  const { win } = useDesktop()
  const navigate = useNavigate()
  const { pathname, state } = useLocation()
  return useCallback((compact: boolean) => {
    if (compact) {
      void setCompact(win, true).catch(() => {})
      navigate('/kompakt', { state: { from: pathname } })
    } else {
      void setCompact(win, false).catch(() => {})
      const from = (state as { from?: string } | null)?.from
      navigate(from && from !== '/kompakt' ? from : '/')
    }
  }, [win, navigate, pathname, state])
}
