import { useEffect, useRef, useState } from 'react'
import { ScriptIdSchema } from '../../content/schema'
import { SCRIPT_META, formatHotkey } from '../../app/scriptMeta'
import { useSettings } from '../../app/settings'
import { resetProgress } from '../../engine/progress'
import { useDesktop, useHotkeyStatus } from '../../desktop/context'
import { captureAccelerator, changeHotkey } from '../../desktop/shortcut'
import { useLocation } from 'react-router'
import { useCompact } from '../../desktop/useCompact'
import { appVersion } from '../../desktop/updater'

const cap = (t: string) => t[0] + t.slice(1).toLowerCase()

export function SettingsPage() {
  const { settings, setScript, update, store } = useSettings()
  const script = settings.script!
  const name = cap(SCRIPT_META[script].tag)
  const desktop = useDesktop()
  const setCompact = useCompact()
  const [recording, setRecording] = useState(false)
  const [hkError, setHkError] = useState<{ grund: 'belegt' | 'ungueltig'; altAktiv: boolean; detail?: string } | null>(null)
  const [status, setStatus] = useHotkeyStatus()
  const pause = useRef<Promise<void> | null>(null) // gesetzt, solange der eigene Hotkey für die Aufnahme abgemeldet ist
  const { pathname } = useLocation()
  const [confirm, setConfirm] = useState(false)
  const [version, setVersion] = useState('')
  useEffect(() => { void appVersion().then(setVersion, () => {}) }, [])
  const other = ScriptIdSchema.options.find(s => s !== script)!

  // Aufnahme: nächste Kombination mit Modifikator + Taste; Escape, Fokusverlust oder Verlassen brechen ab.
  // Der eigene Hotkey wird währenddessen abgemeldet, sonst käme seine Tastenkombination nie als Tastendruck an (und würde das Fenster verstecken).
  // Gespeichert wird nur bei erfolgreichem Registrieren.
  useEffect(() => {
    if (!recording) return
    const old = settings.hotkey
    const active = status === 'aktiv'
    pause.current = active ? desktop.shortcut.unregister(old).catch(() => {}) : null
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); setRecording(false); return }
      const cap = captureAccelerator(e)
      e.preventDefault()
      if (cap === null) return
      setRecording(false)
      if ('fehler' in cap) {
        setHkError({ grund: 'ungueltig', altAktiv: active, detail: cap.fehler === 'altgr' ? 'AltGr-Kombinationen werden nicht unterstützt. ' : 'Diese Taste wird nicht unterstützt. ' })
        return // der Abbau des Effekts meldet den alten Hotkey wieder an
      }
      const paused = pause.current
      pause.current = null
      void (async () => {
        await paused
        const r = await changeHotkey(desktop.shortcut, active ? old : null, cap.accel, desktop.toggle, { altRegistriert: !paused })
        if (r.ok) { setHkError(null); setStatus('aktiv'); update({ hotkey: cap.accel }) }
        else if (r.grund === 'belegt') { setHkError({ grund: 'belegt', altAktiv: r.altAktiv }); if (active) setStatus(r.altAktiv ? 'aktiv' : 'belegt') }
        else setHkError({ grund: 'ungueltig', altAktiv: active })
      })()
    }
    const onBlur = () => setRecording(false)
    window.addEventListener('keydown', onKey, true)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onKey, true)
      window.removeEventListener('blur', onBlur)
      const p = pause.current
      if (p) { pause.current = null; void p.then(() => desktop.shortcut.register(old, desktop.toggle)).catch(() => {}) }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [recording])
  const shown = formatHotkey(settings.hotkey)
  // Fehler des letzten Versuchs, sonst Fehlschlag der Anmeldung beim Start.
  const info = hkError ?? (status === 'belegt' || status === 'ungueltig' ? { grund: status, altAktiv: false, start: true as const } : null)

  return (
    <div className="page">
      <h1>Einstellungen</h1>
      <div className="grid2">
        <section className="panel stack" aria-labelledby="h-script">
          <span className="label" id="h-script">Medic-Script</span>
          <div className="seg" role="group" aria-label="Script">
            {ScriptIdSchema.options.map(id => (
              <button key={id} className={id === script ? 'on' : ''} aria-pressed={id === script} onClick={() => id !== script && setScript(id)}>
                {SCRIPT_META[id].tag}
              </button>
            ))}
          </div>
          <p className="small">Es werden nur Inhalte des gewählten Scripts gezeigt. Der Fortschritt bleibt pro Script erhalten, wenn du wechselst.</p>
        </section>

        <section className="panel stack" aria-labelledby="h-hk">
          <span className="label" id="h-hk">Globaler Hotkey</span>
          <label htmlFor="hk" className="small">Globaler Hotkey: öffnet oder versteckt das Fenster, auch während FiveM läuft.</label>
          <div className="row-gap hk-row">
            <input id="hk" className="mono input" readOnly value={recording ? 'Drücke die Tastenkombination …' : shown}
              aria-invalid={info ? true : undefined} aria-describedby={info ? 'hkerr' : undefined} />
            <button type="button" className="btn" onClick={() => { setHkError(null); setRecording(r => !r) }}>{recording ? 'Abbrechen' : 'Aufnehmen'}</button>
          </div>
          {recording && (
            <p className="small muted" role="status">
              Drücke Strg, Alt oder Umschalt zusammen mit einer Taste. Escape bricht ab.{' '}
              Keine Reaktion? Dann ist die Kombination vermutlich von einem anderen Programm belegt – probier eine andere.
            </p>
          )}
          {info && (
            <div id="hkerr" role="alert" className="hk-err">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9" /><path d="M12 7v6M12 17h.01" /></svg>
              <span>
                <b>Tastenkombination nicht verfügbar.</b>{' '}
                {info.grund === 'belegt'
                  ? 'Diese Tastenkombination ist schon von einem anderen Programm belegt. '
                  : ('detail' in info && info.detail) || 'Sie braucht mindestens eine Modifikatortaste (Strg, Alt oder Umschalt) und eine weitere Taste. '}
                {'start' in info
                  ? <>Der Hotkey {shown} ist derzeit nicht aktiv. Wähle mit „Aufnehmen“ eine andere Kombination. </>
                  : info.altAktiv
                    ? <>Der bisherige Hotkey {shown} bleibt aktiv. </>
                    : <>Der bisherige Hotkey {shown} ist derzeit nicht aktiv. </>}
                Läuft FiveM im exklusiven Vollbild, kann der Hotkey nicht wirken. Nutze den Fenster- oder randlosen Vollbildmodus.
              </span>
            </div>
          )}
        </section>

        <section className="panel" aria-labelledby="h-win">
          <span className="label" id="h-win">Fenster</span>
          <div className="row">
            <span id="aot-l">Immer im Vordergrund</span>
            <button className={`sw${settings.alwaysOnTop ? ' on' : ''}`} role="switch" aria-checked={settings.alwaysOnTop}
              aria-label="Immer im Vordergrund" onClick={() => update({ alwaysOnTop: !settings.alwaysOnTop })}><span /></button>
          </div>
          <div className="row">
            <div className="stack-sm"><span>Kompaktmodus</span><span className="small muted">Schmales Fenster 420 × 640 neben dem Spiel</span></div>
            <button className="sw" role="switch" aria-checked={pathname === '/kompakt'} aria-label="Kompaktmodus" onClick={() => setCompact(pathname !== '/kompakt')}><span /></button>
          </div>
          <div className="row">
            <div className="stack-sm"><span>Automatisch nach Updates suchen</span>{version && <span className="small muted mono">Version {version}</span>}</div>
            <button className={`sw${settings.autoUpdate ? ' on' : ''}`} role="switch" aria-checked={settings.autoUpdate}
              aria-label="Automatisch nach Updates suchen" onClick={() => update({ autoUpdate: !settings.autoUpdate })}><span /></button>
          </div>
        </section>

        <section className="panel stack danger" aria-labelledby="h-reset">
          <span className="label crit" id="h-reset">Zurücksetzen</span>
          <p className="small">Löscht deinen Lernstand für {name}: abgeschlossene Szenarien und Testergebnisse. {cap(SCRIPT_META[other].tag)} bleibt unberührt.</p>
          {confirm ? (
            <div className="row-gap" role="group" aria-label="Zurücksetzen bestätigen">
              <button className="btn danger-btn" onClick={async () => { await resetProgress(store, script); setConfirm(false) }}>Ja, zurücksetzen</button>
              <button className="btn" onClick={() => setConfirm(false)}>Abbrechen</button>
            </div>
          ) : (
            <div><button className="btn danger-btn" onClick={() => setConfirm(true)}>Fortschritt für {name} zurücksetzen</button></div>
          )}
        </section>
      </div>
      <p className="muted small">Kein Login, keine Verbindung zu FiveM. Alle Daten bleiben auf diesem PC.</p>
    </div>
  )
}
