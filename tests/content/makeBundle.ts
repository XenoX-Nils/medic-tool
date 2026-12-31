import type { ContentBundle, Entry, Question, Scenario, Source, Step } from '../../src/content/schema'

export interface Overrides {
  script?: 'are' | 'sky'
  entry?: Partial<Entry>
  sources?: Source[]
  question?: Partial<Question>
  scenario?: Partial<Scenario>
  steps?: number
}

export const src = (id: string, typ: Source['typ'] = 'doku'): Source => ({
  id, typ, titel: `Quelle ${id}`, url: `https://example.org/${id}`,
})

export function makeSteps(n: number): Step[] {
  return Array.from({ length: n }, (_, i): Step => ({
    kind: 'decision',
    frage: `Frage ${i}`,
    optionen: [
      { id: 'a', text: 'A', richtig: true, feedback: 'Gut' },
      { id: 'b', text: 'B', richtig: false, feedback: 'Schlecht' },
    ],
  }))
}

export function makeBundle(o: Overrides = {}): ContentBundle {
  const script = o.script ?? 'are'
  const entry: Entry = {
    id: 'e1', script, category: 'verletzung', titel: 'Schusswunde', kurz: 'kurz', text: 'text',
    sources: ['s1'], status: 'verifiziert', scriptVersion: '1.0', ...o.entry,
  }
  const question: Question = {
    id: 'q1', script, thema: 'verletzung', frage: 'Was?',
    optionen: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }],
    richtig: ['a'], erklaerung: 'Darum', entryRefs: ['e1'], ...o.question,
  }
  const scenario: Scenario = {
    id: 'sc1', script, titel: 'Unfall', lage: 'Lage',
    startVitals: { puls: 80, sys: 120, dia: 80, spo2: 98, bewusstsein: 'wach' },
    schritte: makeSteps(o.steps ?? 4), entryRefs: ['e1'], ...o.scenario,
  }
  return {
    script,
    entries: [entry],
    glossary: [],
    questions: [question],
    scenarios: [scenario],
    sources: o.sources ?? [src('s1')],
    gaps: [],
  }
}
