import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { useContent } from '../app/settings'
import { segmentGlossary } from '../engine/glossary'
import type { GlossaryTerm } from '../content/schema'
import { SourceList } from './SourceList'

function Term({ term, children }: { term: GlossaryTerm; children: string }) {
  const [hover, setHover] = useState(false)
  const [pinned, setPinned] = useState(false)
  const id = useId()
  const open = hover || pinned
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => {
    const other = (e: Event) => { if ((e as CustomEvent<string>).detail !== id) { setHover(false); setPinned(false) } }
    window.addEventListener('gl-open', other)
    return () => { window.removeEventListener('gl-open', other); clearTimeout(timer.current) }
  }, [id])
  useEffect(() => { if (open) window.dispatchEvent(new CustomEvent('gl-open', { detail: id })) }, [open, id])
  return (
    <span
      className="gl-wrap"
      onMouseEnter={() => { clearTimeout(timer.current); setHover(true) }}
      onMouseLeave={() => { timer.current = setTimeout(() => setHover(false), 200) }}
      onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setPinned(false) }}
      onKeyDown={e => { if (e.key === 'Escape') { setPinned(false); setHover(false) } }}
    >
      <button type="button" className="gl" aria-describedby={open ? id : undefined} aria-expanded={open}
        onFocus={() => setPinned(true)} onClick={() => setPinned(true)}>{children}</button>
      {open && (
        <span role="tooltip" id={id} className="gl-tip">
          <span className="label gl-tip-label">Glossar · {term.begriff}</span>
          <span className="gl-tip-text">{term.erklaerung}</span>
          {term.aliase.length > 0 && <span className="gl-tip-meta">Auch: {term.aliase.join(', ')}</span>}
          {term.status === 'nicht-verifiziert' && <span className="gl-tip-meta">nicht verifiziert</span>}
          <SourceList ids={term.sources} />
        </span>
      )}
    </span>
  )
}

/** Rendert Text und markiert Glossarbegriffe des aktiven Scripts mit Tooltip (Hover, Klick, Fokus). */
/** `interactive={false}`: Begriffe nur markieren (ohne Button/Tooltip), z. B. innerhalb von Buttons. */
export function GlossaryText({ text, interactive = true }: { text: string; interactive?: boolean }) {
  const { glossary } = useContent()
  const segs = useMemo(() => segmentGlossary(text, glossary), [text, glossary])
  return (
    <>
      {segs.map((s, i) => 'term' in s ? (interactive ? <Term key={i} term={s.term}>{s.text}</Term> : <span key={i} className="gl-plain">{s.text}</span>) : <span key={i}>{s.text}</span>)}
    </>
  )
}
