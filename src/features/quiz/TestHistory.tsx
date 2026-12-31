import { CATEGORY_LABEL } from '../reference/EntryDetail'
import type { TestResult } from '../../engine/progress'

const fmt = (iso: string) => {
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

/** Verlauf aller gewerteten Testversuche, neueste zuerst. Übungsläufe werden nicht gespeichert und erscheinen hier nicht. */
export function TestHistory({ tests, limit }: { tests: TestResult[]; limit?: number }) {
  const rows = [...tests].reverse()
  const shown = limit ? rows.slice(0, limit) : rows
  return (
    <div className="stack-sm">
      <span className="label">Testverlauf</span>
      {shown.length === 0 ? (
        <p className="small muted">Noch kein Test absolviert.</p>
      ) : (
        <ul className="quiz-list" aria-label="Testverlauf">
          {shown.map((t, i) => (
            <li key={`${t.datum}-${i}`} className="row">
              <span className="small">{fmt(t.datum)} · {t.thema ? CATEGORY_LABEL[t.thema] : 'Alle Themen'}</span>
              <span className="row-gap">
                <span className="mono">{t.prozent} %</span>
                <span className={`small ${t.bestanden ? 'ok' : 'crit'}`}>{t.bestanden ? '✓ Bestanden' : '✗ Nicht bestanden'}</span>
              </span>
            </li>
          ))}
        </ul>
      )}
      {limit && rows.length > limit && <p className="small muted">Die letzten {limit} von {rows.length} Versuchen. Alle stehen auf der Seite „Test“.</p>}
    </div>
  )
}
