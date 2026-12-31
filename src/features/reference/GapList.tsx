import { useContent } from '../../app/settings'

export function GapList() {
  const { gaps } = useContent()
  if (gaps.length === 0) return null
  return (
    <section className="panel stack" aria-labelledby="gaps-h">
      <h2 id="gaps-h">Noch nicht abgedeckt</h2>
      <p className="small muted">Hier fehlen Angaben in den öffentlichen Quellen. Wir raten nichts.</p>
      <dl className="gaps">
        {gaps.map(g => (
          <div key={g.thema} className="gapf gap-item"><dt>{g.thema}</dt><dd>{g.grund}</dd></div>
        ))}
      </dl>
    </section>
  )
}
