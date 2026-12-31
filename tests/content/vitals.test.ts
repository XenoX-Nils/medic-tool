import { describe, it, expect } from 'vitest'
import { validateBundle } from '../../src/content/validate'
import { ScenarioSchema, VitalDeltaSchema, type Scenario } from '../../src/content/schema'
import { makeBundle } from './makeBundle'

const withBz = (blutzucker: unknown): Scenario =>
  ({ ...makeBundle().scenarios[0], startVitals: { puls: 80, sys: 120, dia: 80, spo2: 98, bewusstsein: 'wach', blutzucker } }) as Scenario

describe('Vitalwert Blutzucker (optional)', () => {
  it('Szenario ohne blutzucker ist gültig', () => {
    expect(validateBundle(makeBundle())).toEqual([])
  })

  it('Szenario mit blutzucker ist gültig und behält den Wert', () => {
    const sc = withBz(45)
    expect(validateBundle(makeBundle({ scenario: sc }))).toEqual([])
    expect(ScenarioSchema.parse(sc).startVitals.blutzucker).toBe(45)
  })

  it('blutzucker muss eine Zahl sein', () => {
    expect(validateBundle(makeBundle({ scenario: withBz('niedrig') }))).toContainEqual(expect.stringMatching(/Schemafehler/))
  })

  it('Delta akzeptiert blutzucker', () => {
    expect(VitalDeltaSchema.parse({ blutzucker: -5 })).toEqual({ blutzucker: -5 })
  })
})

describe('Vitalwert SpO₂ (optional, ARE kennt keinen)', () => {
  const ohneSpo2 = (): Scenario => {
    const { spo2: _spo2, ...rest } = makeBundle().scenarios[0].startVitals
    return { ...makeBundle().scenarios[0], startVitals: rest } as Scenario
  }

  it('Szenario ohne spo2 ist gültig', () => {
    const sc = ohneSpo2()
    expect(validateBundle(makeBundle({ scenario: sc }))).toEqual([])
    expect(ScenarioSchema.parse(sc).startVitals.spo2).toBeUndefined()
  })

  it('spo2 muss eine Zahl sein, wenn gesetzt', () => {
    const sc = { ...makeBundle().scenarios[0], startVitals: { ...makeBundle().scenarios[0].startVitals, spo2: 'hoch' } } as unknown as Scenario
    expect(validateBundle(makeBundle({ scenario: sc }))).toContainEqual(expect.stringMatching(/Schemafehler/))
  })
})

import { loadBundle } from '../../src/content/load'
import { glucoseStatus } from '../../src/components/VitalsMonitor'
describe('Sky-Monitor zeigt Blutzucker', () => {
  it('sky-s-durst hat einen normalen Blutzucker, damit Unterzuckerung ausgeschlossen werden kann', () => {
    const s = loadBundle('sky').scenarios.find(x => x.id === 'sky-s-durst')!
    expect(s.startVitals.blutzucker).toBeDefined()
    expect(glucoseStatus(s.startVitals.blutzucker!)).toBe('ok')
  })
})
