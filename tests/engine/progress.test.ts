import { describe, it, expect, beforeEach } from 'vitest'
import { memoryStore, type KeyValueStore } from '../../src/engine/storage'
import {
  DEFAULT_SETTINGS, loadSettings, saveSettings, loadProgress, recordScenario, recordTest, resetProgress,
} from '../../src/engine/progress'

let st: KeyValueStore
beforeEach(() => { st = memoryStore() })

describe('Fortschritt', () => {
  it('Fortschritt ist pro Script getrennt', async () => {
    await recordScenario(st, 'sky', 's1', 0)
    expect((await loadProgress(st, 'are')).szenarien).toEqual({})
    expect((await loadProgress(st, 'sky')).szenarien).toEqual({ s1: { abgeschlossen: true, besteFehler: 0 } })
  })
  it('besteFehler behält das Minimum', async () => {
    await recordScenario(st, 'are', 's1', 3)
    await recordScenario(st, 'are', 's1', 1)
    await recordScenario(st, 'are', 's1', 2)
    expect((await loadProgress(st, 'are')).szenarien.s1.besteFehler).toBe(1)
  })
  it('recordTest hängt Ergebnisse an', async () => {
    const r = { datum: '2026-12-31', thema: null, prozent: 87, bestanden: true }
    await recordTest(st, 'sky', r)
    await recordTest(st, 'sky', { ...r, thema: 'item' as const, prozent: 50, bestanden: false })
    const p = await loadProgress(st, 'sky')
    expect(p.tests).toHaveLength(2)
    expect(p.tests[1].thema).toBe('item')
  })
  it('resetProgress ohne Script löscht beide, mit Script nur eines', async () => {
    await recordScenario(st, 'are', 'a', 0)
    await recordScenario(st, 'sky', 'b', 0)
    await resetProgress(st, 'are')
    expect((await loadProgress(st, 'are')).szenarien).toEqual({})
    expect(Object.keys((await loadProgress(st, 'sky')).szenarien)).toEqual(['b'])
    await recordScenario(st, 'are', 'a', 0)
    await resetProgress(st)
    expect((await loadProgress(st, 'are')).szenarien).toEqual({})
    expect((await loadProgress(st, 'sky')).szenarien).toEqual({})
  })
  it('beschädigte Daten → leerer Fortschritt / Default-Settings, kein Throw', async () => {
    await st.set('settings', 'kaputt')
    expect(await loadSettings(st)).toEqual(DEFAULT_SETTINGS)
    await st.set('progress.are', { szenarien: 5, tests: 'x' })
    expect(await loadProgress(st, 'are')).toEqual({ szenarien: {}, tests: [] })
    await st.set('progress.sky', 'kaputt')
    expect(await loadProgress(st, 'sky')).toEqual({ szenarien: {}, tests: [] })
    await recordScenario(st, 'sky', 'x', 1)
    expect((await loadProgress(st, 'sky')).szenarien.x.besteFehler).toBe(1)
  })
  it('Settings: Roundtrip und Teil-Daten werden mit Defaults aufgefüllt', async () => {
    expect(await loadSettings(st)).toEqual(DEFAULT_SETTINGS)
    await saveSettings(st, { script: 'sky', hotkey: 'Alt+X', alwaysOnTop: true, autoUpdate: false })
    expect(await loadSettings(st)).toEqual({ script: 'sky', hotkey: 'Alt+X', alwaysOnTop: true, autoUpdate: false })
    await st.set('settings', { script: 'sky' })
    expect(await loadSettings(st)).toEqual({ ...DEFAULT_SETTINGS, script: 'sky' })
    await st.set('settings', { script: 'xyz' })
    expect(await loadSettings(st)).toEqual(DEFAULT_SETTINGS)
  })
})

describe('Standard-Hotkey', () => {
  it('ist Strg+Alt+M (Strg+Umschalt+M ist oft von Teams belegt)', () => {
    expect(DEFAULT_SETTINGS.hotkey).toBe('CommandOrControl+Alt+M')
  })
})

describe('Settings.autoUpdate', () => {
  it('alte Einstellungen ohne autoUpdate laden mit Standard true', async () => {
    const st = memoryStore()
    await st.set('settings', { script: 'sky', hotkey: 'Alt+X', alwaysOnTop: true })
    expect(await loadSettings(st)).toEqual({ script: 'sky', hotkey: 'Alt+X', alwaysOnTop: true, autoUpdate: true })
  })
  it('gespeichertes autoUpdate:false bleibt erhalten', async () => {
    const st = memoryStore()
    await saveSettings(st, { script: null, hotkey: 'Alt+X', alwaysOnTop: false, autoUpdate: false })
    expect((await loadSettings(st)).autoUpdate).toBe(false)
  })
})

import { topicProgress } from '../../src/engine/progress'
describe('Testverlauf und Fortschritt je Thema', () => {
  const base = { datum: '2026-12-31T10:00:00.000Z', thema: null, prozent: 70, bestanden: false }
  it('alte Ergebnisse ohne themen laden weiterhin', async () => {
    await st.set('progress.are', { szenarien: {}, tests: [base] })
    const p = await loadProgress(st, 'are')
    expect(p.tests).toHaveLength(1)
    expect(p.tests[0].themen).toBeUndefined()
  })
  it('recordTest speichert Themenergebnisse und der Verlauf bleibt chronologisch', async () => {
    await recordTest(st, 'sky', { ...base, themen: [{ thema: 'item', richtig: 3, gesamt: 4 }] })
    await recordTest(st, 'sky', { ...base, prozent: 90, bestanden: true })
    const p = await loadProgress(st, 'sky')
    expect(p.tests.map(t => t.prozent)).toEqual([70, 90])
    expect(p.tests[0].themen).toEqual([{ thema: 'item', richtig: 3, gesamt: 4 }])
  })
  it('topicProgress: letzter Test je Thema, Altdaten nur bei Einzelthema, sonst null', () => {
    const tests = [
      { ...base, themen: [{ thema: 'item' as const, richtig: 1, gesamt: 4 }, { thema: 'befehl' as const, richtig: 2, gesamt: 2 }] },
      { ...base, thema: 'verletzung' as const, prozent: 60 },
      { ...base, themen: [{ thema: 'item' as const, richtig: 3, gesamt: 4 }] },
      { ...base, thema: null, prozent: 99 },
    ]
    const r = topicProgress(tests, ['item', 'befehl', 'verletzung', 'vitalwert'])
    expect(r).toEqual([
      { thema: 'item', prozent: 75, richtig: 3, gesamt: 4 },
      { thema: 'befehl', prozent: 100, richtig: 2, gesamt: 2 },
      { thema: 'verletzung', prozent: 60 },
      { thema: 'vitalwert', prozent: null },
    ])
  })
})
