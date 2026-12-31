import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { useContent } from '../../app/settings'
import { normalize } from '../../engine/search'
import { SourceList } from '../../components/SourceList'
import { GapList } from './GapList'
import './reference.css'

export function GlossaryPage() {
  const { glossary } = useContent()
  const [q, setQ] = useState('')
  const list = useMemo(() => {
    const n = normalize(q).trim()
    const all = [...glossary].sort((a, b) => a.begriff.localeCompare(b.begriff, 'de'))
    return n ? all.filter(t => [t.begriff, ...t.aliase].some(x => normalize(x).includes(n))) : all
  }, [glossary, q])
  return (
    <div className="page glossar">
      <div className="row-between"><h1>Glossar</h1><Link to="/nachschlagen">Zum Nachschlagen</Link></div>
      <div className="stack-sm">
        <label htmlFor="gl-search" className="label">Begriff suchen</label>
        <input id="gl-search" className="input" type="search" autoComplete="off" value={q} onChange={e => setQ(e.target.value)} />
      </div>
      <div className="stack">
        {list.map(t => (
          <section key={t.id} className="panel stack-sm" aria-labelledby={`g-${t.id}`}>
            <div className="row-between">
              <h2 id={`g-${t.id}`}>{t.begriff}</h2>
              {t.status === 'nicht-verifiziert' && <span className="mono status unverified">▲ nicht verifiziert</span>}
            </div>
            {t.aliase.length > 0 && <span className="small muted">Auch: {t.aliase.join(', ')}</span>}
            <p>{t.erklaerung}</p>
            <SourceList ids={t.sources} />
          </section>
        ))}
        {list.length === 0 && <p className="muted" role="status">Kein Begriff gefunden.</p>}
      </div>
      <GapList />
    </div>
  )
}
