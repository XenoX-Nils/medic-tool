import { useEffect, useRef, useState } from 'react'
import { useSettings } from '../app/settings'
import { isTauri } from './window'
import { checkForUpdate, defaultUpdaterApi, restartForUpdate, type UpdateHandle } from './updater'

/** Prüft beim Start im Hintergrund (nur in Tauri, nur bei aktivem `autoUpdate`) und zeigt dann einen unaufdringlichen Hinweis. */
export function UpdateHint() {
  const { settings } = useSettings()
  const [update, setUpdate] = useState<UpdateHandle | null>(null)
  const [busy, setBusy] = useState(false)
  const started = useRef(false)
  useEffect(() => {
    if (started.current || !isTauri() || !settings.autoUpdate) return
    started.current = true
    void checkForUpdate(defaultUpdaterApi(), setUpdate)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  if (!update) return null
  return (
    <div className="update-hint" role="status">
      <span>Update {update.version} bereit – Neustart für Update</span>
      <button type="button" className="btn" disabled={busy} onClick={() => { setBusy(true); restartForUpdate(update).catch(() => setBusy(false)) }}>Jetzt neu starten</button>
    </div>
  )
}
