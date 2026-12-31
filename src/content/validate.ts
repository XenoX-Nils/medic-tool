import { ContentBundleSchema, type ContentBundle, type Source, type Status } from './schema'

export interface ValidateOptions {
  release?: boolean
}

export const RELEASE_MIN_SCENARIOS = 5
export const RELEASE_MIN_QUESTIONS = 40

/** Liefert deutsche Fehlermeldungen; leere Liste = gültig. */
export function validateBundle(b: ContentBundle, opts: ValidateOptions = {}): string[] {
  const parsed = ContentBundleSchema.safeParse(b)
  if (!parsed.success) {
    return parsed.error.issues.map((i) => `Schemafehler bei ${i.path.join('.') || 'Bundle'}: ${i.message}`)
  }

  const errors: string[] = []
  const sourceById = new Map<string, Source>(b.sources.map((s) => [s.id, s]))
  const entryById = new Map(b.entries.map((e) => [e.id, e]))

  const checkDuplicates = (label: string, ids: string[]) => {
    const seen = new Set<string>()
    for (const id of ids) {
      if (seen.has(id)) errors.push(`${label}: doppelte ID "${id}"`)
      seen.add(id)
    }
  }
  checkDuplicates('Quellen', b.sources.map((s) => s.id))
  checkDuplicates('Einträge', b.entries.map((e) => e.id))
  checkDuplicates('Glossar', b.glossary.map((g) => g.id))
  checkDuplicates('Fragen', b.questions.map((q) => q.id))
  checkDuplicates('Szenarien', b.scenarios.map((s) => s.id))

  const checkSources = (label: string, sources: string[], status: Status) => {
    if (sources.length === 0) {
      errors.push(`${label}: keine Quelle angegeben`)
      return
    }
    const distinct = [...new Set(sources)]
    if (distinct.length !== sources.length) errors.push(`${label}: doppelte Quelle in der Quellenliste`)
    for (const id of distinct) {
      if (!sourceById.has(id)) errors.push(`${label}: unbekannte Quelle "${id}"`)
    }
    if (status === 'verifiziert') {
      const resolved = distinct.map((id) => sourceById.get(id)).filter((s): s is Source => !!s)
      const distinctUrls = new Set(resolved.map((s) => s.url))
      const ok = resolved.some((s) => s.typ === 'doku') || distinctUrls.size >= 2
      if (!ok) errors.push(`${label}: nicht als verifiziert belegbar (braucht eine doku-Quelle oder mindestens 2 Quellen)`)
    }
  }

  const checkEntryRef = (label: string, ref: string) => {
    const e = entryById.get(ref)
    if (!e) errors.push(`${label}: verweist auf unbekannten Eintrag "${ref}"`)
    else if (e.status !== 'verifiziert') errors.push(`${label}: Eintrag "${ref}" ist nicht verifiziert`)
  }

  const wrongScript = (label: string, script: string, allowAllgemein = false) => {
    if (script !== b.script && !(allowAllgemein && script === 'allgemein')) {
      errors.push(`${label}: falsches Script "${script}" im Bundle "${b.script}"`)
    }
  }

  for (const e of b.entries) {
    const l = `Eintrag "${e.id}"`
    wrongScript(l, e.script)
    checkSources(l, e.sources, e.status)
  }

  for (const g of b.glossary) {
    const l = `Glossar "${g.id}"`
    wrongScript(l, g.script, true)
    checkSources(l, g.sources, g.status)
  }

  for (const q of b.questions) {
    const l = `Frage "${q.id}"`
    wrongScript(l, q.script)
    if (q.richtig.length === 0) errors.push(`${l}: keine richtige Antwort angegeben`)
    const optIds = new Set(q.optionen.map((o) => o.id))
    for (const r of q.richtig) {
      if (!optIds.has(r)) errors.push(`${l}: richtige Antwort "${r}" nicht in den Optionen`)
    }
    q.entryRefs.forEach((r) => checkEntryRef(l, r))
  }

  for (const s of b.scenarios) {
    const l = `Szenario "${s.id}"`
    wrongScript(l, s.script)
    if (s.schritte.length < 4 || s.schritte.length > 8) {
      errors.push(`${l}: hat ${s.schritte.length} Schritte, erlaubt sind 4–8 Schritte`)
    }
    s.entryRefs.forEach((r) => checkEntryRef(l, r))
    s.schritte.forEach((step, i) => {
      const sl = `${l}, Schritt ${i + 1}`
      if (step.kind === 'examine') step.befunde.forEach((f) => checkEntryRef(sl, f.entryRef))
      else if (step.kind === 'treat') step.optionen.forEach((o) => checkEntryRef(sl, o.entryRef))
    })
  }

  if (opts.release) {
    if (b.scenarios.length < RELEASE_MIN_SCENARIOS) {
      errors.push(`Release (${b.script}): mindestens ${RELEASE_MIN_SCENARIOS} Szenarien nötig, vorhanden ${b.scenarios.length}`)
    }
    if (b.questions.length < RELEASE_MIN_QUESTIONS) {
      errors.push(`Release (${b.script}): mindestens ${RELEASE_MIN_QUESTIONS} Fragen nötig, vorhanden ${b.questions.length}`)
    }
  }

  return errors
}
