import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { memoryStore } from '../../src/engine/storage'
import { loadProgress, recordTest } from '../../src/engine/progress'
import { SettingsProvider } from '../../src/app/settings'
import { AppRoutes } from '../../src/app/routes'

async function setup(path: string, seed: (s: ReturnType<typeof memoryStore>) => Promise<void> = async () => {}) {
  const store = memoryStore()
  await store.set('settings', { script: 'sky', hotkey: 'CommandOrControl+Alt+M', alwaysOnTop: false, autoUpdate: true })
  await seed(store)
  render(<SettingsProvider store={store}><MemoryRouter initialEntries={[path]}><AppRoutes /></MemoryRouter></SettingsProvider>)
  return store
}
const iso = (d: number) => new Date(2026, 11, d, 12, 0).toISOString()

describe('Testverlauf und Fortschritt je Thema', () => {
  it('Startseite: „Fragen nach Thema“ zeigt letzten Stand je Thema, ohne Test „noch offen“', async () => {
    await setup('/', async s => {
      await recordTest(s, 'sky', { datum: iso(1), thema: null, prozent: 50, bestanden: false, themen: [{ thema: 'item', richtig: 1, gesamt: 4 }, { thema: 'befehl', richtig: 1, gesamt: 1 }] })
      await recordTest(s, 'sky', { datum: iso(2), thema: 'item', prozent: 75, bestanden: false, themen: [{ thema: 'item', richtig: 3, gesamt: 4 }] })
    })
    expect(await screen.findByText('Fragen nach Thema')).toBeInTheDocument()
    expect(await screen.findByText('3/4')).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Item im letzten Test' })).toHaveAttribute('aria-valuenow', '75')
    expect(screen.getByRole('progressbar', { name: 'Befehl im letzten Test' })).toHaveAttribute('aria-valuenow', '100')
    expect(screen.getAllByText('noch offen').length).toBeGreaterThan(0)
  })

  it('Startseite: Verlauf mit Datum, Prozent und Bestanden, neueste zuerst', async () => {
    await setup('/', async s => {
      await recordTest(s, 'sky', { datum: iso(1), thema: null, prozent: 60, bestanden: false })
      await recordTest(s, 'sky', { datum: iso(2), thema: 'item', prozent: 90, bestanden: true })
    })
    const list = await screen.findByRole('list', { name: 'Testverlauf' })
    const rows = within(list).getAllByRole('listitem')
    expect(rows).toHaveLength(2)
    expect(rows[0]).toHaveTextContent('02.12.2026')
    expect(rows[0]).toHaveTextContent('90 %')
    expect(rows[0]).toHaveTextContent('Bestanden')
    expect(rows[1]).toHaveTextContent('Alle Themen')
    expect(rows[1]).toHaveTextContent('Nicht bestanden')
  })

  it('Testseite: zeigt alle Versuche; ohne Versuche ein Hinweis', async () => {
    await setup('/test', async s => {
      for (let i = 1; i <= 7; i++) await recordTest(s, 'sky', { datum: iso(i), thema: null, prozent: 10 * i, bestanden: false })
    })
    const list = await screen.findByRole('list', { name: 'Testverlauf' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(7)
  })
  it('Testseite ohne Versuche: Hinweis', async () => {
    await setup('/test')
    expect(await screen.findByText('Noch kein Test absolviert.')).toBeInTheDocument()
  })

  it('ein vollständiger Test speichert die Ergebnisse je Thema; eine Übung nicht', async () => {
    const user = userEvent.setup()
    const store = await setup('/test')
    await user.click(await screen.findByRole('button', { name: 'Test starten' }))
    let n = 0
    for (;;) {
      await user.click(document.querySelector('fieldset input') as HTMLElement)
      await user.click(screen.getByRole('button', { name: 'Antwort prüfen' }))
      n++
      const weiter = screen.queryByRole('button', { name: 'Weiter' })
      if (weiter) await user.click(weiter)
      else { await user.click(screen.getByRole('button', { name: 'Zum Ergebnis' })); break }
    }
    await screen.findByText('Ergebnis gespeichert.')
    const p = await loadProgress(store, 'sky')
    expect(p.tests).toHaveLength(1)
    expect(p.tests[0].themen!.reduce((a, t) => a + t.gesamt, 0)).toBe(n)
    // Übung: nur Fehler
    const again = screen.queryByRole('button', { name: 'Nur Fehler üben' })
    if (again) {
      await user.click(again)
      for (;;) {
        await user.click(document.querySelector('fieldset input') as HTMLElement)
        await user.click(screen.getByRole('button', { name: 'Antwort prüfen' }))
        const weiter = screen.queryByRole('button', { name: 'Weiter' })
        if (weiter) await user.click(weiter)
        else { await user.click(screen.getByRole('button', { name: 'Zum Ergebnis' })); break }
      }
      await screen.findByRole('heading', { name: 'Übung abgeschlossen' })
      expect((await loadProgress(store, 'sky')).tests).toHaveLength(1)
    }
  }, 30000)
})
