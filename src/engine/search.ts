import Fuse from 'fuse.js'
import type { Category, Entry, GlossaryTerm } from '../content/schema'

const SUB: Record<string, string> = { '₀': '0', '₁': '1', '₂': '2', '₃': '3', '₄': '4', '₅': '5', '₆': '6', '₇': '7', '₈': '8', '₉': '9' }

/** Kleinschreibung, ₂→2, ä→ae/ö→oe/ü→ue/ß→ss, Diakritika weg. */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[₀-₉]/g, c => SUB[c])
    .replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss')
    .normalize('NFD').replace(/\p{M}/gu, '')
}

interface Doc { entry: Entry; titel: string; kurz: string; text: string }

/** Alle Namen (Begriff + Aliase) der Glossareinträge, die zur Suche passen, als zusätzliche Suchbegriffe. */
function expandQuery(q: string, terms: GlossaryTerm[]): string[] {
  const out = [q]
  for (const t of terms) {
    const names = [t.begriff, ...t.aliase].map(normalize)
    if (names.includes(q)) out.push(...names.filter(n => n !== q))
  }
  return out
}

export function searchEntries(entries: Entry[], terms: GlossaryTerm[], query: string, category?: Category): Entry[] {
  const pool = category ? entries.filter(e => e.category === category) : entries
  const q = normalize(query).trim()
  if (!q) return pool
  const docs: Doc[] = pool.map(entry => ({ entry, titel: normalize(entry.titel), kurz: normalize(entry.kurz), text: normalize(entry.text) }))
  const fuse = new Fuse(docs, {
    keys: [{ name: 'titel', weight: 3 }, { name: 'kurz', weight: 2 }, { name: 'text', weight: 1 }],
    threshold: 0.25, ignoreLocation: true, includeScore: true,
  })
  const best = new Map<Entry, number>()
  for (const term of expandQuery(q, terms)) {
    for (const r of fuse.search(term)) {
      const s = r.score ?? 1
      if (s < (best.get(r.item.entry) ?? Infinity)) best.set(r.item.entry, s)
    }
  }
  return [...best.entries()].sort((a, b) => a[1] - b[1]).map(([e]) => e)
}
