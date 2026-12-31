import type { Vitals } from '../content/schema'

export type VitalStatus = 'ok' | 'warn' | 'crit'
export const STATUS_LABEL: Record<VitalStatus, string> = { ok: 'OK', warn: 'Achtung', crit: 'Kritisch' }
const RANK: Record<VitalStatus, number> = { ok: 0, warn: 1, crit: 2 }
const worst = (...s: VitalStatus[]): VitalStatus => s.reduce((a, b) => (RANK[b] > RANK[a] ? b : a))

/**
 * Schwellen für die Statusanzeige (Lernhilfe, keine medizinische Norm und keine Script-Vorgabe):
 *   Puls          kritisch <50 oder >130, Achtung <60 oder >100
 *   Blutdruck     systolisch kritisch <90 oder >180, Achtung <100 oder >140;
 *                 diastolisch kritisch <50 oder >120, Achtung <60 oder >90 (schlechtester Wert zählt)
 *   SpO₂          kritisch <90, Achtung <95
 *   Blutzucker    kritisch <70 oder >250, Achtung <80 oder >180 (mg/dL)
 *   Bewusstsein   wach OK, ansprechbar Achtung, reagiert auf Schmerz / bewusstlos kritisch
 */
const band = (v: number, critLo: number, critHi: number, warnLo: number, warnHi: number): VitalStatus =>
  v < critLo || v > critHi ? 'crit' : v < warnLo || v > warnHi ? 'warn' : 'ok'

export const pulsStatus = (v: number) => band(v, 50, 130, 60, 100)
export const bpStatus = (sys: number, dia: number) => worst(band(sys, 90, 180, 100, 140), band(dia, 50, 120, 60, 90))
export const spo2Status = (v: number) => band(v, 90, Infinity, 95, Infinity)
export const glucoseStatus = (v: number) => band(v, 70, 250, 80, 180)
export const consciousnessStatus = (b: Vitals['bewusstsein']): VitalStatus => (b === 'wach' ? 'ok' : b === 'ansprechbar' ? 'warn' : 'crit')

export const BEWUSSTSEIN_TEXT: Record<Vitals['bewusstsein'], string> = {
  wach: 'wach', ansprechbar: 'ansprechbar', schmerz: 'reagiert auf Schmerz', bewusstlos: 'bewusstlos',
}

/** Änderung gegenüber dem vorherigen Zustand (nur gesetzte Felder; Zahlen als Differenz). */
export interface VitalsDiff { puls?: number; sys?: number; dia?: number; spo2?: number; blutzucker?: number; bewusstsein?: boolean }

export function diffVitals(a: Vitals, b: Vitals): VitalsDiff {
  const d: VitalsDiff = {}
  const num = (k: 'puls' | 'sys' | 'dia' | 'spo2' | 'blutzucker') => {
    const x = a[k], y = b[k]
    if (x !== undefined && y !== undefined && x !== y) d[k] = y - x
  }
  num('puls'); num('sys'); num('dia'); num('spo2'); num('blutzucker')
  if (a.bewusstsein !== b.bewusstsein) d.bewusstsein = true
  return d
}

const fmt = (n: number) => `${n < 0 ? '−' : '+'}${Math.abs(n)}`

type Trend = 'good' | 'bad' | 'neutral'
/** Richtung relativ zum Normalbereich: Status besser = good, schlechter = bad, sonst neutral. */
const trend = (before: VitalStatus, after: VitalStatus): Trend => (RANK[after] < RANK[before] ? 'good' : RANK[after] > RANK[before] ? 'bad' : 'neutral')
const TREND_TEXT: Record<Trend, string> = { good: 'besser', bad: 'schlechter', neutral: 'unverändert im Status' }

function Delta({ n, suffix, t }: { n: number | undefined; suffix?: string; t: Trend }) {
  if (!n) return null
  return <span className={`vt-delta vt-delta-${t} mono`} aria-label={`Änderung ${fmt(n)}${suffix ? ` ${suffix}` : ''}, ${TREND_TEXT[t]}`}>{fmt(n)}{suffix && <span className="vt-delta-s"> {suffix}</span>}</span>
}

function Tile({ name, status, unit, children, delta }: { name: string; status: VitalStatus; unit?: string; children: React.ReactNode; delta?: React.ReactNode }) {
  return (
    <div className={`vt vt-${status}`} role="group" aria-label={name}>
      <div className="vt-head"><span className="label">{name}</span><span className={`vt-status vt-status-${status}`}>{STATUS_LABEL[status]}</span></div>
      <div className="vt-body"><span className="vt-val mono">{children}</span>{unit && <span className="vt-unit mono">{unit}</span>}{delta}</div>
    </div>
  )
}

/** Monitor mit Vitalwerten. SpO₂ und Blutzucker erscheinen nur, wenn das Szenario sie definiert. */
export function VitalsMonitor({ vitals, diff = {} }: { vitals: Vitals; diff?: VitalsDiff }) {
  const was = (k: 'puls' | 'sys' | 'dia' | 'spo2' | 'blutzucker') => (vitals[k] ?? 0) - (diff[k] ?? 0)
  const bpWas = bpStatus(was('sys'), was('dia'))
  return (
    <div className="vitals" role="group" aria-label="Vitalwerte">
      <Tile name="Puls" status={pulsStatus(vitals.puls)} unit="/min" delta={<Delta n={diff.puls} t={trend(pulsStatus(was('puls')), pulsStatus(vitals.puls))} />}>{vitals.puls}</Tile>
      <Tile name="Blutdruck" status={bpStatus(vitals.sys, vitals.dia)} unit="mmHg"
        delta={<><Delta n={diff.sys} suffix="sys" t={trend(bpWas, bpStatus(vitals.sys, vitals.dia))} /><Delta n={diff.dia} suffix="dia" t={trend(bpWas, bpStatus(vitals.sys, vitals.dia))} /></>}>{vitals.sys}/{vitals.dia}</Tile>
      {vitals.spo2 !== undefined && <Tile name="SpO₂" status={spo2Status(vitals.spo2)} unit="%" delta={<Delta n={diff.spo2} t={trend(spo2Status(was('spo2')), spo2Status(vitals.spo2))} />}>{vitals.spo2}</Tile>}
      {vitals.blutzucker !== undefined && <Tile name="Blutzucker" status={glucoseStatus(vitals.blutzucker)} unit="mg/dL" delta={<Delta n={diff.blutzucker} t={trend(glucoseStatus(was('blutzucker')), glucoseStatus(vitals.blutzucker))} />}>{vitals.blutzucker}</Tile>}
      <Tile name="Bewusstsein" status={consciousnessStatus(vitals.bewusstsein)}
        delta={diff.bewusstsein ? <span className="vt-delta vt-delta-neutral mono">geändert</span> : null}>
        <span className="vt-val-text">{BEWUSSTSEIN_TEXT[vitals.bewusstsein]}</span>
      </Tile>
    </div>
  )
}
