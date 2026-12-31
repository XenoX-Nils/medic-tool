import { useContent } from '../app/settings'
import type { Source } from '../content/schema'

const TYP: Record<Source['typ'], string> = { doku: 'DOKU', forum: 'FORUM', shop: 'SHOP', video: 'VIDEO', guide: 'GUIDE' }

/** Quellen eines Eintrags/Begriffs (Ids werden gegen das aktive Bundle aufgelöst). */
export function SourceList({ ids, label = 'Quellen' }: { ids: string[]; label?: string }) {
  const { sources } = useContent()
  const list = ids.map(id => sources.find(s => s.id === id)).filter((s): s is Source => !!s)
  if (list.length === 0) return null
  return (
    <span className="sources">
      <span className="label">{label}</span>
      <span className="src-list" role="list">
        {list.map(s => (
          <span role="listitem" className="src-item" key={s.id}>
            <span className="src">{TYP[s.typ]}</span>{' '}
            <a href={s.url} target="_blank" rel="noreferrer noopener">{s.titel}</a>
          </span>
        ))}
      </span>
    </span>
  )
}
