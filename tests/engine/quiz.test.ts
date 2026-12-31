import { describe, it, expect } from 'vitest'
import { drawQuiz, gradeQuiz, PASS_THRESHOLD, DEFAULT_COUNT } from '../../src/engine/quiz'
import type { Question } from '../../src/content/schema'

function mulberry32(seed: number) {
  let a = seed
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const mk = (i: number, o: Partial<Question> = {}): Question => ({
  id: `q${i}`, script: 'are', thema: 'verletzung', frage: `Frage ${i}`,
  optionen: [{ id: 'a', text: 'A' }, { id: 'b', text: 'B' }, { id: 'c', text: 'C' }, { id: 'd', text: 'D' }],
  richtig: ['a'], erklaerung: 'Darum', entryRefs: [], ...o,
})
const pool = (n: number) => Array.from({ length: n }, (_, i) => mk(i))

describe('drawQuiz', () => {
  it('Konstanten', () => { expect(PASS_THRESHOLD).toBe(0.8); expect(DEFAULT_COUNT).toBe(15) })

  it('Pool von 7 Fragen, count 15 → 7 Fragen, keine doppelt', () => {
    const q = drawQuiz(pool(7), { count: 15, rng: mulberry32(1) })
    expect(q).toHaveLength(7)
    expect(new Set(q.map(x => x.id)).size).toBe(7)
  })

  it('count 30 wird auf 20 begrenzt, count 3 auf 10', () => {
    expect(drawQuiz(pool(40), { count: 30, rng: mulberry32(1) })).toHaveLength(20)
    expect(drawQuiz(pool(40), { count: 3, rng: mulberry32(1) })).toHaveLength(10)
    expect(drawQuiz(pool(40), { rng: mulberry32(1) })).toHaveLength(15)
  })

  it('gleicher rng-Seed → gleiche Reihenfolge', () => {
    const a = drawQuiz(pool(40), { rng: mulberry32(42) })
    const b = drawQuiz(pool(40), { rng: mulberry32(42) })
    const c = drawQuiz(pool(40), { rng: mulberry32(43) })
    expect(a).toEqual(b)
    expect(a.map(x => x.id)).not.toEqual(c.map(x => x.id))
  })

  it('filtert nach Thema', () => {
    const p = [...pool(12), mk(100, { thema: 'item' }), mk(101, { thema: 'item' })]
    const q = drawQuiz(p, { thema: 'item', rng: mulberry32(1) })
    expect(q.map(x => x.id).sort()).toEqual(['q100', 'q101'])
  })

  it('mischt Optionen als Kopien und verändert den Pool nicht', () => {
    const p = pool(12)
    const snapshot = structuredClone(p)
    const q = drawQuiz(p, { rng: mulberry32(7) })
    expect(p).toEqual(snapshot)
    q.forEach(x => {
      const orig = p.find(o => o.id === x.id)!
      expect(x).not.toBe(orig)
      expect(x.optionen).not.toBe(orig.optionen)
      expect([...x.optionen].sort((m, n) => m.id.localeCompare(n.id))).toEqual(orig.optionen)
    })
    expect(q.some(x => x.optionen.map(o => o.id).join('') !== 'abcd')).toBe(true)
  })
})

describe('gradeQuiz', () => {
  const quiz = pool(15)
  const answers = (right: number) => Object.fromEntries(quiz.map((q, i) => [q.id, i < right ? ['a'] : ['b']]))

  it('12 von 15 richtig = 80 % → bestanden; 11 von 15 → nicht', () => {
    const ok = gradeQuiz(quiz, answers(12))
    expect(ok).toMatchObject({ richtig: 12, gesamt: 15, prozent: 80, bestanden: true })
    expect(ok.falsch).toHaveLength(3)
    expect(gradeQuiz(quiz, answers(11)).bestanden).toBe(false)
  })

  it('Mehrfachauswahl: nur exakt richtige Menge zählt', () => {
    const m = mk(1, { richtig: ['a', 'c'] })
    expect(gradeQuiz([m], { q1: ['c', 'a'] }).richtig).toBe(1)
    expect(gradeQuiz([m], { q1: ['a'] }).richtig).toBe(0)
    expect(gradeQuiz([m], { q1: ['a', 'b', 'c'] }).richtig).toBe(0)
    expect(gradeQuiz([m], { q1: ['a'] }).falsch[0].gegeben).toEqual(['a'])
  })

  it('unbeantwortete Frage ist falsch; leerer Test ergibt 0 %', () => {
    expect(gradeQuiz([mk(1)], {}).falsch).toHaveLength(1)
    expect(gradeQuiz([], {})).toMatchObject({ prozent: 0, bestanden: false })
  })
})
