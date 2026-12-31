import type { Category, Question } from '../content/schema'

export const PASS_THRESHOLD = 0.8
export const DEFAULT_COUNT = 15
export const MIN_COUNT = 10
export const MAX_COUNT = 20

/** Fisher–Yates auf einer Kopie. */
function shuffled<T>(items: readonly T[], rng: () => number): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export const clampCount = (n: number) => Math.min(MAX_COUNT, Math.max(MIN_COUNT, Math.round(Number.isFinite(n) ? n : DEFAULT_COUNT)))

/** Zieht Fragen ohne Duplikate und mischt die Optionen (Kopien, der Pool bleibt unverändert). */
export function drawQuiz(pool: Question[], opts: { thema?: Category; count?: number; rng?: () => number } = {}): Question[] {
  const rng = opts.rng ?? Math.random
  const candidates = opts.thema ? pool.filter(q => q.thema === opts.thema) : pool
  const count = clampCount(opts.count ?? DEFAULT_COUNT)
  return shuffled(candidates, rng).slice(0, count).map(q => ({ ...q, optionen: shuffled(q.optionen, rng).map(o => ({ ...o })) }))
}

export interface QuizResult {
  richtig: number
  gesamt: number
  prozent: number
  bestanden: boolean
  falsch: { frage: Question; gegeben: string[] }[]
}

export const isCorrect = (q: Question, given: string[] = []) =>
  given.length === q.richtig.length && q.richtig.every(id => given.includes(id)) && new Set(given).size === given.length

export function gradeQuiz(quiz: Question[], answers: Record<string, string[]>): QuizResult {
  const falsch: QuizResult['falsch'] = []
  let richtig = 0
  for (const q of quiz) {
    const gegeben = answers[q.id] ?? []
    if (isCorrect(q, gegeben)) richtig++
    else falsch.push({ frage: q, gegeben })
  }
  const gesamt = quiz.length
  return {
    richtig, gesamt, falsch,
    prozent: gesamt ? Math.round((richtig / gesamt) * 100) : 0,
    bestanden: gesamt > 0 && richtig / gesamt >= PASS_THRESHOLD - 1e-9,
  }
}
