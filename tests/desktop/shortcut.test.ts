import { describe, it, expect } from 'vitest'
import { changeHotkey, captureAccelerator, validateAccelerator, type ShortcutApi } from '../../src/desktop/shortcut'
import { toggleWindow, type WindowApi } from '../../src/desktop/window'

function fakeApi(opts: { failRegister?: (a: string) => boolean; failUnregister?: boolean } = {}) {
  const active = new Set<string>()
  const log: string[] = []
  const api: ShortcutApi = {
    async register(a) {
      log.push(`register ${a}`)
      if (opts.failRegister?.(a)) throw new Error('belegt')
      active.add(a)
    },
    async unregister(a) {
      log.push(`unregister ${a}`)
      if (opts.failUnregister) throw new Error('nicht registriert')
      active.delete(a)
    },
  }
  return { api, active, log }
}
const OLD = 'CommandOrControl+Shift+M'

describe('changeHotkey', () => {
  it('neue Kombination wird registriert, alte abgemeldet', async () => {
    const f = fakeApi(); f.active.add(OLD)
    expect(await changeHotkey(f.api, OLD, 'Alt+F2', () => {})).toEqual({ ok: true })
    expect([...f.active]).toEqual(['Alt+F2'])
  })
  it('register wirft → belegt, alte bleibt registriert', async () => {
    const f = fakeApi({ failRegister: a => a === 'Alt+F2' }); f.active.add(OLD)
    expect(await changeHotkey(f.api, OLD, 'Alt+F2', () => {})).toEqual({ ok: false, grund: 'belegt', altAktiv: true })
    expect([...f.active]).toEqual([OLD])
  })
  it('auch wenn das Wiederanmelden der alten wirft: belegt, kein Absturz', async () => {
    const f = fakeApi({ failRegister: () => true }); f.active.add(OLD)
    await expect(changeHotkey(f.api, OLD, 'Alt+F2', () => {})).resolves.toEqual({ ok: false, grund: 'belegt', altAktiv: false })
  })
  it('wenn Abmelden der alten wirft, wird trotzdem die neue versucht', async () => {
    const f = fakeApi({ failUnregister: true })
    expect(await changeHotkey(f.api, OLD, 'Alt+F2', () => {})).toEqual({ ok: true })
  })
  it.each(['', '   ', 'M', 'Shift', 'Ctrl+Shift', 'Ctrl+A+B', 'Ctrl+', 'Ctrl+Foo', 'Ctrl+Plus', 'Ctrl+Meta+A', 'Ctrl+AltGr+A', 'Ctrl+A+Shift'])('„%s“ → ungueltig, nichts geändert', async bad => {
    const f = fakeApi(); f.active.add(OLD)
    expect(await changeHotkey(f.api, OLD, bad, () => {})).toEqual({ ok: false, grund: 'ungueltig' })
    expect(f.log).toEqual([])
    expect([...f.active]).toEqual([OLD])
  })
  it('alt null: nichts abmelden, bei Fehler nichts wieder anmelden', async () => {
    const f = fakeApi({ failRegister: () => true })
    expect(await changeHotkey(f.api, null, 'Alt+F2', () => {})).toEqual({ ok: false, grund: 'belegt', altAktiv: false })
    expect(f.log).toEqual(['register Alt+F2'])
  })
  it('altRegistriert:false (für die Aufnahme abgemeldet): kein erneutes Abmelden, bei Fehler und bei ungueltig wieder anmelden', async () => {
    const f = fakeApi({ failRegister: a => a === 'Alt+F2' })
    expect(await changeHotkey(f.api, OLD, 'Alt+F2', () => {}, { altRegistriert: false })).toEqual({ ok: false, grund: 'belegt', altAktiv: true })
    expect(f.log).toEqual(['register Alt+F2', `register ${OLD}`])
    const g = fakeApi()
    expect(await changeHotkey(g.api, OLD, 'K', () => {}, { altRegistriert: false })).toEqual({ ok: false, grund: 'ungueltig' })
    expect(g.log).toEqual([`register ${OLD}`])
  })
  it('der Callback wird an register übergeben', async () => {
    let got: (() => void) | undefined
    const api: ShortcutApi = { register: async (_a, cb) => { got = cb }, unregister: async () => {} }
    const cb = () => {}
    await changeHotkey(api, OLD, 'Alt+F2', cb)
    expect(got).toBe(cb)
  })
})

