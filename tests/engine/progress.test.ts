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
