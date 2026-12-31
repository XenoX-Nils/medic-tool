import { isTauri } from './window'

/** Ein gefundener, noch nicht installierter Update. */
export interface UpdateHandle {
  version: string
  /** Lädt das signierte Paket herunter, ohne die App zu beenden. */
  download(): Promise<void>
  /** Startet den Installer. Unter Windows beendet das die App. */
  install(): Promise<void>
}

/** Updater hinter einer Schnittstelle (ohne Tauri testbar). `check` liefert null, wenn die App aktuell ist. */
export interface UpdaterApi {
  check(): Promise<UpdateHandle | null>
}

export type UpdateStatus = 'aktuell' | 'update-installiert' | 'fehler'

/**
 * Sucht beim Start still im Hintergrund nach einem Update und lädt es herunter. Wirft nie.
 *
 * Achtung zur Benennung: 'update-installiert' heißt „heruntergeladen und bereit zur Installation beim Neustart“.
 * Unter Windows beendet `install()` die App sofort, deshalb wird hier nur geladen. Installiert wird erst, wenn die
 * Nutzerin über den Hinweis „Jetzt neu starten“ `install()` und danach `relaunch()` aufruft; `bereit` bekommt dafür das Update.
 * Offline, DNS-Fehler oder ungültige Signatur ergeben 'fehler' – ohne Dialog und ohne sichtbare Meldung.
 */
export async function checkForUpdate(api: UpdaterApi, bereit?: (u: UpdateHandle) => void): Promise<UpdateStatus> {
  try {
    const u = await api.check()
    if (!u) return 'aktuell'
    await u.download()
    try { bereit?.(u) } catch { /* Anzeige darf das Ergebnis nicht kippen */ }
    return 'update-installiert'
  } catch {
    return 'fehler'
  }
}

export function tauriUpdaterApi(): UpdaterApi {
  return {
    async check() {
      const { check } = await import('@tauri-apps/plugin-updater')
      const u = await check()
      if (!u) return null
      return {
        version: u.version,
        download: async () => { await u.download() },
        install: async () => { await u.install() },
      }
    },
  }
}

/** Außerhalb von Tauri (Browser-Dev, Tests): kein Update. */
export const noopUpdaterApi = (): UpdaterApi => ({ check: async () => null })
export const defaultUpdaterApi = (): UpdaterApi => (isTauri() ? tauriUpdaterApi() : noopUpdaterApi())

export async function restartForUpdate(u: UpdateHandle): Promise<void> {
  await u.install()
  const { relaunch } = await import('@tauri-apps/plugin-process')
  await relaunch()
}

/** Installierte Version: in Tauri aus der App, sonst aus package.json. */
export async function appVersion(): Promise<string> {
  if (isTauri()) {
    try { return await (await import('@tauri-apps/api/app')).getVersion() } catch { /* weiter mit package.json */ }
  }
  return (await import('../../package.json')).default.version
}
