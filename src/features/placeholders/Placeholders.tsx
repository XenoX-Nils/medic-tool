import { useState } from 'react'

function Placeholder({ title }: { title: string }) {
  return <div className="page"><h1>{title}</h1><p className="muted">Folgt in einer späteren Version.</p></div>
}
export const TrainingPage = () => <Placeholder title="Training" />
export const LookupPage = () => <Placeholder title="Nachschlagen" />

/** Platzhalter bis der echte Test kommt: hält den Lauf im Komponenten-State. */
export function TestPage() {
  const [running, setRunning] = useState(false)
  return (
    <div className="page">
      <h1>Test</h1>
      {running
        ? <p role="status">Test läuft</p>
        : <div><button className="btn pri" onClick={() => setRunning(true)}>Test starten</button></div>}
    </div>
  )
}
