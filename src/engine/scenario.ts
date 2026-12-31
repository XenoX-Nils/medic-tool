import type { BodyPart, Scenario, Step, VitalDelta, Vitals } from '../content/schema'

export interface Feedback {
  richtig: boolean
  text: string
  soImScript?: string
}

/**
 * Zustand eines laufenden Szenarios (unveränderlich).
 * `geloest` gilt nur für den AKTUELLEN Schritt: Beim Weiterschalten wird es geleert.
 * Es enthält die `BodyPart`-Werte der bereits gefundenen Befunde des aktuellen Examine-Schritts.
 */
export interface ScenarioState {
  scenario: Scenario
  schritt: number
  vitals: Vitals
  fehler: number
  kritischeFehler: number
  geloest: Set<string>
  letztesFeedback?: Feedback
  fertig: boolean
}

const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n))

export function clampVitals(v: Vitals): Vitals {
  const out: Vitals = {
    ...v,
    puls: clamp(v.puls, 0, 250),
    sys: clamp(v.sys, 0, 260),
    dia: clamp(v.dia, 0, 200),
  }
  if (v.spo2 !== undefined) out.spo2 = clamp(v.spo2, 0, 100)
  if (v.blutzucker !== undefined) out.blutzucker = clamp(v.blutzucker, 20, 600)
  return out
}

function applyDelta(v: Vitals, d: VitalDelta | undefined): Vitals {
  if (!d) return v
  const n: Vitals = { ...v }
  if (d.puls !== undefined) n.puls += d.puls
  if (d.sys !== undefined) n.sys += d.sys
  if (d.dia !== undefined) n.dia += d.dia
  if (d.spo2 !== undefined && v.spo2 !== undefined) n.spo2 = v.spo2 + d.spo2
  if (d.blutzucker !== undefined && v.blutzucker !== undefined) n.blutzucker = v.blutzucker + d.blutzucker
  if (d.bewusstsein !== undefined) n.bewusstsein = d.bewusstsein
  return clampVitals(n)
}

export function start(s: Scenario): ScenarioState {
  return {
    scenario: s,
    schritt: 0,
    vitals: clampVitals(s.startVitals),
    fehler: 0,
    kritischeFehler: 0,
    geloest: new Set(),
    fertig: s.schritte.length === 0,
  }
}

export function aktuellerSchritt(st: ScenarioState): Step | undefined {
  return st.fertig ? undefined : st.scenario.schritte[st.schritt]
}

function advance(st: ScenarioState): Pick<ScenarioState, 'schritt' | 'fertig' | 'geloest'> {
  const next = st.schritt + 1
  return { schritt: next, fertig: next >= st.scenario.schritte.length, geloest: new Set() }
}

export function choose(st: ScenarioState, optionId: string): ScenarioState {
  const step = aktuellerSchritt(st)
  if (!step || step.kind === 'examine') return st
  const opt = (step.optionen as { id: string; richtig: boolean; kritisch?: boolean; feedback: string; soImScript?: string; delta?: VitalDelta }[])
    .find(o => o.id === optionId)
  if (!opt) return st
  const feedback: Feedback = { richtig: opt.richtig, text: opt.feedback }
  if (opt.soImScript !== undefined) feedback.soImScript = opt.soImScript
  const vitals = applyDelta(st.vitals, opt.delta)
  if (opt.richtig) return { ...st, vitals, letztesFeedback: feedback, ...advance(st) }
  return {
    ...st,
    vitals,
    fehler: st.fehler + 1,
    kritischeFehler: st.kritischeFehler + (opt.kritisch ? 1 : 0),
    letztesFeedback: feedback,
  }
}

export function examine(st: ScenarioState, part: BodyPart): ScenarioState {
  const step = aktuellerSchritt(st)
  if (!step || step.kind !== 'examine') return st
  const treffer = step.befunde.some(b => b.part === part)
  if (!treffer) return { ...st, letztesFeedback: { richtig: true, text: 'Hier ist nichts Auffälliges.' } }
  if (st.geloest.has(part)) return st
  const geloest = new Set(st.geloest).add(part)
  const feedback: Feedback = { richtig: true, text: 'Befund gefunden.' }
  if (step.befunde.every(b => geloest.has(b.part))) return { ...st, letztesFeedback: feedback, ...advance(st) }
  return { ...st, geloest, letztesFeedback: feedback }
}
