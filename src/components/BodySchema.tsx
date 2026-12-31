import type { BodyPart } from '../content/schema'

export const BODY_LABEL: Record<BodyPart, string> = {
  kopf: 'Kopf', torso: 'Torso', 'arm-links': 'Arm links', 'arm-rechts': 'Arm rechts', 'bein-links': 'Bein links', 'bein-rechts': 'Bein rechts',
}
const ORDER: BodyPart[] = ['kopf', 'torso', 'arm-links', 'arm-rechts', 'bein-links', 'bein-rechts']

// Ansicht von vorn: die Patientenseite „rechts“ liegt links im Bild (R/L-Beschriftung wie im Design).
const SHAPES: Record<BodyPart, { kind: 'circle' | 'rect'; x: number; y: number; w?: number; h?: number; r: number; mx: number; my: number }> = {
  kopf: { kind: 'circle', x: 100, y: 36, r: 26, mx: 100, my: 36 },
  torso: { kind: 'rect', x: 62, y: 70, w: 76, h: 128, r: 18, mx: 100, my: 134 },
  'arm-rechts': { kind: 'rect', x: 30, y: 76, w: 26, h: 124, r: 12, mx: 43, my: 138 },
  'arm-links': { kind: 'rect', x: 144, y: 76, w: 26, h: 124, r: 12, mx: 157, my: 138 },
  'bein-rechts': { kind: 'rect', x: 64, y: 206, w: 32, h: 156, r: 14, mx: 80, my: 284 },
  'bein-links': { kind: 'rect', x: 104, y: 206, w: 32, h: 156, r: 14, mx: 120, my: 284 },
}

interface Props { highlighted?: BodyPart[]; onSelect?(p: BodyPart): void }

export function BodySchema({ highlighted = [], onSelect }: Props) {
  const on = (p: BodyPart) => highlighted.includes(p)
  const desc = highlighted.length ? `markiert: ${highlighted.map(p => BODY_LABEL[p]).join(', ')}` : 'nichts markiert'
  return (
    <div className="bodyschema">
      <svg viewBox="0 0 200 370" width="190" height="352" role="img" aria-label={`Körperschema von vorn, ${desc}`}>
        {ORDER.map(p => {
          const s = SHAPES[p]
          const common = {
            fill: on(p) ? 'var(--crit-fill)' : 'var(--bg-body-part)',
            stroke: on(p) ? 'var(--crit)' : 'var(--line-strong)',
            strokeWidth: on(p) ? 2.5 : 2,
            style: onSelect ? { cursor: 'pointer' } : undefined,
            onClick: onSelect ? () => onSelect(p) : undefined,
            'data-part': p,
          }
          return s.kind === 'circle'
            ? <circle key={p} cx={s.x} cy={s.y} r={s.r} {...common} />
            : <rect key={p} x={s.x} y={s.y} width={s.w} height={s.h} rx={s.r} {...common} />
        })}
        {/* Markierung zusätzlich zur Farbe: gefüllter Punkt mit Ring */}
        {ORDER.filter(on).map(p => (
          <g key={`m-${p}`} pointerEvents="none">
            <circle cx={SHAPES[p].mx} cy={SHAPES[p].my} r="7" fill="var(--crit)" />
            <circle cx={SHAPES[p].mx} cy={SHAPES[p].my} r="14" fill="none" stroke="var(--crit)" strokeOpacity=".45" strokeWidth="2" />
          </g>
        ))}
        <text x="8" y="366" fill="var(--text-muted)" fontFamily="var(--font-mono)" fontSize="11">R</text>
        <text x="184" y="366" fill="var(--text-muted)" fontFamily="var(--font-mono)" fontSize="11">L</text>
      </svg>
      <div className="parts">
        {ORDER.map(p => (
          <button key={p} type="button" className={`part${on(p) ? ' on' : ''}`} aria-pressed={on(p)} onClick={() => onSelect?.(p)}>
            {on(p) && <span aria-hidden="true">● </span>}{BODY_LABEL[p]}
          </button>
        ))}
      </div>
    </div>
  )
}
