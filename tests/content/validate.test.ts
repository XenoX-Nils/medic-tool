import { describe, it, expect } from 'vitest'
import { validateBundle } from '../../src/content/validate'
import { makeBundle, src } from './makeBundle'

const has = (errs: string[], re: RegExp) => expect(errs).toContainEqual(expect.stringMatching(re))

describe('validateBundle', () => {
  it('ok für gültiges Bundle', () => expect(validateBundle(makeBundle())).toEqual([]))

  it('Eintrag ohne Quelle', () =>
    has(validateBundle(makeBundle({ entry: { sources: [] } })), /keine Quelle/))

  it('verifiziert mit nur einer forum-Quelle ist Fehler', () =>
    has(validateBundle(makeBundle({ sources: [src('s1', 'forum')] })), /nicht als verifiziert belegbar/))

  it('verifiziert mit einer doku-Quelle ist ok', () =>
    expect(validateBundle(makeBundle({ sources: [src('s1', 'doku')] }))).toEqual([]))

  it('dieselbe Quell-ID doppelt zählt nicht als zwei Quellen', () => {
    const errs = validateBundle(makeBundle({ entry: { sources: ['s1', 's1'] }, sources: [src('s1', 'forum')] }))
    has(errs, /nicht als verifiziert belegbar/)
    has(errs, /doppelte Quelle/)
  })

  it('zwei Quellen mit gleicher URL zählen als eine', () => {
    const b = makeBundle({ entry: { sources: ['s1', 's2'] }, sources: [src('s1', 'forum'), { ...src('s2', 'forum'), url: src('s1').url }] })
    has(validateBundle(b), /nicht als verifiziert belegbar/)
  })

  it('leere Pflichtstrings und ungültige URL sind Schemafehler', () => {
    has(validateBundle(makeBundle({ entry: { scriptVersion: '' } })), /Schemafehler/)
    has(validateBundle(makeBundle({ entry: { titel: '' } })), /Schemafehler/)
    has(validateBundle(makeBundle({ question: { frage: '' } })), /Schemafehler/)
    has(validateBundle(makeBundle({ sources: [{ ...src('s1'), url: 'kein-link' }] })), /Schemafehler/)
    has(validateBundle(makeBundle({ sources: [{ ...src('s1'), url: '' }] })), /Schemafehler/)
  })

  it('verifiziert mit zwei forum-Quellen ist ok', () =>
    expect(validateBundle(makeBundle({
      entry: { sources: ['s1', 's2'] }, sources: [src('s1', 'forum'), src('s2', 'forum')],
    }))).toEqual([]))

  it('Frage referenziert nicht-verifizierten Eintrag', () =>
    has(validateBundle(makeBundle({ entry: { status: 'nicht-verifiziert' } })), /nicht verifiziert/))

  it('Frage ohne richtige Antwort', () =>
    has(validateBundle(makeBundle({ question: { richtig: [] } })), /richtige Antwort/))

  it('richtig-ID nicht in optionen', () =>
    has(validateBundle(makeBundle({ question: { richtig: ['zzz'] } })), /nicht in den Optionen/))

  it('unbekannte Quellen-Referenz', () =>
    has(validateBundle(makeBundle({ entry: { sources: ['s1', 'nope'] } })), /unbekannte Quelle/))

  it('unbekannte Eintrags-Referenz', () =>
    has(validateBundle(makeBundle({ question: { entryRefs: ['nope'] } })), /unbekannten Eintrag/))

  it('doppelte IDs', () => {
    const b = makeBundle()
    b.entries.push({ ...b.entries[0] })
    has(validateBundle(b), /doppelte ID/)
  })

  it.each([3, 9])('Szenario mit %i Schritten', (n) =>
    has(validateBundle(makeBundle({ steps: n })), /4–8 Schritte/))

  it('Inhalt eines anderen Scripts im Bundle', () =>
    has(validateBundle(makeBundle({ entry: { script: 'sky' } })), /falsches Script/))

  it('Glossar mit script allgemein ist erlaubt, anderes Script nicht', () => {
    const b = makeBundle()
    b.glossary.push({ id: 'g1', begriff: 'X', aliase: [], script: 'allgemein', erklaerung: 'e', sources: ['s1'], status: 'verifiziert' })
    expect(validateBundle(b)).toEqual([])
    b.glossary.push({ id: 'g2', begriff: 'Y', aliase: [], script: 'sky', erklaerung: 'e', sources: ['s1'], status: 'verifiziert' })
    has(validateBundle(b), /falsches Script/)
  })

  it('Schema-Verstoß wird gemeldet', () => {
    const b = makeBundle()
    ;(b.entries[0] as { category: string }).category = 'quatsch'
    expect(validateBundle(b).length).toBeGreaterThan(0)
  })

  it('Szenario referenziert nicht-verifizierten Eintrag in Schritt', () => {
    const b = makeBundle({ entry: { status: 'nicht-verifiziert' }, question: { entryRefs: [] }, scenario: { entryRefs: [] } })
    b.scenarios[0].schritte[0] = { kind: 'examine', frage: 'f', befunde: [{ part: 'kopf', entryRef: 'e1' }] }
    has(validateBundle(b), /nicht verifiziert/)
  })

  describe('release', () => {
    it('< 5 Szenarien oder < 40 Fragen ist Fehler', () => {
      const errs = validateBundle(makeBundle(), { release: true })
      has(errs, /mindestens 5 Szenarien/)
      has(errs, /mindestens 40 Fragen/)
    })
    it('ohne release kein Fehler', () =>
      expect(validateBundle(makeBundle())).toEqual([]))
    it('genug Inhalt ist ok', () => {
      const b = makeBundle()
      for (let i = 2; i <= 40; i++) b.questions.push({ ...b.questions[0], id: `q${i}` })
      for (let i = 2; i <= 5; i++) b.scenarios.push({ ...b.scenarios[0], id: `sc${i}` })
      expect(validateBundle(b, { release: true })).toEqual([])
    })
  })
})
