import { useState } from 'react'
import { useSettings } from '../../app/settings'
import { recordTest } from '../../engine/progress'

function Placeholder({ title }: { title: string }) {
  return <div className="page"><h1>{title}</h1><p className="muted">Folgt in einer späteren Version.</p></div>
}
export const TrainingPage = () => <Placeholder title="Training" />
export const LookupPage = () => <Placeholder title="Nachschlagen" />

/** Platzhalter bis der echte Test kommt: hält den Lauf im Komponenten-State. */
export function TestPage() {
  const { store, settings } = useSettings()
  const [running, setRunning] = useState(false)
  const finish = async () => {
    await recordTest(store, settings.script!, { datum: new Date().toISOString(), thema: null, prozent: 100, bestanden: true })
    setRunning(false)
  }
  return (
    <div className="page">
      <h1>Test</h1>
      {running
        ? <><p role="status">Test läuft</p><div><button className="btn" onClick={finish}>Test beenden</button></div></>
        : <div><button className="btn pri" onClick={() => setRunning(true)}>Test starten</button></div>}
    </div>
  )
}
