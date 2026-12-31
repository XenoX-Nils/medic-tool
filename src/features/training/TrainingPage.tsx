import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { useContent, useSettings } from '../../app/settings'
import { loadProgress, type ScriptProgress } from '../../engine/progress'
import { ScenarioPlayer } from './ScenarioPlayer'
import './training.css'

export function TrainingList() {
  const { store, settings } = useSettings()
  const { scenarios } = useContent()
  const script = settings.script!
  const [progress, setProgress] = useState<ScriptProgress | null>(null)
  useEffect(() => { let off = false; loadProgress(store, script).then(p => { if (!off) setProgress(p) }); return () => { off = true } }, [store, script])
  return (
    <div className="page">
      <div className="stack-sm">
        <h1>Training</h1>
        <p>Fallkarten zum aktiven Script. Entscheide, untersuche und behandle, und lerne aus dem Feedback.</p>
      </div>
      <ul className="case-list">
        {scenarios.map(s => {
          const done = progress?.szenarien[s.id]
          return (
            <li key={s.id}>
              <Link className="panel case-link" to={`/training/${s.id}`}>
                <span className="case-title">{s.titel}</span>
                <span className="small muted">{s.schritte.length} Schritte</span>
                <span className={`small mono ${done ? 'ok' : 'muted'}`}>
                  {done ? (done.besteFehler === 0 ? 'Abgeschlossen · 0 Fehler' : `Bestes Ergebnis: ${done.besteFehler} Fehler`) : 'Noch nicht gespielt'}
                </span>
              </Link>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export function TrainingScenario() {
  const { id } = useParams()
  const { scenarios } = useContent()
  const scenario = scenarios.find(s => s.id === id)
  if (!scenario) {
    return (
      <div className="page">
        <h1>Training</h1>
        <p>Dieses Szenario gibt es nicht.</p>
        <div><Link className="btn" to="/training">Zur Liste</Link></div>
      </div>
    )
  }
  return <ScenarioPlayer key={scenario.id} scenario={scenario} />
}
