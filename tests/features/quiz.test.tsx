import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, within, fireEvent } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { memoryStore } from '../../src/engine/storage'
import { loadProgress } from '../../src/engine/progress'
import { SettingsProvider } from '../../src/app/settings'
import { AppRoutes } from '../../src/app/routes'
import { loadBundle } from '../../src/content/load'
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

async function setup(script: 'are' | 'sky' = 'are', path = '/test') {
  const store = memoryStore()
  await store.set('settings', { script, hotkey: 'CommandOrControl+Shift+M', alwaysOnTop: false })
  render(
    <SettingsProvider store={store}>
      <MemoryRouter initialEntries={[path]}><AppRoutes /></MemoryRouter>
    </SettingsProvider>,
  )
  return store
}

const bundles = { are: loadBundle('are'), sky: loadBundle('sky') }
const current = (script: 'are' | 'sky'): Question => {
  const legend = screen.getByRole('group').querySelector('legend')!
  const q = bundles[script].questions.find(x => x.frage === legend.textContent)
  if (!q) throw new Error(`Frage nicht gefunden: ${legend.textContent}`)
  return q
}
async function pick(user: UserEvent, script: 'are' | 'sky', correct: boolean) {
  const q = current(script)
  const ids = correct ? q.richtig : [q.optionen.find(o => !q.richtig.includes(o.id))!.id]
  for (const id of ids) {
    const text = q.optionen.find(o => o.id === id)!.text
    await user.click(screen.getByLabelText((_, el) => el?.tagName === 'INPUT' && el.getAttribute('aria-labelledby') !== null && document.getElementById(el.getAttribute('aria-labelledby')!)?.textContent === text))
  }
  await user.click(screen.getByRole('button', { name: 'Antwort prüfen' }))
}
/** Beantwortet alle Fragen; `correctFor(i)` entscheidet je Frage. */
async function runAll(user: UserEvent, script: 'are' | 'sky', correctFor: (i: number) => boolean = () => true) {
  for (let i = 0; ; i++) {
    await pick(user, script, correctFor(i))
    const weiter = screen.queryByRole('button', { name: 'Weiter' })
    if (weiter) await user.click(weiter)
    else { await user.click(screen.getByRole('button', { name: 'Zum Ergebnis' })); return i + 1 }
  }
}

afterEach(() => vi.restoreAllMocks())

