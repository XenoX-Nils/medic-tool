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

const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** Namen (Begriff + Aliase, normalisiert) der Glossarbegriffe, deren Name genau der Suchanfrage entspricht. */
function termNames(q: string, terms: GlossaryTerm[]): string[] {
  const out = new Set<string>()
  for (const t of terms) {
    const names = [t.begriff, ...t.aliase].map(n => normalize(n).trim())
    if (names.includes(q)) names.forEach(n => n && out.add(n))
  }
  out.delete(q)
  return [...out]
}

export function searchEntries(entries: Entry[], terms: GlossaryTerm[], query: string, category?: Category): Entry[] {
  const pool = category ? entries.filter(e => e.category === category) : entries
  const q = normalize(query).trim()
  if (!q) return pool
  const docs: Doc[] = pool.map(entry => ({ entry, titel: normalize(entry.titel), kurz: normalize(entry.kurz), text: normalize(entry.text) }))
  const fuse = new Fuse(docs, {
    keys: [{ name: 'titel', weight: 3 }, { name: 'kurz', weight: 2 }, { name: 'text', weight: 1 }],
    threshold: 0.2, minMatchCharLength: Math.min(3, q.length), ignoreLocation: true, includeScore: true,
  })
  const best = new Map<Entry, number>()
  for (const r of fuse.search(q)) best.set(r.item.entry, r.score ?? 1)
  // Glossar-Namen/Aliase nur als ganze Wörter (kein Fuzzy), damit kurze Aliase wie „CT“ nicht in Wörtern treffen.
  const names = termNames(q, terms)
  if (names.length) {
    const re = new RegExp(`(?<![\\p{L}\\p{N}_])(?:${names.map(esc).join('|')})(?![\\p{L}\\p{N}_])`, 'u')
    for (const d of docs) {
      if (!best.has(d.entry) && (re.test(d.titel) || re.test(d.kurz) || re.test(d.text))) best.set(d.entry, 0.5)
    }
  }
  return [...best.entries()].sort((a, b) => a[1] - b[1]).map(([e]) => e)
}
