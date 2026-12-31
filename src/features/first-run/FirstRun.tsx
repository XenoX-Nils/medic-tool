import { useState } from 'react'
import { ScriptIdSchema, type ScriptId } from '../../content/schema'
import { loadBundle } from '../../content/load'
import { SCRIPT_META, bundleVersion } from '../../app/scriptMeta'
import { ScriptTag } from '../../components/ScriptTag'
import { useSettings } from '../../app/settings'

export function FirstRun() {
  const { setScript } = useSettings()
  const [sel, setSel] = useState<ScriptId | null>(null)
  return (
    <main className="firstrun">
      <div className="firstrun-head">
        <span className="label">Willkommen im Medic Tool</span>
        <h1>Welches Medic-Script nutzt dein Server?</h1>
        <p>Das Tool zeigt dir nur die Inhalte dieses Scripts. Du kannst später in den Einstellungen wechseln.</p>
      </div>
      <div className="cards">
        {ScriptIdSchema.options.map(id => (
          <button key={id} className={`card${sel === id ? ' on' : ''}`} aria-pressed={sel === id} onClick={() => setSel(id)}>
            <div className="card-top"><ScriptTag script={id} large /><span className="mono muted">{bundleVersion(loadBundle(id))}</span></div>
            <span className="card-name">{SCRIPT_META[id].name}</span>
            <p>{SCRIPT_META[id].text}</p>
          </button>
        ))}
      </div>
      <div className="firstrun-foot">
        <button className="btn pri" disabled={!sel} onClick={() => sel && setScript(sel)}>
          {sel ? `Mit ${SCRIPT_META[sel].tag[0] + SCRIPT_META[sel].tag.slice(1).toLowerCase()} starten` : 'Script wählen'}
        </button>
        <span className="muted small">Kein Login. Dein Fortschritt bleibt lokal auf diesem PC, pro Script getrennt.</span>
      </div>
    </main>
  )
}
