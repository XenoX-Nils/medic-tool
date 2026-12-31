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
