import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { validateBundle } from '../src/content/validate'
import type { ContentBundle, ScriptId } from '../src/content/schema'

/** Node-Pendant zu loadBundle (import.meta.glob gibt es außerhalb von Vite nicht). */
export function readBundleFromDisk(rootDir: string, script: ScriptId): ContentBundle {
  const read = (file: string): unknown[] => {
    const p = join(rootDir, file)
    return existsSync(p) ? (JSON.parse(readFileSync(p, 'utf8')) as unknown[]) : []
  }
  const f = (name: string) => read(`content/${script}/${name}.json`)
  return {
    script,
    entries: f('entries'),
    glossary: [...f('glossary'), ...read('content/common/glossary.json')],
    questions: f('questions'),
    scenarios: f('scenarios'),
    sources: f('sources'),
    gaps: f('gaps'),
  } as ContentBundle
}

function main(argv: string[]): number {
  const release = argv.includes('--release')
  const i = argv.indexOf('--script')
  const explicit = i >= 0 ? argv[i + 1] : undefined
  if (explicit !== undefined && explicit !== 'are' && explicit !== 'sky') {
    console.error(`Ungültiges Script "${explicit}" (erlaubt: are, sky)`)
    return 1
  }
  const root = resolve(process.cwd())
  const scripts: ScriptId[] = explicit ? [explicit] : ['are', 'sky']
  let failed = false
  for (const s of scripts) {
    if (!explicit && !existsSync(join(root, 'content', s))) {
      console.log(`[${s}] content/${s}/ fehlt noch – übersprungen`)
      continue
    }
    const errors = validateBundle(readBundleFromDisk(root, s), { release })
    if (errors.length === 0) console.log(`[${s}] OK`)
    else {
      failed = true
      console.error(`[${s}] ${errors.length} Fehler:`)
      errors.forEach((e) => console.error(`  - ${e}`))
    }
  }
  return failed ? 1 : 0
}

// Nur ausführen, wenn direkt gestartet
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exit(main(process.argv.slice(2)))
}
