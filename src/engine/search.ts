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

interface Index { docs: Doc[]; fuses: Map<number, Fuse<Doc>> }
const indexes = new WeakMap<Entry[], Index>()

/** Index pro Einträge-Array einmal bauen (nicht bei jedem Tastendruck). */
function indexFor(entries: Entry[]): Index {
  let ix = indexes.get(entries)
  if (!ix) {
    ix = { docs: entries.map(entry => ({ entry, titel: normalize(entry.titel), kurz: normalize(entry.kurz), text: normalize(entry.text) })), fuses: new Map() }
    indexes.set(entries, ix)
  }
  return ix
}

function fuseFor(ix: Index, minLen: number): Fuse<Doc> {
  let f = ix.fuses.get(minLen)
  if (!f) {
    f = new Fuse(ix.docs, {
      keys: [{ name: 'titel', weight: 3 }, { name: 'kurz', weight: 2 }, { name: 'text', weight: 1 }],
      threshold: 0.2, minMatchCharLength: minLen, ignoreLocation: true, includeScore: true,
    })
    ix.fuses.set(minLen, f)
  }
  return f
}

/** Treffer (Eintrag → Score, kleiner ist besser) für genau einen normalisierten Suchbegriff. */
function searchOne(ix: Index, terms: GlossaryTerm[], q: string, allowed: Set<Entry> | null): Map<Entry, number> {
  const best = new Map<Entry, number>()
  for (const r of fuseFor(ix, Math.min(3, q.length)).search(q)) {
    if (!allowed || allowed.has(r.item.entry)) best.set(r.item.entry, r.score ?? 1)
  }
  // Glossar-Namen/Aliase nur als ganze Wörter (kein Fuzzy), damit kurze Aliase wie „CT“ nicht in Wörtern treffen.
  const names = termNames(q, terms)
  if (names.length) {
    const re = new RegExp(`(?<![\\p{L}\\p{N}_])(?:${names.map(esc).join('|')})(?![\\p{L}\\p{N}_])`, 'u')
    for (const d of ix.docs) {
      if (allowed && !allowed.has(d.entry)) continue
      if (!best.has(d.entry) && (re.test(d.titel) || re.test(d.kurz) || re.test(d.text))) best.set(d.entry, 0.5)
    }
  }
  return best
}

/**
 * Einzelwort: wie bisher. Mehrere Wörter: jedes Wort einzeln suchen; Einträge, die alle Wörter treffen (UND), zuerst;
 * gibt es keinen, die Vereinigung (ODER), sortiert nach Zahl getroffener Wörter, dann nach Score.
 */
export function searchEntries(entries: Entry[], terms: GlossaryTerm[], query: string, category?: Category): Entry[] {
  const pool = category ? entries.filter(e => e.category === category) : entries
  const q = normalize(query).trim()
  if (!q) return pool
  const ix = indexFor(entries)
  const allowed = category ? new Set(pool) : null
  const sorted = (m: Map<Entry, number>) => [...m.entries()].sort((x, y) => x[1] - y[1]).map(([e]) => e)
  const all = [...new Set(q.split(/\s+/).filter(w => w.length >= 2))]
  if (all.length <= 1) return sorted(searchOne(ix, terms, all[0] ?? q, allowed))
  // Ganze Wendung zuerst (Glossar-Aliase aus mehreren Wörtern, exakte Themen), dann die Einzelwörter ohne Stoppwörter.
  const phrase = sorted(searchOne(ix, terms, q, allowed))
  const words = all.filter(w => !STOP.has(w))
  const seen = new Set(phrase)
  const rest = (): Entry[] => {
    if (words.length === 0) return []
    if (words.length === 1) return sorted(searchOne(ix, terms, words[0], allowed))
    return rankWords(ix, terms, words, allowed, pool.length)
  }
  return [...phrase, ...rest().filter(e => !seen.has(e))]
}

const STOP = new Set(['der', 'die', 'das', 'ein', 'eine', 'einen', 'einer', 'einem', 'ist', 'sind', 'was', 'wie', 'und', 'oder', 'mit', 'bei', 'im', 'in', 'am', 'an', 'zu', 'zum', 'zur', 'von', 'vom', 'fuer', 'den', 'dem', 'des', 'nicht', 'auf', 'aus', 'ich', 'man', 'wenn', 'wer', 'wo', 'es', 'so', 'ob'])

/** Mehrere Wörter: UND-Treffer zuerst, sonst ODER nach Trefferzahl, Wortlänge, Score. */
function rankWords(ix: Index, terms: GlossaryTerm[], words: string[], allowed: Set<Entry> | null, _poolSize: number): Entry[] {
  const per = words.map(w => {
    const m = searchOne(ix, terms, w, allowed)
    if (m.size) return m
    // Zusammensetzungen („Druckverband“): ohne Treffer das längste Endstück (Grundwort, mind. 6 Zeichen) versuchen.
    for (let i = 1; w.length - i >= 6; i++) {
      const tail = searchOne(ix, terms, w.slice(i), allowed)
      if (tail.size) return tail
    }
    return m
  })
  // Längere Wörter sind spezifischer als kurze („Druckverband“ vs. „anlegen“) und zählen mehr.
  const weight = words.map(w => w.length)
  const agg = new Map<Entry, { n: number; w: number; score: number }>()
  per.forEach((m, i) => {
    for (const [e, sc] of m) {
      const a = agg.get(e) ?? { n: 0, w: 0, score: 0 }
      a.n++; a.w += weight[i]; a.score += sc
      agg.set(e, a)
    }
  })
  const all = [...agg.entries()]
  const and = all.filter(([, a]) => a.n === words.length)
  if (and.length) return and.sort((a, b) => a[1].score - b[1].score).map(([e]) => e)
  return all.sort((a, b) => b[1].n - a[1].n || b[1].w - a[1].w || a[1].score / a[1].n - b[1].score / b[1].n).map(([e]) => e)
}
