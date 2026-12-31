import { Link } from 'react-router'
import { useContent } from '../../app/settings'
import { SourceList } from '../../components/SourceList'
import type { Scenario } from '../../content/schema'
import type { ScenarioState } from '../../engine/scenario'

function Stat({ name, value, bad }: { name: string; value: number; bad: boolean }) {
  return (
    <div className="panel stack-sm" role="group" aria-label={name}>
      <span className="label">{name}</span>
      <span className={`mono big ${bad ? 'crit' : 'ok'}`}>{value}</span>
    </div>
  )
}

export function ScenarioResult({ scenario, state, onRestart }: { scenario: Scenario; state: ScenarioState; onRestart(): void }) {
  const { entries } = useContent()
  const lessons = scenario.entryRefs.map(id => entries.find(e => e.id === id)).filter((e): e is NonNullable<typeof e> => !!e)
  const sources = [...new Set(lessons.flatMap(e => e.sources))]
  const clean = state.fehler === 0
  return (
    <div className="page train">
      <div className="stack-sm">
        <h1>Fall abgeschlossen</h1>
        <p>{scenario.titel} · {scenario.schritte.length} {scenario.schritte.length === 1 ? 'Schritt' : 'Schritte'}</p>
      </div>
      <div className="grid2 result-stats">
        <Stat name="Fehler" value={state.fehler} bad={!clean} />
        <Stat name="Kritische Fehler" value={state.kritischeFehler} bad={state.kritischeFehler > 0} />
      </div>
      <p role="status">{clean ? 'Ohne Fehler gelöst.' : `Mit ${state.fehler} ${state.fehler === 1 ? 'Fehler' : 'Fehlern'} gelöst. Wiederhole den Fall, um dein Ergebnis zu verbessern.`}</p>
      {lessons.length > 0 && (
        <div className="panel stack-sm">
          <span className="label">Das solltest du mitnehmen</span>
          <ul className="lessons">
            {lessons.map(e => <li key={e.id}><Link className="lesson" to={`/nachschlagen/${e.id}`}>{e.titel}</Link></li>)}
          </ul>
          <SourceList ids={sources} />
        </div>
      )}
      <div className="row-gap">
        <button type="button" className="btn pri" onClick={onRestart}>Nochmal</button>
        <Link className="btn" to="/training">Zur Liste</Link>
      </div>
    </div>
  )
}
