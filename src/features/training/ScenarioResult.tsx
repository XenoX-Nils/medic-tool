import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { useContent, useSettings } from '../../app/settings'
import { GlossaryText } from '../../components/GlossaryText'
import { ServerHint } from '../../components/ServerHint'
import { BEWUSSTSEIN_TEXT } from '../../components/VitalsMonitor'
import { loadProgress } from '../../engine/progress'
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

export interface Wrong { nr: number; frage: string; text: string }

export function ScenarioResult({ scenario, state, wrongs, onRestart }: { scenario: Scenario; state: ScenarioState; wrongs: Wrong[]; onRestart(): void }) {
  const { entries, scenarios } = useContent()
  const { store } = useSettings()
  const [nextId, setNextId] = useState<string | undefined>()
  useEffect(() => {
    let off = false
    loadProgress(store, scenario.script).then(p => {
      if (!off) setNextId(scenarios.find(s => s.id !== scenario.id && !p.szenarien[s.id])?.id)
    })
    return () => { off = true }
  }, [store, scenario, scenarios])
  const v = state.vitals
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
      <div className="panel stack-sm" role="group" aria-label="Werte am Ende">
        <span className="label">Werte am Ende</span>
        <span className="mono">{v.puls} bpm · {v.sys}/{v.dia} mmHg{v.spo2 !== undefined && ` · SpO₂ ${v.spo2} %`}{v.blutzucker !== undefined && ` · ${v.blutzucker} mg/dL`} · {BEWUSSTSEIN_TEXT[v.bewusstsein]}</span>
      </div>
      <p role="status">{clean ? 'Ohne Fehler gelöst.' : `Mit ${state.fehler} ${state.fehler === 1 ? 'Fehler' : 'Fehlern'} gelöst. Wiederhole den Fall, um dein Ergebnis zu verbessern.`}</p>
      {lessons.length > 0 && (
        <div className="panel stack-sm">
          <span className="label">Das solltest du mitnehmen</span>
          <ul className="lessons">
            {lessons.map(e => <li key={e.id}><Link className="lesson" to={`/nachschlagen/${e.id}`}>{e.titel}</Link><span className="small lesson-kurz"><GlossaryText text={e.kurz} interactive={false} /></span></li>)}
          </ul>
          <SourceList ids={sources} />
        </div>
      )}
      {wrongs.length > 0 && (
        <div className="panel stack-sm" role="group" aria-label="Nochmal ansehen">
          <span className="label">Nochmal ansehen</span>
          <ul className="wrongs">
            {wrongs.map((w, i) => <li key={i} className="small"><strong>Schritt {w.nr}:</strong> <GlossaryText text={w.frage} interactive={false} /> {w.text}</li>)}
          </ul>
        </div>
      )}
      <ServerHint />
      <div className="row-gap">
        {nextId && <Link className="btn pri" to={`/training/${nextId}`}>Nächster Fall</Link>}
        <button type="button" className="btn" onClick={onRestart}>Nochmal</button>
        <Link className="btn" to="/training">Zur Liste</Link>
      </div>
    </div>
  )
}
