import { createContext, useCallback, useRef, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { KeyValueStore } from '../engine/storage'
import { DEFAULT_SETTINGS, loadSettings, saveSettings, type Settings } from '../engine/progress'
import { loadBundle } from '../content/load'
import type { ContentBundle, ScriptId } from '../content/schema'

interface Ctx { store: KeyValueStore; settings: Settings; setScript(id: ScriptId): void; update(p: Partial<Settings>): void }
const SettingsCtx = createContext<Ctx | null>(null)

export function SettingsProvider({ store, children }: { store: KeyValueStore; children: ReactNode }) {
  const [settings, setSettings] = useState<Settings | null>(null)
  const current = useRef<Settings>(DEFAULT_SETTINGS)
  useEffect(() => { let off = false; loadSettings(store).then(s => { if (!off) { current.current = s; setSettings(s) } }); return () => { off = true } }, [store])

  const update = useCallback((p: Partial<Settings>) => {
    const next = { ...current.current, ...p }
    current.current = next
    setSettings(next)
    void saveSettings(store, next)
  }, [store])
  const setScript = useCallback((id: ScriptId) => update({ script: id }), [update])
  const value = useMemo(() => (settings ? { store, settings, setScript, update } : null), [store, settings, setScript, update])
  if (!value) return null
  return <SettingsCtx.Provider value={value}>{children}</SettingsCtx.Provider>
}

export function useSettings() {
  const c = useContext(SettingsCtx)
  if (!c) throw new Error('useSettings außerhalb des SettingsProvider')
  return c
}
export const useStore = () => useSettings().store

/** Inhaltsbundle des aktiven Scripts. Nur nach der Script-Wahl aufrufen. */
export function useContent(): ContentBundle {
  const { script } = useSettings().settings
  if (!script) throw new Error('Kein Script gewählt')
  return useMemo(() => loadBundle(script), [script])
}