describe('Wissenstest', { timeout: 30000 }, () => {
  it('Startseite bietet nur Themen mit Fragen des aktiven Scripts und zeigt die Anzahl', async () => {
    await setup('sky')
    const sel = await screen.findByLabelText('Thema')
    const opts = within(sel).getAllByRole('option').map(o => o.textContent)
    expect(opts[0]).toBe('Alle Themen')
    expect(opts).toHaveLength(1 + new Set(bundles.sky.questions.map(q => q.thema)).size)
    expect(screen.getByText(new RegExp(`${bundles.sky.questions.length} Fragen verfügbar`))).toBeInTheDocument()
    expect(screen.getByLabelText(/Anzahl Fragen/)).toHaveValue('15')
  })

  it('Pool kleiner als gewünscht: alle Fragen, mit Hinweis', async () => {
    const user = userEvent.setup()
    await setup('are')
    const n = bundles.are.questions.filter(q => q.thema === 'befehl').length
    expect(n).toBeLessThan(10)
    await user.selectOptions(await screen.findByLabelText('Thema'), 'befehl')
    expect(screen.getByText(new RegExp(`nur ${n} Fragen`))).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Test starten' }))
    expect(screen.getByRole('heading', { name: `Frage 1 von ${n}` })).toBeInTheDocument()
    expect(screen.getByRole('note')).toHaveTextContent(new RegExp(`nur ${n} Fragen`))
  })

  it('Anzahl lässt sich im Bereich 10–20 einstellen', async () => {
    const user = userEvent.setup()
    await setup('are')
    fireEvent.change(await screen.findByLabelText(/Anzahl Fragen/), { target: { value: '12' } })
    await user.click(screen.getByRole('button', { name: 'Test starten' }))
    expect(screen.getByRole('heading', { name: 'Frage 1 von 12' })).toBeInTheDocument()
  })

  it('Einzelauswahl: Radios; Antwort prüfen gibt Feedback, markiert Richtig mit Text und erklärt', async () => {
    const user = userEvent.setup()
    vi.spyOn(Math, 'random').mockImplementation(mulberry32(5))
    await setup('are')
    await user.click(await screen.findByRole('button', { name: 'Test starten' }))
    const q = current('are')
    expect(screen.getByRole('button', { name: 'Antwort prüfen' })).toBeDisabled()
    const multi = q.richtig.length > 1
    expect(screen.getAllByRole(multi ? 'checkbox' : 'radio')).toHaveLength(q.optionen.length)
    await pick(user, 'are', false)
    expect(screen.getByText('✗ Falsch')).toBeInTheDocument()
    expect(screen.getByText('✓ Richtig')).toBeInTheDocument()
    expect(screen.getByText('✗ Deine Wahl')).toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent(q.erklaerung)
    expect(screen.getByRole('status')).toHaveFocus()
    await user.click(screen.getByRole('button', { name: 'Weiter' }))
    expect(screen.getByRole('heading', { name: /^Frage 2 von/ })).toHaveFocus()
  })

  it('Mehrfachauswahl zeigt Checkboxen und den Hinweis „Mehrere Antworten möglich“', async () => {
    const user = userEvent.setup()
    vi.spyOn(Math, 'random').mockImplementation(mulberry32(9))
    await setup('sky')
    await user.click(await screen.findByRole('button', { name: 'Test starten' }))
    for (let i = 0; i < 20; i++) {
      if (screen.queryByText('Mehrere Antworten möglich')) break
      await pick(user, 'sky', true)
      await user.click(screen.getByRole('button', { name: /^(Weiter|Zum Ergebnis)$/ }))
    }
    expect(screen.getByText('Mehrere Antworten möglich')).toBeInTheDocument()
    expect(screen.getAllByRole('checkbox').length).toBeGreaterThan(1)
    expect(screen.queryByRole('radio')).not.toBeInTheDocument()
  })

  it('Tastatur: Buchstabe wählt, Enter prüft, Enter geht weiter', async () => {
    const user = userEvent.setup()
    vi.spyOn(Math, 'random').mockImplementation(mulberry32(3))
    await setup('are')
    await user.click(await screen.findByRole('button', { name: 'Test starten' }))
    const q = current('are')
    expect(q.richtig).toHaveLength(1)
    await user.keyboard('b')
    expect(screen.getAllByRole('radio')[1]).toBeChecked()
    await user.keyboard('{Enter}')
    expect(screen.getByRole('status')).toBeInTheDocument()
    await user.keyboard('{Enter}')
    expect(screen.getByRole('heading', { name: /^Frage 2 von/ })).toBeInTheDocument()
  })

  it('„Test beenden“ verlangt Bestätigung, verwirft den Lauf und speichert nichts', async () => {
    const user = userEvent.setup()
    const store = await setup('are')
    await user.click(await screen.findByRole('button', { name: 'Test starten' }))
    await user.click(screen.getByRole('button', { name: 'Test beenden' }))
    await user.click(screen.getByRole('button', { name: 'Weiter testen' }))
    expect(screen.getByRole('heading', { name: /^Frage 1 von/ })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Test beenden' }))
    await user.click(screen.getByRole('button', { name: 'Ja, beenden' }))
    expect(await screen.findByRole('button', { name: 'Test starten' })).toBeInTheDocument()
    expect((await loadProgress(store, 'are')).tests).toHaveLength(0)
  })

  it('Ergebnis landet im Verlauf des aktiven Scripts', async () => {
    const user = userEvent.setup()
    const store = await setup('sky')
    await user.click(await screen.findByRole('button', { name: 'Test starten' }))
    const n = await runAll(user, 'sky')
    expect(n).toBe(15)
    expect(await screen.findByText(`${n} von ${n} richtig`)).toBeInTheDocument()
    expect(screen.getByText('100 %')).toBeInTheDocument()
    expect(screen.getByText('✓ Bestanden')).toBeInTheDocument()
    const p = await loadProgress(store, 'sky')
    expect(p.tests).toHaveLength(1)
    expect(p.tests[0]).toMatchObject({ thema: null, prozent: 100, bestanden: true })
    expect(Number.isNaN(Date.parse(p.tests[0].datum))).toBe(false)
    expect((await loadProgress(store, 'are')).tests).toHaveLength(0)
  })

  it('gewähltes Thema wird mit dem Ergebnis gespeichert', async () => {
    const user = userEvent.setup()
    const store = await setup('are')
    await user.selectOptions(await screen.findByLabelText('Thema'), 'medikament')
    await user.click(screen.getByRole('button', { name: 'Test starten' }))
    await runAll(user, 'are', i => i % 2 === 0)
    await screen.findByRole('heading', { name: 'Ergebnis' })
    const t = (await loadProgress(store, 'are')).tests[0]
    expect(t.thema).toBe('medikament')
    expect(t.bestanden).toBe(false)
  })

  it('Auswertung listet falsche Antworten mit Erklärung und Link zum Eintrag', async () => {
    const user = userEvent.setup()
    await setup('sky')
    await user.click(await screen.findByRole('button', { name: 'Test starten' }))
    await runAll(user, 'sky', () => false)
    expect(await screen.findByText('✗ Nicht bestanden')).toBeInTheDocument()
    const list = screen.getByRole('list', { name: 'Falsche Antworten' })
    const items = within(list).getAllByRole('listitem')
    expect(items).toHaveLength(15)
    const q = bundles.sky.questions.find(x => x.entryRefs.length > 0 && items.some(li => li.textContent!.includes(x.erklaerung) && li.textContent!.includes(x.frage)))!
    const li = items.find(el => el.textContent!.includes(q.erklaerung))!
    expect(within(li).getByText('Deine Antwort')).toBeInTheDocument()
    expect(within(li).getByText('Richtig')).toBeInTheDocument()
    const entry = bundles.sky.entries.find(e => e.id === q.entryRefs[0])!
    expect(within(li).getByRole('link', { name: `Zum Eintrag: ${entry.titel}` })).toHaveAttribute('href', `/nachschlagen/${entry.id}`)
    expect(within(screen.getByRole('list', { name: 'Ergebnis nach Thema' })).getAllByRole('listitem').length).toBeGreaterThan(0)
  })

  it('„Nur Fehler üben“ startet einen neuen Test aus den falsch beantworteten Fragen', async () => {
    const user = userEvent.setup()
    await setup('are')
    await user.click(await screen.findByRole('button', { name: 'Test starten' }))
    await runAll(user, 'are', i => i >= 3)
    await user.click(await screen.findByRole('button', { name: 'Nur Fehler üben' }))
    expect(screen.getByRole('heading', { name: 'Frage 1 von 3' })).toBeInTheDocument()
  })

  it('Fehler-Übung wird nicht gewertet und nicht gespeichert', async () => {
    const user = userEvent.setup()
    const store = await setup('are')
    await user.click(await screen.findByRole('button', { name: 'Test starten' }))
    await runAll(user, 'are', i => i >= 3)
    await screen.findByRole('heading', { name: 'Ergebnis' })
    await user.click(screen.getByRole('button', { name: 'Nur Fehler üben' }))
    expect(screen.queryByRole('note')).not.toBeInTheDocument()
    await runAll(user, 'are')
    expect(await screen.findByRole('heading', { name: 'Übung abgeschlossen' })).toBeInTheDocument()
    expect(screen.queryByText(/Bestanden/)).not.toBeInTheDocument()
    const tests = (await loadProgress(store, 'are')).tests
    expect(tests).toHaveLength(1)
    expect(tests[0].prozent).toBe(80)
  })

  it('„Neuer Test“ führt zur Auswahl, „Zur Übersicht“ zur Startseite', async () => {
    const user = userEvent.setup()
    await setup('are')
    await user.click(await screen.findByRole('button', { name: 'Test starten' }))
    await runAll(user, 'are')
    await user.click(await screen.findByRole('button', { name: 'Neuer Test' }))
    expect(screen.getByRole('button', { name: 'Test starten' })).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Test starten' }))
    await runAll(user, 'are')
    await user.click(await screen.findByRole('link', { name: 'Zur Übersicht' }))
    expect(await screen.findByRole('heading', { name: 'Dein Lernstand' })).toBeInTheDocument()
  })
})
