import { describe, it, expect } from 'vitest'
import { segmentGlossary } from '../../src/engine/glossary'
import type { GlossaryTerm } from '../../src/content/schema'

const t = (id: string, begriff: string, aliase: string[] = []): GlossaryTerm => ({
  id, begriff, aliase, script: 'allgemein', erklaerung: 'x', sources: [], status: 'verifiziert',
})
const terms = [t('t', 'Tourniquet'), t('c', 'CPR'), t('cs', 'CPR-Schock'), t('a', 'Übelkeit', ['Nausea']), t('s', 'SpO₂')]
const marked = (txt: string) => segmentGlossary(txt, terms).filter(s => 'term' in s).map(s => s.text)

describe('segmentGlossary', () => {
  it('markiert „Tourniquet“ in „Lege ein tourniquet an“', () => {
    const seg = segmentGlossary('Lege ein tourniquet an', terms)
    expect(seg).toHaveLength(3)
    expect(seg[1]).toMatchObject({ text: 'tourniquet', term: { id: 't' } })
    expect(seg.map(s => s.text).join('')).toBe('Lege ein tourniquet an')
  })
  it('markiert keine Teilwörter (CPR in „CPRX“ nicht)', () => {
    expect(marked('CPRX und XCPR')).toEqual([])
    expect(marked('Starte CPR.')).toEqual(['CPR'])
  })
  it('längster Treffer zuerst', () => {
    expect(marked('CPR-Schock nötig')).toEqual(['CPR-Schock'])
  })
  it('Aliase und Umlaute als Wortgrenze', () => {
    expect(marked('Bei Nausea und Übelkeit')).toEqual(['Nausea', 'Übelkeit'])
    expect(marked('Unübelkeit')).toEqual([])
    expect(marked('der SpO₂-Wert')).toEqual(['SpO₂'])
    expect(marked('SpO₂3')).toEqual([])
  })
  it('ohne Begriffe: ein Segment', () => {
    expect(segmentGlossary('abc', [])).toEqual([{ text: 'abc' }])
  })
})
