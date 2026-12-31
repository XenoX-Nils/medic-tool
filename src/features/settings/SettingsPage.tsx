import { useState } from 'react'
import { ScriptIdSchema } from '../../content/schema'
import { SCRIPT_META } from '../../app/scriptMeta'
import { useSettings } from '../../app/settings'
import { resetProgress } from '../../engine/progress'

const cap = (t: string) => t[0] + t.slice(1).toLowerCase()

export function SettingsPage() {
  const { settings, setScript, update, store } = useSettings()
  const script = settings.script!
  const name = cap(SCRIPT_META[script].tag)
  const [hotkey, setHotkey] = useState(settings.hotkey)
  const [confirm, setConfirm] = useState(false)
  const other = ScriptIdSchema.options.find(s => s !== script)!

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
          <input id="hk" className="mono input" value={hotkey}
            onChange={e => { setHotkey(e.target.value); if (e.target.value.trim()) update({ hotkey: e.target.value }) }} />
        </section>

        <section className="panel" aria-labelledby="h-win">
          <span className="label" id="h-win">Fenster</span>
          <div className="row">
            <span id="aot-l">Immer im Vordergrund</span>
            <button className={`sw${settings.alwaysOnTop ? ' on' : ''}`} role="switch" aria-checked={settings.alwaysOnTop}
              aria-label="Immer im Vordergrund" onClick={() => update({ alwaysOnTop: !settings.alwaysOnTop })}><span /></button>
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
