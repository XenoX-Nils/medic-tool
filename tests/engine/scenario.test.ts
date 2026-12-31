import { describe, it, expect } from 'vitest'
import { start, choose, examine, clampVitals, aktuellerSchritt } from '../../src/engine/scenario'
import { loadBundle } from '../../src/content/load'
import type { Scenario, Vitals } from '../../src/content/schema'

const V: Vitals = { puls: 80, sys: 120, dia: 80, spo2: 97, bewusstsein: 'wach' }

const sc = (over: Partial<Scenario> = {}): Scenario => ({
  id: 's', script: 'sky', titel: 't', lage: 'l', startVitals: V, entryRefs: [],
  schritte: [
    {
      kind: 'decision', frage: 'f1',
      optionen: [
        { id: 'a', text: 'A', richtig: false, feedback: 'falsch A', delta: { puls: 20, spo2: -5 } },
        { id: 'k', text: 'K', richtig: false, kritisch: true, feedback: 'kritisch', delta: { sys: -30, bewusstsein: 'schmerz' } },
        { id: 'r', text: 'R', richtig: true, feedback: 'ok', soImScript: 'so' },
      ],
    },
    {
      kind: 'examine', frage: 'f2',
      befunde: [{ part: 'kopf', entryRef: 'e1' }, { part: 'arm-links', entryRef: 'e2' }],
    },
    {
      kind: 'treat', frage: 'f3', part: 'torso',
      optionen: [
        { id: 't1', entryRef: 'x', richtig: true, feedback: 'gut', soImScript: 'script' },
        { id: 't2', entryRef: 'y', richtig: false, feedback: 'schlecht', soImScript: 'script2' },
      ],
    },
  ],
  ...over,
})

