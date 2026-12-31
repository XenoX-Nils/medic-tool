import { Link, NavLink, useParams } from 'react-router'
import { useContent } from '../../app/settings'
import { EntryDetail } from './EntryDetail'
import './reference.css'

export function MedicationPage() {
  const { entries } = useContent()
  const meds = entries.filter(e => e.category === 'medikament')
  const { id } = useParams()
  const sel = meds.find(m => m.id === id) ?? meds[0]
  return (
    <div className="ref">
      <div className="ref-side">
        <span className="label">Medikamente · {meds.length}</span>
        <ul className="results" aria-label="Medikamente">
          {meds.map(m => (
            <li key={m.id}>
              <NavLink to={`/medikamente/${m.id}`} className={() => `li${m.id === sel?.id ? ' on' : ''}`} aria-current={m.id === sel?.id ? 'page' : undefined}>
                <span>{m.titel}</span>
              </NavLink>
            </li>
          ))}
        </ul>
        <div className="small"><Link to="/nachschlagen">Zurück zum Nachschlagen</Link></div>
      </div>
      <div className="ref-main">
        {sel ? <EntryDetail entry={sel} /> : <div className="panel"><p>Keine Medikamente im aktiven Script.</p></div>}
      </div>
    </div>
  )
}
