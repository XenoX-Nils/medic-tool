import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { useBusy } from '../../app/busy'
import { useContent, useSettings } from '../../app/settings'
import { GlossaryText } from '../../components/GlossaryText'
import { CATEGORY_LABEL } from '../reference/EntryDetail'
import { CategorySchema, type Category, type Question } from '../../content/schema'
import { loadProgress, recordTest, type TestResult } from '../../engine/progress'
import { TestHistory } from './TestHistory'
import { DEFAULT_COUNT, MAX_COUNT, MIN_COUNT, PASS_THRESHOLD, clampCount, drawQuiz, gradeQuiz, isCorrect } from '../../engine/quiz'
import './quiz.css'

interface Run { quiz: Question[]; thema: Category | null; requested: number; practice: boolean }
type Phase = { kind: 'setup' } | { kind: 'run'; run: Run } | { kind: 'result'; run: Run; answers: Record<string, string[]> }

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F']
const isMulti = (q: Question) => q.richtig.length > 1

export function QuizPage() {
  const [phase, setPhase] = useState<Phase>({ kind: 'setup' })
  useBusy(phase.kind === 'run')
  const start = (pool: Question[], thema: Category | null, requested: number, practice = false) => {
    const quiz = drawQuiz(pool, { thema: thema ?? undefined, count: requested })
    if (quiz.length === 0) return
    setPhase({ kind: 'run', run: { quiz, thema, requested, practice } })
  }
  if (phase.kind === 'setup') return <Setup onStart={start} />
  if (phase.kind === 'run') {
    return <Question_ key={phase.run.quiz.map(q => q.id).join('|')} run={phase.run}
      onAbort={() => setPhase({ kind: 'setup' })}
      onDone={answers => setPhase({ kind: 'result', run: phase.run, answers })} />
  }
  const { run, answers } = phase
  return <Result run={run} answers={answers}
    onNew={() => setPhase({ kind: 'setup' })}
    onRetryWrong={pool => start(pool, run.thema, MAX_COUNT, true)} />
}

function Setup({ onStart }: { onStart: (pool: Question[], thema: Category | null, count: number) => void }) {
  const { questions } = useContent()
  const { store, settings } = useSettings()
  const [tests, setTests] = useState<TestResult[]>([])
  useEffect(() => { let off = false; loadProgress(store, settings.script!).then(p => { if (!off) setTests(p.tests) }); return () => { off = true } }, [store, settings.script])
  const themen = useMemo(() => CategorySchema.options.filter(c => questions.some(q => q.thema === c)), [questions])
  const [thema, setThema] = useState<Category | ''>('')
  const [count, setCount] = useState(DEFAULT_COUNT)
  const available = thema ? questions.filter(q => q.thema === thema).length : questions.length
  const short = available < count
  return (
    <div className="page quiz">
      <div className="stack-sm">
        <h1>Wissenstest</h1>
        <p>Teste dein Wissen zum aktiven Script. Bestanden ab {Math.round(PASS_THRESHOLD * 100)} %.</p>
      </div>
      <form className="panel stack quiz-setup" onSubmit={e => { e.preventDefault(); onStart(questions, thema || null, count) }}>
        <div className="stack-sm">
          <label htmlFor="quiz-thema" className="label">Thema</label>
          <select id="quiz-thema" className="input" value={thema} onChange={e => setThema(e.target.value as Category | '')}>
            <option value="">Alle Themen</option>
            {themen.map(c => <option key={c} value={c}>{CATEGORY_LABEL[c]}</option>)}
          </select>
        </div>
        <div className="stack-sm">
          <label htmlFor="quiz-count" className="label">Anzahl Fragen: <span className="mono">{count}</span></label>
          <input id="quiz-count" className="quiz-range" type="range" min={MIN_COUNT} max={MAX_COUNT} step={1} value={count}
            onChange={e => setCount(clampCount(Number(e.target.value)))} />
        </div>
        <p role="status" className="small">
          {available} {available === 1 ? 'Frage' : 'Fragen'} verfügbar.
          {short && <> Es gibt nur {available} {available === 1 ? 'Frage' : 'Fragen'} zu diesem Thema, du bekommst alle davon.</>}
        </p>
        <div><button type="submit" className="btn pri" disabled={available === 0}>Test starten</button></div>
      </form>
      <div className="panel"><TestHistory tests={tests} /></div>
    </div>
  )
}

