import { useEffect, useRef, useState, type ReactNode } from 'react'
import { GlossaryText } from '../../components/GlossaryText'

export interface Opt { id: string; label: ReactNode }

function isTyping(t: EventTarget | null) {
  const el = t as HTMLElement | null
  return !!el && (['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.isContentEditable)
}

/** Antwortliste mit Zifferntasten 1–9. Falsch gewählte Optionen bleiben markiert und gesperrt. */
export function OptionList({ options, tried, onPick }: { options: Opt[]; tried: Set<string>; onPick(id: string): void }) {
  const latest = useRef({ options, tried, onPick })
  latest.current = { options, tried, onPick }
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return
      if (!/^[1-9]$/.test(e.key)) return
      const o = latest.current.options[Number(e.key) - 1]
      if (o && !latest.current.tried.has(o.id)) { e.preventDefault(); latest.current.onPick(o.id) }
    }
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])
  return (
    <div className="opts">
      {options.map((o, i) => {
        const wrong = tried.has(o.id)
        return (
          <button key={o.id} type="button" className={`opt${wrong ? ' opt-wrong' : ''}`} disabled={wrong} onClick={() => onPick(o.id)}>
            <span className="key mono" aria-hidden="true">{i + 1}</span>
            <span className="opt-text">{o.label}</span>
            {wrong && <span className="opt-mark">Falsch</span>}
          </button>
        )
      })}
    </div>
  )
}

/** onChoose liefert, ob die Antwort richtig war. */
export function DecisionStep({ frage, options, onChoose }: { frage: string; options: { id: string; text: string }[]; onChoose(id: string): boolean }) {
  const [tried, setTried] = useState<Set<string>>(new Set())
  return (
    <div className="stack">
      <h2 className="q"><GlossaryText text={frage} /></h2>
      <OptionList options={options.map(o => ({ id: o.id, label: <GlossaryText text={o.text} interactive={false} /> }))} tried={tried}
        onPick={id => { if (!onChoose(id)) setTried(t => new Set(t).add(id)) }} />
    </div>
  )
}
