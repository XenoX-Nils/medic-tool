import type { GlossaryTerm } from '../content/schema'

export type Segment = { text: string } | { text: string; term: GlossaryTerm }

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

interface Matcher { re: RegExp; byName: Map<string, GlossaryTerm> }
const cache = new WeakMap<GlossaryTerm[], Matcher | null>()

function build(terms: GlossaryTerm[]): Matcher | null {
  const byName = new Map<string, GlossaryTerm>()
  for (const t of terms) for (const n of [t.begriff, ...t.aliase]) {
    const k = n.trim().toLowerCase()
    if (k && !byName.has(k)) byName.set(k, t)
  }
  if (byName.size === 0) return null
  const names = [...byName.keys()].sort((a, b) => b.length - a.length)
  // Unicode-Wortgrenzen (ä/ö/ü/ß/₂ gelten als Wortzeichen); längster Name zuerst.
  const re = new RegExp(`(?<![\\p{L}\\p{N}])(?:${names.map(esc).join('|')})(?![\\p{L}\\p{N}])`, 'giu')
  return { re, byName }
}

export function segmentGlossary(text: string, terms: GlossaryTerm[]): Segment[] {
  let m = cache.get(terms)
  if (m === undefined) { m = build(terms); cache.set(terms, m) }
  if (!m) return text ? [{ text }] : []
  const out: Segment[] = []
  let last = 0
  for (const hit of text.matchAll(m.re)) {
    const term = m.byName.get(hit[0].toLowerCase())
    if (!term) continue
    if (hit.index > last) out.push({ text: text.slice(last, hit.index) })
    out.push({ text: hit[0], term })
    last = hit.index + hit[0].length
  }
  if (last < text.length) out.push({ text: text.slice(last) })
  return out
}