describe('validateAccelerator / captureAccelerator', () => {
  it('akzeptiert Tauri-Format', () => {
    for (const ok of [OLD, 'Alt+F2', 'Ctrl+Alt+Left', 'CommandOrControl+Shift+Space']) expect(validateAccelerator(ok)).toBe(true)
  })
  const ev = (o: Partial<{ code: string; key: string; ctrlKey: boolean; altKey: boolean; shiftKey: boolean; metaKey: boolean; getModifierState: (k: string) => boolean }>) =>
    ({ code: '', key: '', ctrlKey: false, altKey: false, shiftKey: false, metaKey: false, ...o })
  it('wandelt Tastendruck in Tauri-Format', () => {
    expect(captureAccelerator(ev({ code: 'KeyM', key: 'M', ctrlKey: true, shiftKey: true }))).toEqual({ accel: 'CommandOrControl+Shift+M' })
    expect(captureAccelerator(ev({ code: 'F2', key: 'F2', altKey: true }))).toEqual({ accel: 'Alt+F2' })
    expect(captureAccelerator(ev({ code: 'Digit1', key: '1', ctrlKey: true }))).toEqual({ accel: 'CommandOrControl+1' })
    expect(captureAccelerator(ev({ code: 'ArrowLeft', key: 'ArrowLeft', ctrlKey: true }))).toEqual({ accel: 'CommandOrControl+ArrowLeft' })
  })
  it('Ziffernblock bleibt Ziffernblock, Enter auf dem Ziffernblock ebenso', () => {
    expect(captureAccelerator(ev({ code: 'Numpad1', key: '1', ctrlKey: true }))).toEqual({ accel: 'CommandOrControl+Numpad1' })
    expect(captureAccelerator(ev({ code: 'NumpadEnter', key: 'Enter', ctrlKey: true }))).toEqual({ accel: 'CommandOrControl+NumpadEnter' })
    expect(captureAccelerator(ev({ code: 'NumpadAdd', key: '+', altKey: true }))).toEqual({ accel: 'Alt+NumpadAdd' })
  })
  it('QWERTZ: Buchstabe nach Tastenaufdruck (key), nicht nach Position (code)', () => {
    expect(captureAccelerator(ev({ code: 'KeyY', key: 'z', ctrlKey: true, shiftKey: true }))).toEqual({ accel: 'CommandOrControl+Shift+Z' })
  })
  it('Ergebnisse sind für den Rust-Parser gültig', () => {
    for (const e of [ev({ code: 'Numpad1', key: '1', ctrlKey: true }), ev({ code: 'F24', key: 'F24', altKey: true }), ev({ code: 'Space', key: ' ', ctrlKey: true, shiftKey: true })]) {
      const c = captureAccelerator(e)
      expect(c && 'accel' in c && validateAccelerator(c.accel)).toBe(true)
    }
  })
  it('unbekannte oder layoutabhängige Taste → fehler „taste“, nicht „Modifikator fehlt“', () => {
    expect(captureAccelerator(ev({ code: 'BracketRight', key: '+', ctrlKey: true, shiftKey: true }))).toEqual({ fehler: 'taste' })
    expect(captureAccelerator(ev({ code: 'Equal', key: '=', ctrlKey: true }))).toEqual({ fehler: 'taste' })
    expect(captureAccelerator(ev({ code: 'Semicolon', key: 'ö', ctrlKey: true }))).toEqual({ fehler: 'taste' })
  })
  it('AltGr → fehler „altgr“', () => {
    expect(captureAccelerator(ev({ code: 'KeyQ', key: '@', ctrlKey: true, altKey: true, getModifierState: k => k === 'AltGraph' }))).toEqual({ fehler: 'altgr' })
  })
  it('nur Modifikatoren → null (weiter warten)', () => {
    expect(captureAccelerator(ev({ code: 'ControlLeft', key: 'Control', ctrlKey: true }))).toBeNull()
  })
})

describe('toggleWindow', () => {
  function win(s: { visible: boolean; focused: boolean; minimized: boolean }) {
    const calls: string[] = []
    const api = {
      isVisible: async () => s.visible, isFocused: async () => s.focused, isMinimized: async () => s.minimized,
      show: async () => { calls.push('show') }, hide: async () => { calls.push('hide') },
      unminimize: async () => { calls.push('unminimize') }, setFocus: async () => { calls.push('setFocus') },
      setAlwaysOnTop: async () => {}, setSize: async () => {}, setMinSize: async () => {},
    } satisfies WindowApi
    return { api, calls }
  }
  it('sichtbar + fokussiert → verstecken', async () => {
    const w = win({ visible: true, focused: true, minimized: false }); await toggleWindow(w.api); expect(w.calls).toEqual(['hide'])
  })
  it.each([
    { visible: false, focused: false, minimized: false },
    { visible: true, focused: false, minimized: false },
    { visible: true, focused: true, minimized: true },
  ])('sonst → zeigen, wiederherstellen, fokussieren (%o)', async s => {
    const w = win(s); await toggleWindow(w.api); expect(w.calls).toEqual(['show', 'unminimize', 'setFocus'])
  })
})
