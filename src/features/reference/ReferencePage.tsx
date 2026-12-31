import { useMemo, useState } from 'react'
import { Link, NavLink, Outlet, useParams } from 'react-router'
import { useContent, useSettings } from '../../app/settings'
import { SCRIPT_META } from '../../app/scriptMeta'
import { BodySchema, BODY_LABEL } from '../../components/BodySchema'
import { searchEntries } from '../../engine/search'
import type { BodyPart, Category } from '../../content/schema'
import { CATEGORY_LABEL, EntryDetail } from './EntryDetail'
import { GapList } from './GapList'
import './reference.css'

const CHIPS: { cat?: Category; label: string }[] = [
  { label: 'Alle' }, { cat: 'vitalwert', label: 'Vitalwerte' }, { cat: 'verletzung', label: 'Verletzungen' },
  { cat: 'behandlung', label: 'Behandlung' }, { cat: 'medikament', label: 'Medikamente' }, { cat: 'item', label: 'Items' }, { cat: 'befehl', label: 'Befehle' },
]

export function ReferencePage() {
  const bundle = useContent()
  const tag = SCRIPT_META[useSettings().settings.script!].tag
  const [query, setQuery] = useState('')
  const [cat, setCat] = useState<Category | undefined>()
  const [bodyOpen, setBodyOpen] = useState(false)
  const [part, setPart] = useState<BodyPart | null>(null)

  const results = useMemo(() => {
    const r = searchEntries(bundle.entries, bundle.glossary, query, cat)
    return part ? r.filter(e => e.bodyParts?.includes(part)) : r
  }, [bundle, query, cat, part])

  return (
    <div className="ref">
      <div className="ref-side">
        <label htmlFor="ref-search" className="label">Suchen in {tag}</label>
        <input id="ref-search" className="input" type="search" autoComplete="off" value={query} onChange={e => setQuery(e.target.value)} />
        <div className="chips">
          {CHIPS.map(c => (
            <button key={c.label} type="button" className={`chip${cat === c.cat ? ' on' : ''}`} aria-pressed={cat === c.cat} onClick={() => setCat(c.cat)}>{c.label}</button>
          ))}
        </div>
        {part && (
          <div className="row-between small">
            <span>Körperteil: <b>{BODY_LABEL[part]}</b></span>
            <button type="button" className="link-btn small" onClick={() => setPart(null)}>Filter aufheben</button>
          </div>
        )}
        <ul className="results" aria-label="Suchergebnisse">
          {results.map(e => (
            <li key={e.id}>
              <NavLink to={`/nachschlagen/${e.id}`} className={({ isActive }) => `li${isActive ? ' on' : ''}`}>
                <span>{e.titel}</span><span className="cat">{CATEGORY_LABEL[e.category]}</span>
              </NavLink>
            </li>
          ))}
        </ul>
        {results.length === 0 && <p className="muted small" role="status">Keine Treffer.</p>}
        <div className="ref-links small">
          <Link to="/medikamente">Alle Medikamente</Link> · <Link to="/glossar">Glossar</Link>
        </div>
        <div className="panel bodycard">
          <button type="button" className="bodycard-btn" aria-label="Am Körper suchen" aria-expanded={bodyOpen} onClick={() => setBodyOpen(o => !o)}>
            <svg viewBox="0 0 200 370" width="38" height="70" aria-hidden="true" fill="var(--bg-body-part)" stroke="var(--accent)" strokeWidth="6">
              <circle cx="100" cy="36" r="26" /><rect x="62" y="70" width="76" height="128" rx="18" /><rect x="30" y="76" width="26" height="124" rx="12" /><rect x="144" y="76" width="26" height="124" rx="12" /><rect x="64" y="206" width="32" height="156" rx="14" /><rect x="104" y="206" width="32" height="156" rx="14" />
            </svg>
            <span className="stack-sm"><b>Am Körper suchen</b><span className="small muted">Verletzungen und Behandlungen nach Körperteil</span></span>
          </button>
          {bodyOpen && <BodySchema highlighted={part ? [part] : []} onSelect={p => setPart(cur => (cur === p ? null : p))} />}
        </div>
      </div>
      <div className="ref-main"><Outlet /></div>
    </div>
  )
}

export function ReferenceIndex() {
  return (
    <div className="stack">
      <div className="panel"><p>Wähle links einen Eintrag oder suche nach einem Begriff. Alle Inhalte stammen aus öffentlichen Quellen und sind pro Script getrennt.</p></div>
      <GapList />
    </div>
  )
}

export function ReferenceEntry() {
  const { id } = useParams()
  const entry = useContent().entries.find(e => e.id === id)
  if (!entry) return <div className="panel"><p>Diesen Eintrag gibt es im aktiven Script nicht.</p></div>
  return <EntryDetail entry={entry} />
}
