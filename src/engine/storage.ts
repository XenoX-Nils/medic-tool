export interface KeyValueStore {
  get<T>(key: string): Promise<T | undefined>
  set(key: string, v: unknown): Promise<void>
}

export function memoryStore(): KeyValueStore {
  const m = new Map<string, unknown>()
  return {
    async get<T>(key: string) { return m.has(key) ? (structuredClone(m.get(key)) as T) : undefined },
    async set(key, v) { m.set(key, structuredClone(v)) },
  }
}

/** Persistenter Store über tauri-plugin-store (lazy, damit der Browser-Dev-Modus ohne Tauri läuft). */
export function tauriStore(file = 'medictool.json'): KeyValueStore {
  let handle: Promise<import('@tauri-apps/plugin-store').Store> | null = null
  const open = () => (handle ??= import('@tauri-apps/plugin-store').then(m => m.load(file, { defaults: {}, autoSave: true })))
  return {
    async get<T>(key: string) { return (await (await open()).get<T>(key)) },
    async set(key, v) { const s = await open(); await s.set(key, v); await s.save() },
  }
}