describe('Szenario-Engine', () => {
  it('start: Anfangszustand', () => {
    const st = start(sc())
    expect(st).toMatchObject({ schritt: 0, fehler: 0, kritischeFehler: 0, fertig: false, vitals: V })
    expect(st.geloest.size).toBe(0)
    expect(aktuellerSchritt(st)?.kind).toBe('decision')
  })
  it('richtige Wahl geht zum nächsten Schritt', () => {
    const st = choose(start(sc()), 'r')
    expect(st.schritt).toBe(1)
    expect(st.fehler).toBe(0)
    expect(st.letztesFeedback).toEqual({ richtig: true, text: 'ok', soImScript: 'so' })
    expect(aktuellerSchritt(st)?.kind).toBe('examine')
  })
  it('falsche Wahl: fehler+1, delta angewendet, Schritt bleibt', () => {
    const st = choose(start(sc()), 'a')
    expect(st.schritt).toBe(0)
    expect(st.fehler).toBe(1)
    expect(st.kritischeFehler).toBe(0)
    expect(st.vitals).toEqual({ ...V, puls: 100, spo2: 92 })
    expect(st.letztesFeedback).toEqual({ richtig: false, text: 'falsch A', soImScript: undefined })
  })
  it('kritische falsche Wahl zählt kritischeFehler; bewusstsein ersetzt', () => {
    const st = choose(start(sc()), 'k')
    expect(st.fehler).toBe(1)
    expect(st.kritischeFehler).toBe(1)
    expect(st.vitals.sys).toBe(90)
    expect(st.vitals.bewusstsein).toBe('schmerz')
  })
  it('Vitalwerte werden begrenzt (spo2 nie < 0 oder > 100)', () => {
    const s = sc({ startVitals: { ...V, spo2: 3 } })
    expect(choose(start(s), 'a').vitals.spo2).toBe(0)
    expect(clampVitals({ ...V, spo2: 130, puls: 999, sys: -4, dia: 500 })).toEqual({ ...V, spo2: 100, puls: 250, sys: 0, dia: 200 })
    expect(clampVitals({ ...V, blutzucker: 5 }).blutzucker).toBe(20)
    expect(clampVitals({ ...V, blutzucker: 900 }).blutzucker).toBe(600)
  })
  it('optionale Felder bleiben fehlend und werden nicht aus dem Delta erzeugt', () => {
    const { spo2: _s, ...ohne } = V
    void _s
    expect(clampVitals(ohne)).toEqual(ohne)
    expect('spo2' in clampVitals(ohne)).toBe(false)
    const st = choose(start(sc({ startVitals: ohne })), 'a')
    expect('spo2' in st.vitals).toBe(false)
    expect(st.vitals).toEqual({ ...ohne, puls: 100 })
  })
  it('examine: Schritt erst fertig, wenn alle Befunde gefunden', () => {
    let st = choose(start(sc()), 'r')
    st = examine(st, 'kopf')
    expect(st.schritt).toBe(1)
    expect([...st.geloest]).toEqual(['kopf'])
    expect(st.letztesFeedback?.richtig).toBe(true)
    st = examine(st, 'torso')
    expect(st.fehler).toBe(0)
    expect(st.schritt).toBe(1)
    expect(st.letztesFeedback?.richtig).toBe(true)
    expect([...st.geloest]).toEqual(['kopf'])
    st = examine(st, 'arm-links')
    expect(st.schritt).toBe(2)
    expect(st.geloest.size).toBe(0)
  })
  it('letzter Schritt richtig → fertig: true', () => {
    let st = choose(start(sc()), 'r')
    st = examine(examine(st, 'kopf'), 'arm-links')
    st = choose(st, 't2')
    expect(st.fertig).toBe(false)
    expect(st.fehler).toBe(1)
    st = choose(st, 't1')
    expect(st.fertig).toBe(true)
  })
  it('choose auf fertigem Szenario ändert nichts', () => {
    let st = choose(start(sc({ schritte: [sc().schritte[2]] })), 't1')
    expect(st.fertig).toBe(true)
    expect(choose(st, 't2')).toEqual(st)
    expect(examine(st, 'kopf')).toEqual(st)
    expect(aktuellerSchritt(st)).toBeUndefined()
  })
  it('unbekannte Option / falscher Schritttyp sind No-ops', () => {
    const st = start(sc())
    expect(choose(st, 'zzz')).toEqual(st)
    expect(examine(st, 'kopf')).toEqual(st)
    const ex = choose(st, 'r')
    expect(choose(ex, 'r')).toEqual(ex)
  })
  it('Eingabezustand wird nicht mutiert (auch das Set)', () => {
    const s0 = choose(start(sc()), 'r')
    const snap = JSON.stringify({ ...s0, geloest: [...s0.geloest] })
    const s1 = examine(s0, 'kopf')
    expect(s1).not.toBe(s0)
    expect(s1.geloest).not.toBe(s0.geloest)
    expect(s0.geloest.size).toBe(0)
    const s2 = choose(start(sc()), 'a')
    choose(s2, 'k')
    expect(JSON.stringify({ ...s0, geloest: [...s0.geloest] })).toBe(snap)
    expect(s2.vitals).toEqual({ ...V, puls: 100, spo2: 92 })
  })
})

describe('Szenario-Engine mit echten Bundles', () => {
  const lim = (v: Vitals) => {
    expect(v.puls).toBeGreaterThanOrEqual(0); expect(v.puls).toBeLessThanOrEqual(250)
    expect(v.sys).toBeGreaterThanOrEqual(0); expect(v.sys).toBeLessThanOrEqual(260)
    expect(v.dia).toBeGreaterThanOrEqual(0); expect(v.dia).toBeLessThanOrEqual(200)
    if (v.spo2 !== undefined) { expect(v.spo2).toBeGreaterThanOrEqual(0); expect(v.spo2).toBeLessThanOrEqual(100) }
    if (v.blutzucker !== undefined) { expect(v.blutzucker).toBeGreaterThanOrEqual(20); expect(v.blutzucker).toBeLessThanOrEqual(600) }
  }
  for (const id of ['are', 'sky'] as const) {
    for (const s of loadBundle(id).scenarios) {
      it(`${id}/${s.id}: erst alles falsch, dann richtig → fertig`, () => {
        let st = start(s)
        lim(st.vitals)
        let guard = 0
        while (!st.fertig && guard++ < 500) {
          const step = aktuellerSchritt(st)!
          if (step.kind === 'examine') {
            for (const b of step.befunde) st = examine(st, b.part)
          } else {
            for (const o of step.optionen.filter(o => !o.richtig)) { st = choose(st, o.id); lim(st.vitals) }
            const r = step.optionen.find(o => o.richtig)!
            st = choose(st, r.id)
          }
          lim(st.vitals)
        }
        expect(st.fertig).toBe(true)
      })
    }
  }
})
