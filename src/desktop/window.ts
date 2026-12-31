/** Fenstersteuerung hinter einer Schnittstelle (ohne Tauri testbar). */
export interface WindowApi {
  setAlwaysOnTop(on: boolean): Promise<void>
  setSize(width: number, height: number): Promise<void>
  setMinSize(width: number, height: number): Promise<void>
  show(): Promise<void>
  hide(): Promise<void>
  setFocus(): Promise<void>
  unminimize(): Promise<void>
  isVisible(): Promise<boolean>
  isFocused(): Promise<boolean>
  isMinimized(): Promise<boolean>
}

export const COMPACT_SIZE = { width: 420, height: 640, minWidth: 420, minHeight: 560 } as const
export const NORMAL_SIZE = { width: 1200, height: 800, minWidth: 900, minHeight: 600 } as const

export const isTauri = () => typeof window !== 'undefined' && '__TAURI_INTERNALS__' in window

export function tauriWindowApi(): WindowApi {
  const win = () => import('@tauri-apps/api/window')
  const cur = async () => (await win()).getCurrentWindow()
  return {
    async setAlwaysOnTop(on) { await (await cur()).setAlwaysOnTop(on) },
    async setSize(w, h) { const m = await win(); await m.getCurrentWindow().setSize(new m.LogicalSize(w, h)) },
    async setMinSize(w, h) { const m = await win(); await m.getCurrentWindow().setMinSize(new m.LogicalSize(w, h)) },
    async show() { await (await cur()).show() },
    async hide() { await (await cur()).hide() },
    async setFocus() { await (await cur()).setFocus() },
    async unminimize() { await (await cur()).unminimize() },
    isVisible: async () => (await cur()).isVisible(),
    isFocused: async () => (await cur()).isFocused(),
    isMinimized: async () => (await cur()).isMinimized(),
  }
}

/** Außerhalb von Tauri (Browser-Dev, Tests): tut nichts. */
export function noopWindowApi(): WindowApi {
  return {
    setAlwaysOnTop: async () => {}, setSize: async () => {}, setMinSize: async () => {},
    show: async () => {}, hide: async () => {}, setFocus: async () => {}, unminimize: async () => {},
    isVisible: async () => true, isFocused: async () => true, isMinimized: async () => false,
  }
}

/** Sichtbar, nicht minimiert und fokussiert → verstecken; sonst nach vorne holen. */
export async function toggleWindow(api: WindowApi): Promise<void> {
  const [visible, minimized, focused] = await Promise.all([api.isVisible(), api.isMinimized(), api.isFocused()])
  if (visible && !minimized && focused) { await api.hide(); return }
  await api.show()
  await api.unminimize()
  await api.setFocus()
}

export const setAlwaysOnTop = (api: WindowApi, on: boolean) => api.setAlwaysOnTop(on)

/** Größe und Mindestgröße umschalten (die Route wechselt der Aufrufer, siehe useCompact). */
export async function setCompact(api: WindowApi, compact: boolean): Promise<void> {
  const s = compact ? COMPACT_SIZE : NORMAL_SIZE
  if (compact) { await api.setMinSize(s.minWidth, s.minHeight); await api.setSize(s.width, s.height) }
  else { await api.setSize(s.width, s.height); await api.setMinSize(s.minWidth, s.minHeight) }
}
