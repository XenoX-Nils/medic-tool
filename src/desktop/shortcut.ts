/** Globaler Hotkey. Alles hinter Schnittstellen, damit es ohne Tauri testbar bleibt. */
export interface ShortcutApi {
  register(accel: string, cb: () => void): Promise<void>
  unregister(accel: string): Promise<void>
}

export type HotkeyResult = { ok: true } | { ok: false; grund: 'ungueltig' } | { ok: false; grund: 'belegt'; altAktiv: boolean }

/** Modifikator- und Tastennamen, die der Parser von global-hotkey (Rust) akzeptiert. */
const MODIFIERS = new Set(['COMMANDORCONTROL', 'COMMANDORCTRL', 'CMDORCTRL', 'CMDORCONTROL', 'CONTROL', 'CTRL', 'ALT', 'OPTION', 'SHIFT', 'SUPER', 'COMMAND', 'CMD'])
const NAMED_KEYS = new Set([
  'ENTER', 'SPACE', 'TAB', 'BACKSPACE', 'DELETE', 'INSERT', 'HOME', 'END', 'PAGEUP', 'PAGEDOWN', 'ESCAPE', 'PAUSE', 'PRINTSCREEN', 'SCROLLLOCK', 'NUMLOCK', 'CAPSLOCK',
  'UP', 'DOWN', 'LEFT', 'RIGHT', 'ARROWUP', 'ARROWDOWN', 'ARROWLEFT', 'ARROWRIGHT',
  'NUMPADADD', 'NUMPADDECIMAL', 'NUMPADDIVIDE', 'NUMPADENTER', 'NUMPADEQUAL', 'NUMPADMULTIPLY', 'NUMPADSUBTRACT',
])
const isKey = (k: string) => {
  const u = k.toUpperCase()
  return /^[A-Z0-9]$/.test(u) || /^F([1-9]|1\d|2[0-4])$/.test(u) || /^NUMPAD\d$/.test(u) || NAMED_KEYS.has(u)
}

/** Genau eine Taste plus mindestens ein Modifikator, nur Namen, die auch der Rust-Parser kennt. */
export function validateAccelerator(accel: string): boolean {
  if (!accel.trim()) return false
  const parts = accel.split('+').map(p => p.trim())
  if (parts.some(p => !p)) return false
  const mods = parts.filter(p => MODIFIERS.has(p.toUpperCase()))
  const keys = parts.filter(p => !MODIFIERS.has(p.toUpperCase()))
  return mods.length >= 1 && keys.length === 1 && isKey(keys[0]) && parts[parts.length - 1] === keys[0]
}

/**
 * Meldet die neue Kombination an und die alte ab. Schlägt das Anmelden fehl, wird die alte wieder angemeldet
 * (scheitert auch das, steht altAktiv auf false).
 * `alt` ist null, wenn es keine aktive alte Kombination gibt. `altRegistriert: false` heißt: Der Aufrufer hat alt
 * bereits abgemeldet (z. B. für die Aufnahme); sie wird nur bei Fehlern wieder angemeldet.
 */
export async function changeHotkey(
  api: ShortcutApi, alt: string | null, neu: string, cb: () => void, opts: { altRegistriert?: boolean } = {},
): Promise<HotkeyResult> {
  const restore = async () => { if (!alt) return false; try { await api.register(alt, cb); return true } catch { return false } }
  if (!validateAccelerator(neu)) {
    if (opts.altRegistriert === false) await restore()
    return { ok: false, grund: 'ungueltig' }
  }
  if (alt && opts.altRegistriert !== false) { try { await api.unregister(alt) } catch { /* war evtl. gar nicht angemeldet */ } }
  try {
    await api.register(neu, cb)
    return { ok: true }
  } catch {
    return { ok: false, grund: 'belegt', altAktiv: await restore() }
  }
}

export interface KeyLike {
  code: string; key: string; ctrlKey: boolean; altKey: boolean; shiftKey: boolean; metaKey: boolean
  getModifierState?(k: string): boolean
}
export type Capture = { accel: string } | { fehler: 'altgr' | 'taste' }

const MODIFIER_KEYS = /^(Control|Shift|Alt|Meta|OS|AltGraph)$/
const CODE_NAMES: Record<string, string> = {
  Space: 'Space', Enter: 'Enter', Tab: 'Tab', Backspace: 'Backspace', Delete: 'Delete', Insert: 'Insert',
  Home: 'Home', End: 'End', PageUp: 'PageUp', PageDown: 'PageDown', ArrowUp: 'ArrowUp', ArrowDown: 'ArrowDown', ArrowLeft: 'ArrowLeft', ArrowRight: 'ArrowRight',
  Pause: 'Pause', PrintScreen: 'PrintScreen', ScrollLock: 'ScrollLock', NumLock: 'NumLock',
  NumpadAdd: 'NumpadAdd', NumpadDecimal: 'NumpadDecimal', NumpadDivide: 'NumpadDivide', NumpadEnter: 'NumpadEnter',
  NumpadEqual: 'NumpadEqual', NumpadMultiply: 'NumpadMultiply', NumpadSubtract: 'NumpadSubtract',
}

/**
 * Tastendruck → Tauri-Format („CommandOrControl+Shift+M“). `null`, solange nur Modifikatoren gedrückt sind.
 * Buchstaben kommen von `e.key` (Windows bindet nach virtueller Taste, also nach dem Aufdruck: auf QWERTZ „Z“ bleibt „Z“),
 * alle anderen von `e.code`. Satzzeichen-Tasten sind layoutabhängig und werden nicht unterstützt.
 * Ohne Modifikator kommt nur die Taste zurück, die Prüfung übernimmt validateAccelerator.
 */
export function captureAccelerator(e: KeyLike): Capture | null {
  if (MODIFIER_KEYS.test(e.key) || /^(Control|Shift|Alt|Meta|OS)(Left|Right)?$|^AltGraph$/.test(e.code)) return null
  if (e.getModifierState?.('AltGraph')) return { fehler: 'altgr' }
  let key: string | undefined
  if (/^[A-Za-z]$/.test(e.key)) key = e.key.toUpperCase()
  else if (/^Key[A-Z]$/.test(e.code)) key = e.code.slice(3)
  else if (/^Digit\d$/.test(e.code)) key = e.code.slice(5)
  else if (/^Numpad\d$/.test(e.code)) key = e.code
  else if (/^F([1-9]|1\d|2[0-4])$/.test(e.code)) key = e.code
  else key = CODE_NAMES[e.code]
  if (!key) return { fehler: 'taste' }
  const mods = [e.ctrlKey && 'CommandOrControl', e.metaKey && 'Super', e.altKey && 'Alt', e.shiftKey && 'Shift'].filter(Boolean) as string[]
  return { accel: [...mods, key].join('+') }
}

/** Tauri-Implementierung (Plugin wird erst bei Bedarf geladen). Der Callback läuft nur beim Drücken, nicht beim Loslassen. */
export function tauriShortcutApi(): ShortcutApi {
  const plugin = () => import('@tauri-apps/plugin-global-shortcut')
  return {
    async register(accel, cb) { await (await plugin()).register(accel, e => { if (e.state === 'Pressed') cb() }) },
    async unregister(accel) { await (await plugin()).unregister(accel) },
  }
}
