import { z } from 'zod'
import { CategorySchema, ScriptIdSchema, type Category, type ScriptId } from '../content/schema'
import type { KeyValueStore } from './storage'

export const SettingsSchema = z.object({
  script: ScriptIdSchema.nullable(),
  hotkey: z.string().min(1),
  alwaysOnTop: z.boolean(),
  // Neu in 0.1.x: ältere gespeicherte Einstellungen ohne Feld erhalten über den Merge in loadSettings den Standard.
  autoUpdate: z.boolean(),
})
export type Settings = z.infer<typeof SettingsSchema>
export const DEFAULT_SETTINGS: Settings = { script: null, hotkey: 'CommandOrControl+Alt+M', alwaysOnTop: false, autoUpdate: true }

/** Ergebnis je Thema innerhalb eines Tests (nur in Ergebnissen ab 1.0.0; ältere Einträge haben das Feld nicht). */
export const TopicResultSchema = z.object({ thema: CategorySchema, richtig: z.number().int().nonnegative(), gesamt: z.number().int().positive() })
export type TopicResult = z.infer<typeof TopicResultSchema>

export const TestResultSchema = z.object({
  datum: z.string(),
  thema: CategorySchema.nullable(),
  prozent: z.number(),
  bestanden: z.boolean(),
  themen: z.array(TopicResultSchema).optional(),
})
export type TestResult = z.infer<typeof TestResultSchema>

export const ScriptProgressSchema = z.object({
  szenarien: z.record(z.string(), z.object({ abgeschlossen: z.literal(true), besteFehler: z.number() })),
  tests: z.array(TestResultSchema),
})
export type ScriptProgress = z.infer<typeof ScriptProgressSchema>
const emptyProgress = (): ScriptProgress => ({ szenarien: {}, tests: [] })

const progressKey = (s: ScriptId) => `progress.${s}`
const SCRIPTS = ScriptIdSchema.options

export async function loadSettings(s: KeyValueStore): Promise<Settings> {
  try {
    const raw = await s.get<unknown>('settings')
    if (raw === undefined) return { ...DEFAULT_SETTINGS }
    const r = SettingsSchema.safeParse({ ...DEFAULT_SETTINGS, ...(typeof raw === 'object' && raw ? raw : { script: 'ungültig' }) })
    return r.success ? r.data : { ...DEFAULT_SETTINGS }
  } catch { return { ...DEFAULT_SETTINGS } }
}

export async function saveSettings(s: KeyValueStore, v: Settings): Promise<void> {
  await s.set('settings', v)
}

export async function loadProgress(s: KeyValueStore, script: ScriptId): Promise<ScriptProgress> {
  try {
    const r = ScriptProgressSchema.safeParse(await s.get<unknown>(progressKey(script)))
    return r.success ? r.data : emptyProgress()
  } catch { return emptyProgress() }
}

export async function recordScenario(s: KeyValueStore, script: ScriptId, id: string, fehler: number): Promise<void> {
  const p = await loadProgress(s, script)
  const prev = p.szenarien[id]
  p.szenarien[id] = { abgeschlossen: true, besteFehler: prev ? Math.min(prev.besteFehler, fehler) : fehler }
  await s.set(progressKey(script), p)
}

export async function recordTest(s: KeyValueStore, script: ScriptId, result: TestResult): Promise<void> {
  const p = await loadProgress(s, script)
  p.tests.push(result)
  await s.set(progressKey(script), p)
}

export async function resetProgress(s: KeyValueStore, script?: ScriptId): Promise<void> {
  for (const sc of script ? [script] : SCRIPTS) await s.set(progressKey(sc), emptyProgress())
}

export interface TopicProgress {
  thema: Category
  /** Zuletzt gemessener Stand (Prozent), null = noch nie getestet. */
  prozent: number | null
  /** Nur bekannt, wenn das letzte Ergebnis je Thema gespeichert wurde. */
  richtig?: number
  gesamt?: number
}

/**
 * Stand je Thema aus dem jeweils letzten Test, der das Thema enthielt. Ältere Ergebnisse ohne Themenaufschlüsselung
 * zählen nur, wenn sie ein einzelnes Thema hatten (dann gilt ihr Gesamtprozent für dieses Thema).
 */
export function topicProgress(tests: TestResult[], themen: readonly Category[]): TopicProgress[] {
  return themen.map(thema => {
    for (let i = tests.length - 1; i >= 0; i--) {
      const t = tests[i]
      const hit = t.themen?.find(x => x.thema === thema)
      if (hit) return { thema, prozent: Math.round((hit.richtig / hit.gesamt) * 100), richtig: hit.richtig, gesamt: hit.gesamt }
      if (!t.themen && t.thema === thema) return { thema, prozent: t.prozent }
    }
    return { thema, prozent: null }
  })
}
