/** Globaler Hotkey. Alles hinter Schnittstellen, damit es ohne Tauri testbar bleibt. */
export interface ShortcutApi {
  register(accel: string, cb: () => void): Promise<void>
  unregister(accel: string): Promise<void>
}

export type HotkeyResult = { ok: true } | { ok: false; grund: 'belegt' | 'ungueltig' }

const MODIFIERS = new Set([
  'CommandOrControl', 'CmdOrCtrl', 'Command', 'Cmd', 'Control', 'Ctrl', 'Alt', 'Option', 'AltGr', 'Shift', 'Super', 'Meta',
])
const NAMED_KEYS = new Set([
  'Space', 'Enter', 'Tab', 'Backspace', 'Delete', 'Insert', 'Home', 'End', 'PageUp', 'PageDown',
  'Up', 'Down', 'Left', 'Right', 'Escape', 'Plus', 'Minus', 'Comma', 'Period', 'Slash', 'Backslash', 'Semicolon', 'Quote', 'Backquote',
])
const isKey = (k: string) => /^[A-Za-z0-9]$/.test(k) || /^F([1-9]|1\d|2[0-4])$/.test(k) || NAMED_KEYS.has(k)

/** Genau eine Taste plus mindestens ein Modifikator, nur bekannte Tastennamen. */
export function validateAccelerator(accel: string): boolean {
  if (!accel.trim()) return false
  const parts = accel.split('+').map(p => p.trim())
  if (parts.some(p => !p)) return false
  const mods = parts.filter(p => MODIFIERS.has(p))
  const keys = parts.filter(p => !MODIFIERS.has(p))
  return mods.length >= 1 && keys.length === 1 && isKey(keys[0])
}

/**
 * Meldet die neue Kombination an und die alte ab. Schlägt das Anmelden fehl, wird die alte wieder angemeldet
 * (auch wenn das scheitert, bleibt es beim Ergebnis „belegt“).
 */
export async function changeHotkey(api: ShortcutApi, alt: string, neu: string, cb: () => void): Promise<HotkeyResult> {
  if (!validateAccelerator(neu)) return { ok: false, grund: 'ungueltig' }
  try { await api.unregister(alt) } catch { /* war evtl. gar nicht angemeldet */ }
  try {
    await api.register(neu, cb)
    return { ok: true }
  } catch {
    try { await api.register(alt, cb) } catch { /* alte Kombination bleibt dann eben ungebunden */ }
    return { ok: false, grund: 'belegt' }
  }
}

interface KeyLike { code: string; key: string; ctrlKey: boolean; altKey: boolean; shiftKey: boolean; metaKey: boolean }

const MODIFIER_CODES = /^(Control|Shift|Alt|Meta|OS)(Left|Right)?$|^AltGraph$/
const CODE_NAMES: Record<string, string> = {
  Space: 'Space', Enter: 'Enter', NumpadEnter: 'Enter', Tab: 'Tab', Backspace: 'Backspace', Delete: 'Delete', Insert: 'Insert',
  Home: 'Home', End: 'End', PageUp: 'PageUp', PageDown: 'PageDown', ArrowUp: 'Up', ArrowDown: 'Down', ArrowLeft: 'Left', ArrowRight: 'Right',
  Minus: 'Minus', Equal: 'Plus', Comma: 'Comma', Period: 'Period', Slash: 'Slash', Backslash: 'Backslash',
  Semicolon: 'Semicolon', Quote: 'Quote', Backquote: 'Backquote',
}

/**
 * Tastendruck → Tauri-Format („CommandOrControl+Shift+M“). `null`, solange nur Modifikatoren gedrückt sind.
 * Ohne Modifikator kommt nur die Taste zurück, die Prüfung übernimmt validateAccelerator.
 */
export function captureAccelerator(e: KeyLike): string | null {
  if (MODIFIER_CODES.test(e.code) || /^(Control|Shift|Alt|Meta|AltGraph)$/.test(e.key)) return null
  let key: string | undefined
  if (/^Key[A-Z]$/.test(e.code)) key = e.code.slice(3)
  else if (/^Digit\d$/.test(e.code)) key = e.code.slice(5)
  else if (/^Numpad\d$/.test(e.code)) key = e.code.slice(6)
  else if (/^F\d{1,2}$/.test(e.code)) key = e.code
  else if (CODE_NAMES[e.code]) key = CODE_NAMES[e.code]
  else if (/^[A-Za-z0-9]$/.test(e.key)) key = e.key.toUpperCase()
  if (!key) return e.code || e.key || null
  const mods = [e.ctrlKey && 'CommandOrControl', e.metaKey && 'Super', e.altKey && 'Alt', e.shiftKey && 'Shift'].filter(Boolean) as string[]
  return [...mods, key].join('+')
}

/** Tauri-Implementierung (Plugin wird erst bei Bedarf geladen). Der Callback läuft nur beim Drücken, nicht beim Loslassen. */
export function tauriShortcutApi(): ShortcutApi {
  const plugin = () => import('@tauri-apps/plugin-global-shortcut')
  return {
    async register(accel, cb) { await (await plugin()).register(accel, e => { if (e.state === 'Pressed') cb() }) },
    async unregister(accel) { await (await plugin()).unregister(accel) },
  }
}
