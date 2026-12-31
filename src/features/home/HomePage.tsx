import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useContent, useSettings } from '../../app/settings'
import { SCRIPT_META } from '../../app/scriptMeta'
import { loadProgress, topicProgress, type ScriptProgress } from '../../engine/progress'
import { CategorySchema } from '../../content/schema'
import { CATEGORY_LABEL } from '../reference/EntryDetail'
import { TestHistory } from '../quiz/TestHistory'

export function HomePage() {
  const { store, settings } = useSettings()
  const bundle = useContent()
  const script = settings.script!
  const [progress, setProgress] = useState<ScriptProgress | null>(null)
  useEffect(() => { let off = false; loadProgress(store, script).then(p => { if (!off) setProgress(p) }); return () => { off = true } }, [store, script])

  const total = bundle.scenarios.length
  const done = progress ? bundle.scenarios.filter(s => progress.szenarien[s.id]).length : 0
  const next = progress ? bundle.scenarios.find(s => !progress.szenarien[s.id]) : undefined
  const last = progress?.tests[progress.tests.length - 1]
  const themen = CategorySchema.options.filter(c => bundle.questions.some(q => q.thema === c))
  const perThema = topicProgress(progress?.tests ?? [], themen)
  const pct = total ? Math.round((done / total) * 100) : 0

  return (
    <div className="page">
      <div className="stack-sm">
        <h1>Dein Lernstand</h1>
        <p>{SCRIPT_META[script].name}. Fortschritt wird pro Script getrennt auf diesem PC gespeichert.</p>
      </div>
      <div className="grid3">
        <div className="panel stack-sm">
          <span className="label">Szenarien</span>
          <div className="mono big">{done}<span className="big-sub"> / {total}</span></div>
          <div className="bar" role="progressbar" aria-label="Szenarien abgeschlossen" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}><span style={{ width: `${pct}%` }} /></div>
        </div>
        <div className="panel stack-sm">
          <span className="label">Fragen im Pool</span>
          <div className="mono big">{bundle.questions.length}</div>
          <span className="small muted">{bundle.entries.length} Einträge zum Nachschlagen</span>
        </div>
        <div className="panel stack-sm">
          <span className="label">Letzter Test</span>
          {last ? (
            <>
              <div className={`mono big ${last.bestanden ? 'ok' : 'crit'}`}>{last.prozent} %</div>
              <span className={`small ${last.bestanden ? 'ok' : 'crit'}`}>{last.bestanden ? 'Bestanden' : 'Nicht bestanden'} · Grenze 80 %</span>
            </>
          ) : (
            <>
              <div className="mono big muted">–</div>
              <span className="small muted">Noch kein Test</span>
            </>
          )}
        </div>
      </div>
      <div className="panel stack">
        <span className="label">Weitermachen</span>
        {next ? (
          <>
            <h2>{next.titel}</h2>
            <p className="small">{next.lage}</p>
            <div><Link className="btn pri" to={`/training/${next.id}`}>Fall starten</Link></div>
          </>
        ) : (
          <p>{total ? 'Alle Szenarien abgeschlossen.' : 'Für dieses Script gibt es noch keine Szenarien.'}</p>
        )}
        <div className="row-gap">
          <Link className="btn" to="/nachschlagen">Nachschlagen</Link>
          <Link className="btn" to="/test">Test starten</Link>
        </div>
      </div>
      <div className="panel stack">
        <span className="label">Fragen nach Thema</span>
        <div className="topics">
          {perThema.map(t => (
            <div key={t.thema} className="stack-sm">
              <div className="row-between small">
                <span>{CATEGORY_LABEL[t.thema]}</span>
                <span className="mono muted">{t.prozent === null ? 'noch offen' : t.richtig !== undefined ? `${t.richtig}/${t.gesamt}` : `${t.prozent} %`}</span>
              </div>
              <div className="bar" role="progressbar" aria-label={`${CATEGORY_LABEL[t.thema]} im letzten Test`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={t.prozent ?? 0}>
                <span style={{ width: `${t.prozent ?? 0}%` }} />
              </div>
            </div>
          ))}
        </div>
        <p className="small muted">Stand aus dem jeweils letzten Test mit diesem Thema.</p>
      </div>
      <div className="panel"><TestHistory tests={progress?.tests ?? []} limit={5} /></div>
    </div>
  )
}
