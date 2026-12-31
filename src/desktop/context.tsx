import { createContext, useContext, useMemo, useState, type ReactNode } from 'react'
import { tauriShortcutApi, type ShortcutApi } from './shortcut'
import { isTauri, noopWindowApi, tauriWindowApi, toggleWindow, type WindowApi } from './window'

export interface DesktopApi { shortcut: ShortcutApi; win: WindowApi }
/** `real`: false im Browser-Dev-Modus (No-op-API), dort gibt es keinen Hotkey-Status. */
export interface Desktop extends DesktopApi { toggle(): void; real: boolean }

/** Zustand des gespeicherten Hotkeys: 'aus' = noch nicht angemeldet oder keine Desktop-Umgebung. */
export type HotkeyStatus = 'aktiv' | 'belegt' | 'ungueltig' | 'aus'

const noopShortcut: ShortcutApi = { register: async () => {}, unregister: async () => {} }
export const defaultDesktopApi = (): DesktopApi =>
  isTauri() ? { shortcut: tauriShortcutApi(), win: tauriWindowApi() } : { shortcut: noopShortcut, win: noopWindowApi() }

const make = (api: DesktopApi, real: boolean): Desktop => ({ ...api, real, toggle: () => { void toggleWindow(api.win).catch(() => {}) } })
const Ctx = createContext<Desktop | null>(null)
const StatusCtx = createContext<[HotkeyStatus, (s: HotkeyStatus) => void]>(['aus', () => {}])
let fallback: Desktop | null = null

/** Stellt Hotkey- und Fenster-API sowie den Hotkey-Status bereit. Ohne `api` je nach Umgebung Tauri oder No-op. */
export function DesktopProvider({ api, children }: { api?: DesktopApi; children: ReactNode }) {
  const value = useMemo(() => make(api ?? defaultDesktopApi(), !!api || isTauri()), [api])
  const status = useState<HotkeyStatus>('aus')
  return <Ctx.Provider value={value}><StatusCtx.Provider value={status}>{children}</StatusCtx.Provider></Ctx.Provider>
}

export function useDesktop(): Desktop {
  return useContext(Ctx) ?? (fallback ??= make(defaultDesktopApi(), isTauri()))
}
export const useHotkeyStatus = () => useContext(StatusCtx)