function Question_({ run, onAbort, onDone }: { run: Run; onAbort: () => void; onDone: (a: Record<string, string[]>) => void }) {
  const { quiz } = run
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string[]>>({})
  const [sel, setSel] = useState<string[]>([])
  const [checked, setChecked] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const headRef = useRef<HTMLHeadingElement>(null)
  const feedbackRef = useRef<HTMLDivElement>(null)
  const confirmRef = useRef<HTMLHeadingElement>(null)
  const q = quiz[index]
  const multi = isMulti(q)
  const last = index === quiz.length - 1
  const ok = checked && isCorrect(q, answers[q.id])

  const toggle = (id: string) => {
    if (checked) return
    setSel(s => multi ? (s.includes(id) ? s.filter(x => x !== id) : [...s, id]) : [id])
  }
  const check = () => {
    if (checked || sel.length === 0) return
    setAnswers(a => ({ ...a, [q.id]: sel }))
    setChecked(true)
  }
  const next = () => {
    if (last) { onDone(answers); return }
    setIndex(i => i + 1); setSel([]); setChecked(false)
  }

  useEffect(() => { headRef.current?.focus() }, [index])
  useEffect(() => { if (checked) feedbackRef.current?.focus() }, [checked])
  useEffect(() => { if (confirm) confirmRef.current?.focus() }, [confirm])

  // Tastatur: A–D wählt, Enter prüft bzw. geht weiter.
  const keyRef = useRef<(e: KeyboardEvent) => void>(undefined)
  keyRef.current = e => {
    if (confirm || e.ctrlKey || e.metaKey || e.altKey) return
    const t = e.target as HTMLElement
    if (t.closest('button, a, select, textarea, input[type="text"], input[type="range"]')) return
    if (e.key === 'Enter') { e.preventDefault(); checked ? next() : check(); return }
    const i = LETTERS.indexOf(e.key.toUpperCase())
    if (e.key.length === 1 && i >= 0 && i < q.optionen.length) toggle(q.optionen[i].id)
  }
  useEffect(() => {
    const h = (e: KeyboardEvent) => keyRef.current?.(e)
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [])

  return (
    <div className="page quiz">
      <div className="row-between quiz-top">
        {run.practice && <span className="label">Übung: nur Fehler, wird nicht gewertet</span>}
        <h1 ref={headRef} tabIndex={-1} className="quiz-count">Frage {index + 1} von {quiz.length}</h1>
        <button type="button" className="btn" onClick={() => setConfirm(true)}>Test beenden</button>
      </div>
      <ol className="quiz-steps" aria-label="Fortschritt">
        {quiz.map((x, i) => {
          const state = i < index || (i === index && checked) ? (isCorrect(x, answers[x.id]) ? 'richtig' : 'falsch') : i === index ? 'aktuell' : 'offen'
          return <li key={x.id} className={`s-${state}`} aria-label={`Frage ${i + 1}: ${{ richtig: 'richtig', falsch: 'falsch', aktuell: 'aktuell', offen: 'offen' }[state]}`} />
        })}
      </ol>
      {!run.practice && run.quiz.length < run.requested && (
        <p className="muted small" role="note">Es gibt nur {quiz.length} {quiz.length === 1 ? 'Frage' : 'Fragen'} zu dieser Auswahl, du bekommst alle davon.</p>
      )}
      {confirm && (
        <div className="panel danger stack" role="alertdialog" aria-labelledby="quiz-confirm-h">
          <h2 id="quiz-confirm-h" ref={confirmRef} tabIndex={-1}>Test wirklich beenden?</h2>
          <p>Der Lauf wird verworfen und nicht gespeichert.</p>
          <div className="row-gap">
            <button type="button" className="btn danger-btn" onClick={onAbort}>Ja, beenden</button>
            <button type="button" className="btn" onClick={() => setConfirm(false)}>Weiter testen</button>
          </div>
        </div>
      )}
      <div className="panel stack">
        <fieldset className="quiz-fs" aria-labelledby={`q-${q.id}`}>
          <legend id={`q-${q.id}`} className="quiz-q"><GlossaryText text={q.frage} /></legend>
          {multi && <p className="label quiz-hint">Mehrere Antworten möglich</p>}
          <div className="quiz-opts">
            {q.optionen.map((o, i) => {
              const chosen = (checked ? answers[q.id] : sel).includes(o.id)
              const right = q.richtig.includes(o.id)
              const cls = checked ? (right ? 'right' : chosen ? 'wrong' : '') : chosen ? 'on' : ''
              return (
                <div key={o.id} className={`quiz-opt ${cls}`}
                  onClick={e => { if (!(e.target as HTMLElement).closest('.gl-wrap, input')) toggle(o.id) }}>
                  <input type={multi ? 'checkbox' : 'radio'} name={`opt-${q.id}`} checked={chosen} disabled={checked}
                    aria-labelledby={`o-${q.id}-${o.id}`} onChange={() => toggle(o.id)} />
                  <span className="mono quiz-letter" aria-hidden="true">{LETTERS[i]}</span>
                  <span id={`o-${q.id}-${o.id}`} className="quiz-opt-text"><GlossaryText text={o.text} /></span>
                  {checked && right && <span className="quiz-mark ok">✓ Richtig</span>}
                  {checked && chosen && !right && <span className="quiz-mark crit">✗ Deine Wahl</span>}
                </div>
              )
            })}
          </div>
        </fieldset>
        {checked && (
          <div ref={feedbackRef} tabIndex={-1} className={`quiz-fb ${ok ? 'ok' : 'bad'}`} role="status">
            <strong>{ok ? '✓ Richtig' : '✗ Falsch'}</strong>
            <p><GlossaryText text={q.erklaerung} /></p>
          </div>
        )}
        <div className="row-between">
          <span className="muted small">Bestanden ab {Math.round(PASS_THRESHOLD * 100)} % · Tasten A–{LETTERS[q.optionen.length - 1]} wählen, Enter {checked ? 'weiter' : 'prüft'}</span>
          {checked
            ? <button type="button" className="btn pri" onClick={next}>{last ? 'Zum Ergebnis' : 'Weiter'}</button>
            : <button type="button" className="btn pri" disabled={sel.length === 0} onClick={check}>Antwort prüfen</button>}
        </div>
      </div>
    </div>
  )
}

function Result({ run, answers, onNew, onRetryWrong }: { run: Run; answers: Record<string, string[]>; onNew: () => void; onRetryWrong: (pool: Question[]) => void }) {
  const { store, settings } = useSettings()
  const { entries } = useContent()
  const script = settings.script!
  const grade = useMemo(() => gradeQuiz(run.quiz, answers), [run, answers])
  const [saved, setSaved] = useState(false)
  const [failed, setFailed] = useState(false)
  const headRef = useRef<HTMLHeadingElement>(null)
  const done = useRef(false)

  useEffect(() => {
    headRef.current?.focus()
    if (done.current || run.practice) return
    done.current = true
    const themen = CategorySchema.options.map(c => {
      const qs = run.quiz.filter(q => q.thema === c)
      return { thema: c, gesamt: qs.length, richtig: qs.filter(q => isCorrect(q, answers[q.id])).length }
    }).filter(t => t.gesamt > 0)
    recordTest(store, script, { datum: new Date().toISOString(), thema: run.thema, prozent: grade.prozent, bestanden: grade.bestanden, themen })
      .then(() => setSaved(true), () => setFailed(true))
  }, [store, script, run, grade, answers])

  const perThema = CategorySchema.options.map(c => {
    const qs = run.quiz.filter(q => q.thema === c)
    return { c, gesamt: qs.length, richtig: qs.filter(q => isCorrect(q, answers[q.id])).length }
  }).filter(t => t.gesamt > 0)
  const title = (id: string) => entries.find(e => e.id === id)?.titel

  return (
    <div className="page quiz">
      <h1 ref={headRef} tabIndex={-1}>{run.practice ? 'Übung abgeschlossen' : 'Ergebnis'}</h1>
      <div className="panel stack">
        <div className="row-gap quiz-score">
          <span className="mono big">{grade.prozent} %</span>
          {!run.practice && <span className={`quiz-badge ${grade.bestanden ? 'ok' : 'crit'}`}>{grade.bestanden ? '✓ Bestanden' : '✗ Nicht bestanden'}</span>}
        </div>
        <p>{grade.richtig} von {grade.gesamt} richtig</p>
        <div className="quiz-meter" role="img" aria-label={`${grade.prozent} Prozent, Bestehensgrenze ${Math.round(PASS_THRESHOLD * 100)} Prozent`}>
          <span className={`quiz-meter-fill ${grade.bestanden ? 'ok' : 'bad'}`} style={{ width: `${grade.prozent}%` }} />
          <span className="quiz-meter-mark" style={{ left: `${PASS_THRESHOLD * 100}%` }} />
        </div>
        {run.practice
          ? <span className="muted small">Übung: wird nicht im Verlauf gespeichert.</span>
          : <span className="muted small">Bestanden ab {Math.round(PASS_THRESHOLD * 100)} % (Markierung)</span>}
        {failed && <p className="crit small" role="alert">Das Ergebnis konnte nicht gespeichert werden.</p>}
        {saved && <p className="muted small" role="status">Ergebnis gespeichert.</p>}
      </div>
      <div className="panel stack-sm">
        <h2>Nach Thema</h2>
        <ul className="quiz-list" aria-label="Ergebnis nach Thema">
          {perThema.map(t => <li key={t.c} className="row"><span>{CATEGORY_LABEL[t.c]}</span><span className="mono">{t.richtig} / {t.gesamt}</span></li>)}
        </ul>
      </div>
      {grade.falsch.length > 0 && (
        <div className="stack">
          <h2>Falsch beantwortet</h2>
          <ul className="quiz-list stack" aria-label="Falsche Antworten">
            {grade.falsch.map(({ frage, gegeben }) => {
              const text = (ids: string[]) => ids.map(id => frage.optionen.find(o => o.id === id)?.text).filter(Boolean)
              const given = text(gegeben)
              return (
                <li key={frage.id} className="panel stack-sm">
                  <strong><GlossaryText text={frage.frage} /></strong>
                  <div className="quiz-ans bad"><span className="label">Deine Antwort</span>{given.length ? given.map((t, i) => <span key={i}>✗ <GlossaryText text={t!} /></span>) : <span>✗ keine Antwort</span>}</div>
                  <div className="quiz-ans good"><span className="label">Richtig</span>{text(frage.richtig).map((t, i) => <span key={i}>✓ <GlossaryText text={t!} /></span>)}</div>
                  <p><GlossaryText text={frage.erklaerung} /></p>
                  {frage.entryRefs.filter(title).map(id => <Link key={id} to={`/nachschlagen/${id}`} className="small">Zum Eintrag: {title(id)}</Link>)}
                </li>
              )
            })}
          </ul>
        </div>
      )}
      <div className="row-gap">
        <button type="button" className="btn pri" onClick={onNew}>Neuer Test</button>
        {grade.falsch.length > 0 && <button type="button" className="btn" onClick={() => onRetryWrong(grade.falsch.map(f => f.frage))}>Nur Fehler üben</button>}
        <Link to="/" className="btn">Zur Übersicht</Link>
      </div>
    </div>
  )
}
