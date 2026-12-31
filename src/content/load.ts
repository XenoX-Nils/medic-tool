import type { ContentBundle, ScriptId } from './schema'

const scriptFiles = import.meta.glob('../../content/{are,sky}/*.json', { eager: true, import: 'default' }) as Record<string, unknown>
const commonFiles = import.meta.glob('../../content/common/*.json', { eager: true, import: 'default' }) as Record<string, unknown>

function pick<T>(files: Record<string, unknown>, path: string): T[] {
  const hit = Object.entries(files).find(([k]) => k.endsWith(path))
  return (hit ? hit[1] : []) as T[]
}

/** Lädt das Inhaltsbundle eines Scripts (Glossar inkl. content/common/glossary.json). */
export function loadBundle(script: ScriptId): ContentBundle {
  const f = (name: string) => pick<never>(scriptFiles, `/${script}/${name}.json`)
  return {
    script,
    entries: f('entries'),
    glossary: [...f('glossary'), ...pick<never>(commonFiles, '/common/glossary.json')],
    questions: f('questions'),
    scenarios: f('scenarios'),
    sources: f('sources'),
    gaps: f('gaps'),
  }
}
