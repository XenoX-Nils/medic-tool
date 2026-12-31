import { createContext, useContext, useMemo, type ReactNode } from 'react'
import { changeHotkey, tauriShortcutApi, type ShortcutApi } from './shortcut'
import { isTauri, noopWindowApi, tauriWindowApi, toggleWindow, type WindowApi } from './window'

export interface DesktopApi { shortcut: ShortcutApi; win: WindowApi }
export interface Desktop extends DesktopApi { toggle(): void }

const noopShortcut: ShortcutApi = { register: async () => {}, unregister: async () => {} }
export const defaultDesktopApi = (): DesktopApi =>
  isTauri() ? { shortcut: tauriShortcutApi(), win: tauriWindowApi() } : { shortcut: noopShortcut, win: noopWindowApi() }

const make = (api: DesktopApi): Desktop => ({ ...api, toggle: () => { void toggleWindow(api.win).catch(() => {}) } })
const Ctx = createContext<Desktop | null>(null)
let fallback: Desktop | null = null

/** Stellt Hotkey- und Fenster-API bereit. Ohne `api` je nach Umgebung Tauri oder No-op. */
export function DesktopProvider({ api, children }: { api?: DesktopApi; children: ReactNode }) {
  const value = useMemo(() => make(api ?? defaultDesktopApi()), [api])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useDesktop(): Desktop {
  return useContext(Ctx) ?? (fallback ??= make(defaultDesktopApi()))
}

export { changeHotkey }
