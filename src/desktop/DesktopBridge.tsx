import { useEffect, useRef } from 'react'
import { useSettings } from '../app/settings'
import { useDesktop, useHotkeyStatus } from './context'
import { validateAccelerator } from './shortcut'

/** Wendet gespeicherte Desktop-Einstellungen an: Hotkey einmal beim Start, „Immer im Vordergrund“ bei jeder Änderung. */
export function DesktopBridge() {
  const { settings } = useSettings()
  const d = useDesktop()
  const [, setStatus] = useHotkeyStatus()
  const started = useRef(false)
  useEffect(() => {
    if (started.current || !d.real) return
    started.current = true
    const hk = settings.hotkey
    if (!validateAccelerator(hk)) { setStatus('ungueltig'); return }
    // Erst abmelden: Nach einem Neuladen des Webviews steckt die alte Anmeldung noch im Rust-Teil.
    d.shortcut.unregister(hk).catch(() => {})
      .then(() => d.shortcut.register(hk, d.toggle))
      .then(() => setStatus('aktiv'), () => setStatus('belegt'))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  useEffect(() => { d.win.setAlwaysOnTop(settings.alwaysOnTop).catch(() => {}) }, [d, settings.alwaysOnTop])
  return null
}
