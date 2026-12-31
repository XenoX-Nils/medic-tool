import { useEffect, useRef } from 'react'
import { GlossaryText } from '../../components/GlossaryText'
import { SourceList } from '../../components/SourceList'

export type FeedbackKind = 'ok' | 'bad' | 'neutral'
export interface FeedbackView {
  kind: FeedbackKind
  label: string
  text: string
  soImScript?: string
  extra?: string
  kritisch?: boolean
  sources: string[]
  /** Zähler: Fokus springt bei jeder neuen Rückmeldung hierher. */
  seq: number
}

export function FeedbackPanel({ fb }: { fb: FeedbackView }) {
  const ref = useRef<HTMLElement>(null)
  useEffect(() => { ref.current?.focus() }, [fb.seq])
  return (
    <section ref={ref} tabIndex={-1} className={`fb fb-${fb.kind}`} data-kind={fb.kind} role="region" aria-label="Rückmeldung" aria-live="polite">
      <div className="fb-head">
        <strong className="fb-label">{fb.label}</strong>
        {fb.kritisch && <span className="fb-crit">Kritischer Fehler</span>}
      </div>
      <p><GlossaryText text={fb.text} /></p>
      {fb.extra && <p className="small muted">{fb.extra}</p>}
      {fb.soImScript && (
        <div className="fb-script">
          <span className="label">So geht's im Script</span>
          <p><GlossaryText text={fb.soImScript} /></p>
        </div>
      )}
      <SourceList ids={fb.sources} />
    </section>
  )
}
