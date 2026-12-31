import { useEffect, useRef } from 'react'
import { useSettings } from '../app/settings'
import { useDesktop } from './context'

/** Wendet gespeicherte Desktop-Einstellungen an: Hotkey einmal beim Start, „Immer im Vordergrund“ bei jeder Änderung. */
export function DesktopBridge() {
  const { settings } = useSettings()
  const d = useDesktop()
  const started = useRef(false)
  useEffect(() => {
    if (started.current) return
    started.current = true
    // Schlägt das fehl, bleibt es still; die Einstellungen zeigen beim nächsten Versuch den Grund.
    d.shortcut.register(settings.hotkey, d.toggle).catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => { d.win.setAlwaysOnTop(settings.alwaysOnTop).catch(() => {}) }, [d, settings.alwaysOnTop])
  return null
}
