import { describe, it, expect } from 'vitest'
import { normalize, searchEntries } from '../../src/engine/search'
import type { Entry, GlossaryTerm } from '../../src/content/schema'

const e = (id: string, titel: string, o: Partial<Entry> = {}): Entry => ({
  id, script: 'sky', category: 'vitalwert', titel, kurz: '', text: '', sources: [], status: 'verifiziert', scriptVersion: '1', ...o,
})
const entries = [
  e('spo2', 'SpO₂ (Sauerstoffsättigung)'),
  e('uebel', 'Übelkeit', { category: 'verletzung' }),
  e('morphin', 'Morphin', { category: 'medikament', kurz: 'Starkes Analgetikum' }),
  e('verband', 'Verband', { category: 'item' }),
]
const terms: GlossaryTerm[] = [
  { id: 'g1', begriff: 'Analgetikum', aliase: ['Schmerzmittel'], script: 'allgemein', erklaerung: 'x', sources: [], status: 'verifiziert' },
]

describe('normalize', () => {
  it('Kleinschreibung, Subscript, Umlaute, Diakritika', () => {
    expect(normalize('SpO₂')).toBe('spo2')
    expect(normalize('Übelkeit Straße Größe')).toBe('uebelkeit strasse groesse')
    expect(normalize('Café')).toBe('cafe')
  })
})

describe('searchEntries', () => {
  it('„spo2“ findet Eintrag „SpO₂“', () => {
    expect(searchEntries(entries, terms, 'spo2').map(x => x.id)).toContain('spo2')
  })
  it('„Schmerzmittel“ findet Medikament über Glossar-Alias', () => {
    expect(searchEntries(entries, terms, 'Schmerzmittel').map(x => x.id)).toContain('morphin')
  })
  it('„Uebelkeit“ findet „Übelkeit“', () => {
    expect(searchEntries(entries, terms, 'Uebelkeit').map(x => x.id)).toContain('uebel')
  })
  it('Kategorie-Filter medikament liefert nur Medikamente', () => {
    const r = searchEntries(entries, terms, '', 'medikament')
    expect(r.map(x => x.id)).toEqual(['morphin'])
    expect(searchEntries(entries, terms, 'verband', 'medikament')).toEqual([])
  })
  it('leere Suche liefert alle Einträge', () => {
    expect(searchEntries(entries, terms, '  ')).toHaveLength(4)
  })
})

import { loadBundle } from '../../src/content/load'
describe('Suche mit echten Inhalten', () => {
  const are = loadBundle('are')
  const q = (s: string) => searchEntries(are.entries, are.glossary, s).map(x => x.id)
  it('ARE „Röntgen“ liefert keine Treffer', () => { expect(q('Röntgen')).toEqual([]) })
  it('ARE „Blutdruck“ zieht keine Alias-Rauschtreffer', () => {
    const hits = searchEntries(are.entries, are.glossary, 'Blutdruck')
    for (const x of hits) {
      if (/blutdruck/i.test(`${x.titel} ${x.kurz} ${x.text}`)) continue
      expect(x.id).not.toMatch(/crush|triage|fentanyl|morphin/)
    }
  })
  it('Varianten: Abbinder, tourniquet, Reanimation, Schmerzmittel', () => {
    expect(q('Abbinder')).toContain('are-beh-tourniquet')
    expect(q('tourniquet')).toContain('are-beh-tourniquet')
    expect(q('Reanimation').length).toBeGreaterThan(0)
    expect(q('CPR').length).toBeGreaterThan(0)
    expect(q('Schmerzmittel').length).toBeGreaterThan(0)
  })
})
