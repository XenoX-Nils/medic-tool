import { useEffect, useRef, useState } from 'react'
import { useBusy } from '../../app/busy'
import { useContent, useSettings } from '../../app/settings'
import { BodySchema, BODY_LABEL } from '../../components/BodySchema'
import { GlossaryText } from '../../components/GlossaryText'
import { ServerHint } from '../../components/ServerHint'
import { VitalsMonitor, diffVitals, type VitalsDiff } from '../../components/VitalsMonitor'
import type { BodyPart, Scenario } from '../../content/schema'
import { recordScenario } from '../../engine/progress'
import { aktuellerSchritt, choose, examine, start, type ScenarioState } from '../../engine/scenario'
import { DecisionStep } from './DecisionStep'
import { ExamineStep } from './ExamineStep'
import { FeedbackPanel, type FeedbackView } from './FeedbackPanel'
import { ScenarioResult, type Wrong } from './ScenarioResult'
import { TreatStep } from './TreatStep'
import './training.css'

interface View {
  st: ScenarioState
  diff: VitalsDiff
  fb?: FeedbackView
  /** Treat: gewähltes (richtiges) Körperteil des aktuellen Schritts */
  picked?: BodyPart
  hint?: string
}

/** Fallkarte: führt ein Szenario durch. „Nochmal“ mountet den Lauf neu (frischer Zustand, frischer Speicher-Wächter). */
export function ScenarioPlayer({ scenario }: { scenario: Scenario }) {
  const [run, setRun] = useState(0)
  return <Run key={run} scenario={scenario} onRestart={() => setRun(r => r + 1)} />
}

function Run({ scenario, onRestart }: { scenario: Scenario; onRestart(): void }) {
  const { store } = useSettings()
  const { entries } = useContent()
  const [view, setView] = useState<View>(() => ({ st: start(scenario), diff: {} }))
  const [wrongs, setWrongs] = useState<Wrong[]>([])
  const [showResult, setShowResult] = useState(false)
  useBusy(!showResult)
  const seq = useRef(0)
  const recorded = useRef(false)
  const { st } = view
  const step = aktuellerSchritt(st)
  const total = scenario.schritte.length

  // Fortschritt genau einmal speichern (Ref-Wächter gegen doppelte Effekte).
  useEffect(() => {
    if (st.fertig && !recorded.current) {
      recorded.current = true
      void recordScenario(store, scenario.script, scenario.id, st.fehler)
    }
  }, [st.fertig, st.fehler, store, scenario.script, scenario.id])

  const srcOf = (ref: string | undefined) => entries.find(e => e.id === ref)?.sources ?? []

  const onChoose = (optionId: string): boolean => {
    const prev = view.st
    const next = choose(prev, optionId)
    if (next === prev || !next.letztesFeedback) return false
    const f = next.letztesFeedback
    const ref = step?.kind === 'treat' ? step.optionen.find(o => o.id === optionId)?.entryRef : undefined
    if (!f.richtig && step) setWrongs(w => [...w, { nr: prev.schritt + 1, frage: step.frage, text: f.text }])
    setView({
      st: next,
      diff: diffVitals(prev.vitals, next.vitals),
      picked: next.schritt === prev.schritt ? view.picked : undefined,
      fb: {
        kind: f.richtig ? 'ok' : 'bad', label: f.richtig ? 'Richtig' : 'Falsch', text: f.text, soImScript: f.soImScript,
        kritisch: next.kritischeFehler > prev.kritischeFehler, sources: srcOf(ref), seq: ++seq.current,
      },
    })
    return f.richtig
  }

  const onPart = (part: BodyPart) => {
    if (!step) return
    if (step.kind === 'examine') {
      const prev = view.st
      const next = examine(prev, part)
      if (next === prev) return
      // Treffer erkennt man am Zustand (Befund hinzugekommen oder Schritt weiter), nicht an `richtig`:
      // ein Fehlgriff liefert ebenfalls richtig:true, ist aber neutral.
      const hit = next.schritt !== prev.schritt || next.geloest.size > prev.geloest.size
      const befund = hit ? step.befunde.find(b => b.part === part) : undefined
      const entry = entries.find(e => e.id === befund?.entryRef)
      setView({
        st: next, diff: {},
        fb: {
          kind: hit ? 'ok' : 'neutral', label: hit ? 'Befund' : 'Hinweis', text: next.letztesFeedback!.text,
          extra: entry ? `${BODY_LABEL[part]}: ${entry.titel}` : undefined, sources: entry?.sources ?? [], seq: ++seq.current,
        },
      })
    } else if (step.kind === 'treat') {
      if (part === step.part) setView(v => ({ ...v, picked: part, hint: undefined }))
      else setView(v => ({ ...v, hint: 'Die Verletzung ist woanders.' }))
    }
  }

  if (st.fertig && showResult) return <ScenarioResult scenario={scenario} state={st} wrongs={wrongs} onRestart={onRestart} />

  const highlighted: BodyPart[] = step?.kind === 'examine' ? [...st.geloest] as BodyPart[] : step?.kind === 'treat' && view.picked ? [view.picked] : []
  const interactive = step?.kind === 'examine' || step?.kind === 'treat'
  const n = Math.min(st.schritt + 1, total)

  return (
    <div className="page train">
      <div className="train-grid">
        <div className="panel stack case">
          <div className="row-between">
            <span className="label">Schritt {n}/{total}</span>
            <span className="steps" aria-hidden="true">
              {scenario.schritte.map((_, i) => <span key={i} className={i < st.schritt ? 'done' : i === st.schritt && !st.fertig ? 'cur' : ''} />)}
            </span>
          </div>
          <h1>{scenario.titel}</h1>
          <p className="lage"><GlossaryText text={scenario.lage} /></p>
          {step?.kind === 'decision' && <DecisionStep key={st.schritt} frage={step.frage} options={step.optionen} onChoose={onChoose} />}
          {step?.kind === 'examine' && <ExamineStep key={st.schritt} step={step} found={st.geloest.size} />}
          {step?.kind === 'treat' && <TreatStep key={st.schritt} step={step} picked={view.picked} hint={view.hint} onChoose={onChoose} />}
          {view.fb && <FeedbackPanel fb={view.fb} />}
          {st.fertig && <div><button type="button" className="btn pri" onClick={() => setShowResult(true)}>Zum Ergebnis</button></div>}
          <ServerHint />
        </div>
        <div className="side-col">
          <VitalsMonitor vitals={st.vitals} diff={view.diff} />
          <div className="panel">
            <BodySchema highlighted={highlighted} onSelect={interactive ? onPart : undefined} />
          </div>
        </div>
      </div>
    </div>
  )
}
