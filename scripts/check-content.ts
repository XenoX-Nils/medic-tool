import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { validateBundle } from '../src/content/validate'
import type { ContentBundle, ScriptId } from '../src/content/schema'

const REQUIRED = ['entries', 'questions', 'scenarios', 'sources', 'gaps'] as const

function readJsonArray(root: string, rel: string, required: boolean, errors: string[]): unknown[] {
  const p = join(root, rel)
  if (!existsSync(p)) {
    if (required) errors.push(`${rel} fehlt`)
    return []
  }
  try {
    const data: unknown = JSON.parse(readFileSync(p, 'utf8'))
    if (!Array.isArray(data)) {
      errors.push(`${rel}: muss ein JSON-Array sein`)
      return []
    }
    return data
  } catch (e) {
    errors.push(`${rel}: ungültiges JSON (${e instanceof Error ? e.message : String(e)})`)
    return []
  }
}

/** Node-Pendant zu loadBundle (import.meta.glob gibt es außerhalb von Vite nicht). */
export function readBundleFromDisk(rootDir: string, script: ScriptId): { bundle: ContentBundle; errors: string[] } {
  const errors: string[] = []
  if (!existsSync(join(rootDir, 'content', script))) {
    return { bundle: { script, entries: [], glossary: [], questions: [], scenarios: [], sources: [], gaps: [] }, errors: [`content/${script}/ fehlt`] }
  }
  const f = (name: string) => readJsonArray(rootDir, `content/${script}/${name}.json`, (REQUIRED as readonly string[]).includes(name), errors)
  const c = (name: string) => readJsonArray(rootDir, `content/common/${name}.json`, false, errors)
  const bundle = {
    script,
    entries: f('entries'),
    glossary: [...f('glossary'), ...c('glossary')],
    questions: f('questions'),
    scenarios: f('scenarios'),
    sources: [...f('sources'), ...c('sources')],
    gaps: f('gaps'),
  } as ContentBundle
  return { bundle, errors }
}

export interface CheckResult { code: number; out: string[]; err: string[] }

export function runCheck(argv: string[], root: string): CheckResult {
  const res: CheckResult = { code: 0, out: [], err: [] }
  const release = argv.includes('--release')
  const i = argv.indexOf('--script')
  const explicit = i >= 0 ? argv[i + 1] : undefined
  if (i >= 0 && explicit !== 'are' && explicit !== 'sky') {
    res.err.push(`Ungültiges Script "${explicit ?? ''}" (erlaubt: are, sky)`)
    res.code = 1
    return res
  }
  const scripts: ScriptId[] = explicit ? [explicit] : ['are', 'sky']
  for (const s of scripts) {
    if (!explicit && !existsSync(join(root, 'content', s))) {
      res.out.push(`[${s}] content/${s}/ fehlt noch – übersprungen`)
      continue
    }
    const { bundle, errors: readErrors } = readBundleFromDisk(root, s)
    const errors = readErrors.length > 0 ? readErrors : validateBundle(bundle, { release })
    if (errors.length === 0) res.out.push(`[${s}] OK`)
    else {
      res.code = 1
      res.err.push(`[${s}] ${errors.length} Fehler:`, ...errors.map((e) => `  - ${e}`))
    }
  }
  return res
}

// Nur ausführen, wenn direkt gestartet
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const r = runCheck(process.argv.slice(2), resolve(process.cwd()))
  r.out.forEach((l) => console.log(l))
  r.err.forEach((l) => console.error(l))
  process.exit(r.code)
}
