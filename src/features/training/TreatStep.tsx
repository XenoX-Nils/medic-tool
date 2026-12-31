import { useContent } from '../../app/settings'
import { GlossaryText } from '../../components/GlossaryText'
import { BODY_LABEL } from '../../components/BodySchema'
import type { BodyPart, Step } from '../../content/schema'
import { GAP_TEXT } from '../reference/EntryDetail'
import { OptionList } from './DecisionStep'
import { useState } from 'react'

type Treat = Extract<Step, { kind: 'treat' }>

/** Erst Körperteil wählen (im Körperschema rechts), dann das Item. */
export function TreatStep({ step, picked, hint, onChoose }: { step: Treat; picked: BodyPart | undefined; hint?: string; onChoose(id: string): boolean }) {
  const { entries } = useContent()
  const [tried, setTried] = useState<Set<string>>(new Set())
  const label = (ref: string) => {
    const e = entries.find(x => x.id === ref)
    if (!e) return ref
    const item = e.medikament?.itemName
    return item && item.trim().toLowerCase() !== GAP_TEXT ? `${e.titel} · ${item}` : e.titel
  }
  return (
    <div className="stack">
      <h2 className="q"><GlossaryText text={step.frage} /></h2>
      {!picked ? (
        <>
          <p className="small muted">Wähle zuerst im Körperschema das betroffene Körperteil.</p>
          {hint && <p className="hint" role="status">{hint}</p>}
        </>
      ) : (
        <>
          <p className="small muted">Körperteil: <strong>{BODY_LABEL[picked]}</strong>. Welches Mittel setzt du ein?</p>
          <OptionList options={step.optionen.map(o => ({ id: o.id, label: label(o.entryRef) }))} tried={tried}
            onPick={id => { if (!onChoose(id)) setTried(t => new Set(t).add(id)) }} />
        </>
      )}
    </div>
  )
}
