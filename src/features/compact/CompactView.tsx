import { useEffect, useMemo, useState } from 'react'
import logoMark from '../../assets/logo-mark.png'
import { useContent, useSettings } from '../../app/settings'
import { ScriptTag } from '../../components/ScriptTag'
import { GlossaryText } from '../../components/GlossaryText'
import { ServerHint } from '../../components/ServerHint'
import { SourceList } from '../../components/SourceList'
import { searchEntries } from '../../engine/search'
import { useCompact } from '../../desktop/useCompact'
import { useDesktop } from '../../desktop/context'
import { setCompact as resizeWindow } from '../../desktop/window'
import { CATEGORY_LABEL, MED_FIELDS, MedField, StatusMarker } from '../reference/EntryDetail'
import './compact.css'

const Icon = ({ d }: { d: string }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
)

/** Schmale Ansicht neben dem Spiel: Suche, Treffer, Details des gewählten Eintrags. Nur Inhalte des aktiven Scripts. */
export function CompactView() {
  const bundle = useContent()
  const { settings, update } = useSettings()
  const setCompact = useCompact()
  const { win } = useDesktop()
  // Fenstergröße gehört zur Ansicht: klein beim Einhängen, groß beim Aushängen (auch bei Zurück/Vor im Verlauf).
  useEffect(() => {
    void resizeWindow(win, true).catch(() => {})
    return () => { void resizeWindow(win, false).catch(() => {}) }
  }, [win])
  const [query, setQuery] = useState('')
  const [pick, setPick] = useState<string | null>(null)

  const results = useMemo(() => (query.trim() ? searchEntries(bundle.entries, bundle.glossary, query) : []), [bundle, query])
  const entry = results.find(e => e.id === pick) ?? results[0]
  const m = entry?.medikament

  return (
    <div className="compact">
      <header className="c-head">
        <div className="c-brand"><img src={logoMark} width={24} height={24} alt="" /><ScriptTag script={settings.script!} /></div>
        <div className="row-gap">
          <button type="button" className={`ibtn${settings.alwaysOnTop ? ' on' : ''}`} aria-label="Immer im Vordergrund" aria-pressed={settings.alwaysOnTop}
            onClick={() => update({ alwaysOnTop: !settings.alwaysOnTop })}><Icon d="M9 4h6l-1 6 4 4H6l4-4zM12 14v7" /></button>
          <button type="button" className="ibtn" aria-label="Großes Fenster" onClick={() => setCompact(false)}><Icon d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" /></button>
        </div>
      </header>
      <div className="c-search">
        <label htmlFor="c-q" className="label">Suchen</label>
        <input id="c-q" className="input" type="search" autoComplete="off" autoFocus value={query}
          onChange={e => { setQuery(e.target.value); setPick(null) }} />
        {results.length > 0 && (
          <ul className="c-results" aria-label="Suchergebnisse">
            {results.slice(0, 20).map(e => (
              <li key={e.id}>
                <button type="button" className={`c-li${e === entry ? ' on' : ''}`} aria-current={e === entry ? 'true' : undefined} onClick={() => setPick(e.id)}>
                  <span>{e.titel}</span><span className="cat">{CATEGORY_LABEL[e.category]}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="c-body">
        {entry ? (
          <article aria-labelledby="c-title">
            <div className="row-between">
              <h1 id="c-title">{entry.titel}</h1>
              <span className="label">{CATEGORY_LABEL[entry.category]}</span>
            </div>
            <p className="c-kurz"><GlossaryText text={entry.kurz} /></p>
            {m ? (
              <div className="c-fields">
                {MED_FIELDS.map(([k, l]) => <MedField key={k} label={l} value={m[k]} />)}
                <MedField label="Item-Name" value={m.itemName} mono />
              </div>
            ) : (
              <p className="c-text"><GlossaryText text={entry.text} /></p>
            )}
            <ServerHint />
          </article>
        ) : (
          <p className="muted small" role="status">{query.trim() ? 'Keine Treffer.' : 'Tippe einen Begriff, zum Beispiel ein Medikament oder einen Vitalwert.'}</p>
        )}
      </div>
      <footer className="c-foot">
        {entry ? <><SourceList ids={entry.sources} label="Quelle" /><StatusMarker entry={entry} /></> : <span className="muted small">Quellen erscheinen beim gewählten Eintrag.</span>}
      </footer>
    </div>
  )
}
