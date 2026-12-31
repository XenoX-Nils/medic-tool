import { useId, useMemo, useState } from 'react'
import { useContent } from '../app/settings'
import { segmentGlossary } from '../engine/glossary'
import type { GlossaryTerm } from '../content/schema'
import { SourceList } from './SourceList'

function Term({ term, children }: { term: GlossaryTerm; children: string }) {
  const [hover, setHover] = useState(false)
  const [pinned, setPinned] = useState(false)
  const id = useId()
  const open = hover || pinned
  return (
    <span
      className="gl-wrap"
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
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
export function GlossaryText({ text }: { text: string }) {
  const { glossary } = useContent()
  const segs = useMemo(() => segmentGlossary(text, glossary), [text, glossary])
  return (
    <>
      {segs.map((s, i) => 'term' in s ? <Term key={i} term={s.term}>{s.text}</Term> : <span key={i}>{s.text}</span>)}
    </>
  )
}
