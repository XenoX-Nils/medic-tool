import type { Entry } from '../../content/schema'
import { SCRIPT_META } from '../../app/scriptMeta'
import { GlossaryText } from '../../components/GlossaryText'
import { ServerHint } from '../../components/ServerHint'
import { SourceList } from '../../components/SourceList'

export const CATEGORY_LABEL: Record<Entry['category'], string> = {
  verletzung: 'Verletzung', behandlung: 'Behandlung', medikament: 'Medikament', item: 'Item', vitalwert: 'Vitalwert', befehl: 'Befehl',
}
export const GAP_TEXT = 'noch nicht abgedeckt'

export const MED_FIELDS = [
  ['wirkung', 'Wirkung', true],
  ['vitalEffekte', 'Vitalwirkung', false],
  ['einsatz', 'Einsatz', false],
  ['dosierung', 'Dosierung', false],
  ['ueberdosis', 'Überdosis', false],
  ['anwendung', 'Anwendung', false],
] as const

export function MedField({ label, value, wide, mono }: { label: string; value: string; wide?: boolean; mono?: boolean }) {
  const gap = value.trim().toLowerCase() === GAP_TEXT
  return (
    <div className={`fld${gap ? ' gapf' : ''}${wide ? ' wide' : ''}`}>
      <span className="label">{label}</span>
      <p className={mono && !gap ? 'mono item-name' : undefined}>{gap || mono ? value : <GlossaryText text={value} />}</p>
    </div>
  )
}

export function StatusMarker({ entry }: { entry: Entry }) {
  const tag = SCRIPT_META[entry.script].tag
  return entry.status === 'verifiziert'
    ? <span className="mono status ok">● verifiziert · {tag} {entry.scriptVersion}</span>
    : <span className="mono status unverified">▲ nicht verifiziert · {tag} {entry.scriptVersion}</span>
}

export function EntryDetail({ entry }: { entry: Entry }) {
  const m = entry.medikament
  const hasGap = m && Object.values(m).some(v => v.trim().toLowerCase() === GAP_TEXT)
  return (
    <article className="panel entry" aria-labelledby={`h-${entry.id}`}>
      <div className="row-between">
        <span className="label">{CATEGORY_LABEL[entry.category]}</span>
        <StatusMarker entry={entry} />
      </div>
      <h1 id={`h-${entry.id}`} className="entry-title">{entry.titel}</h1>
      <p className="entry-kurz"><GlossaryText text={entry.kurz} /></p>
      <p className="entry-text"><GlossaryText text={entry.text} /></p>
      {m && (
        <>
          <div className="grid2 fields">
            <MedField label="Wirkung" value={m.wirkung} wide />
            {MED_FIELDS.slice(1).map(([k, l]) => <MedField key={k} label={l} value={m[k]} />)}
            <MedField label="Item-Name" value={m.itemName} mono />
          </div>
          {hasGap && (
            <p className="note small">„{GAP_TEXT}“ heißt: Die öffentliche Doku nennt diesen Wert nicht. Wir raten nichts.</p>
          )}
        </>
      )}
      <ServerHint />
      <SourceList ids={entry.sources} />
    </article>
  )
}
