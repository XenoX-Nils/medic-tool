import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { memoryStore } from '../../src/engine/storage'
import { loadSettings, loadProgress, recordScenario } from '../../src/engine/progress'
import { SettingsProvider } from '../../src/app/settings'
import { AppRoutes } from '../../src/app/routes'

function setup(opts: { script?: 'are' | 'sky' | null; path?: string } = {}) {
  const store = memoryStore()
  const ready = opts.script ? store.set('settings', { script: opts.script, hotkey: 'CommandOrControl+Shift+M', alwaysOnTop: false }) : Promise.resolve()
  const utils = ready.then(() => render(
    <SettingsProvider store={store}>
      <MemoryRouter initialEntries={[opts.path ?? '/']}><AppRoutes /></MemoryRouter>
    </SettingsProvider>,
  ))
  return { store, utils }
}

describe('App-Rahmen', () => {
  it('ohne gewähltes Script erscheint die Script-Wahl', async () => {
    const { utils } = setup()
    await utils
    expect(await screen.findByRole('heading', { name: /Welches Medic-Script/ })).toBeInTheDocument()
    expect(screen.queryByRole('navigation', { name: 'Hauptnavigation' })).not.toBeInTheDocument()
  })

  it('nach Wahl „Sky“ zeigt der Kopf den Tag SKY und nur Sky-Inhalte', async () => {
    const user = userEvent.setup()
    const { store, utils } = setup()
    await utils
    await user.click(await screen.findByRole('button', { name: /Sky-Systems/ }))
    await user.click(screen.getByRole('button', { name: 'Mit Sky starten' }))
    const nav = await screen.findByRole('navigation', { name: 'Hauptnavigation' })
    expect(within(nav).getByText('SKY')).toBeInTheDocument()
    expect(within(nav).queryByText('ARE')).not.toBeInTheDocument()
    expect((await loadSettings(store)).script).toBe('sky')
    expect(await screen.findByText(/Sky-Systems Ambulance Job/)).toBeInTheDocument()
    expect(screen.queryByText(/Advanced Roleplay/)).not.toBeInTheDocument()
  })

  it('Home zeigt echte Zahlen aus Fortschritt und Bundle', async () => {
    const { store, utils } = setup({ script: 'sky' })
    await recordScenario(store, 'sky', 'sky-nonexistent', 0)
    await utils
    const card = (await screen.findByText('Szenarien')).closest('.panel') as HTMLElement
    expect(within(card).getByText(/\/\s*\d+/)).toBeInTheDocument()
    expect(screen.getByText('Noch kein Test')).toBeInTheDocument()
  })

  it('aktive Route trägt aria-current', async () => {
    const { utils } = setup({ script: 'are', path: '/nachschlagen' })
    await utils
    const nav = await screen.findByRole('navigation', { name: 'Hauptnavigation' })
    expect(within(nav).getByRole('link', { name: 'Nachschlagen' })).toHaveAttribute('aria-current', 'page')
    expect(within(nav).getByRole('link', { name: 'Übersicht' })).not.toHaveAttribute('aria-current')
  })

  it('Script-Wechsel in den Einstellungen während eines Tests verwirft den Lauf und navigiert zur Startseite', async () => {
    const user = userEvent.setup()
    const { store, utils } = setup({ script: 'are', path: '/einstellungen' })
    await utils
    const group = await screen.findByRole('group', { name: 'Script' })
    await user.click(within(group).getByRole('button', { name: 'SKY' }))
    expect(await screen.findByRole('heading', { name: 'Dein Lernstand' })).toBeInTheDocument()
    expect((await loadSettings(store)).script).toBe('sky')
  })

  it('Script-Wechsel über die Seitenleiste bei laufendem Test: Lauf weg, Startseite des neuen Scripts, Ergebnis landet beim neuen Script', async () => {
    const user = userEvent.setup()
    const { store, utils } = setup({ script: 'are', path: '/test' })
    await utils
    await user.click(await screen.findByRole('button', { name: 'Test starten' }))
    expect(screen.getByRole('heading', { name: /^Frage 1 von/ })).toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: 'Hauptnavigation' })
    await user.click(within(nav).getByRole('button', { name: 'Script wechseln' }))
    await user.click(await screen.findByRole('button', { name: 'Ja, Script wechseln' }))
    expect(await screen.findByRole('heading', { name: 'Dein Lernstand' })).toBeInTheDocument()
    expect(screen.queryByRole('heading', { name: /^Frage 1 von/ })).not.toBeInTheDocument()
    expect(screen.getByText(/Sky-Systems Ambulance Job/)).toBeInTheDocument()
    expect(screen.queryByText(/Advanced Roleplay/)).not.toBeInTheDocument()
    expect(within(nav).getByText('SKY')).toBeInTheDocument()
    expect(within(nav).getByText('v2.56.0')).toBeInTheDocument()
    expect((await loadSettings(store)).script).toBe('sky')

    await user.click(within(nav).getByRole('link', { name: 'Test' }))
    await user.click(screen.getByRole('button', { name: 'Test starten' }))
    // Ein vollständiger Lauf im neuen Script (erste Option je Frage; richtig oder falsch ist hier egal)
    for (;;) {
      await user.click(document.querySelector('fieldset input') as HTMLElement)
      await user.click(screen.getByRole('button', { name: 'Antwort prüfen' }))
      const weiter = screen.queryByRole('button', { name: 'Weiter' })
      if (weiter) await user.click(weiter)
      else { await user.click(screen.getByRole('button', { name: 'Zum Ergebnis' })); break }
    }
    await screen.findByRole('heading', { name: 'Ergebnis' })
    expect((await loadProgress(store, 'sky')).tests).toHaveLength(1)
    expect((await loadProgress(store, 'are')).tests).toHaveLength(0)
  }, 30000)

  it('Fortschritt zurücksetzen verlangt Bestätigung und betrifft nur das aktive Script', async () => {
    const user = userEvent.setup()
    const { store, utils } = setup({ script: 'sky', path: '/einstellungen' })
    await recordScenario(store, 'sky', 'a', 0)
    await recordScenario(store, 'are', 'b', 0)
    await utils
    await user.click(await screen.findByRole('button', { name: 'Fortschritt für Sky zurücksetzen' }))
    expect(Object.keys((await loadProgress(store, 'sky')).szenarien)).toEqual(['a'])
    await user.click(screen.getByRole('button', { name: 'Abbrechen' }))
    expect(Object.keys((await loadProgress(store, 'sky')).szenarien)).toEqual(['a'])
    await user.click(screen.getByRole('button', { name: 'Fortschritt für Sky zurücksetzen' }))
    await user.click(screen.getByRole('button', { name: 'Ja, zurücksetzen' }))
    expect((await loadProgress(store, 'sky')).szenarien).toEqual({})
    expect(Object.keys((await loadProgress(store, 'are')).szenarien)).toEqual(['b'])
  })

  it('„Immer im Vordergrund“ wird gespeichert; der Hotkey bleibt unverändert', async () => {
    const user = userEvent.setup()
    const { store, utils } = setup({ script: 'sky', path: '/einstellungen' })
    await utils
    await user.click(await screen.findByRole('switch', { name: 'Immer im Vordergrund' }))
    const s = await loadSettings(store)
    expect(s.hotkey).toBe('CommandOrControl+Shift+M')
    expect(s.alwaysOnTop).toBe(true)
  })
  it('„Automatisch nach Updates suchen“ ist ein Schalter (Standard an), zeigt die Version und speichert', async () => {
    const user = userEvent.setup()
    const { store, utils } = setup({ script: 'sky', path: '/einstellungen' })
    await utils
    const sw = await screen.findByRole('switch', { name: 'Automatisch nach Updates suchen' })
    expect(sw).toHaveAttribute('aria-checked', 'true')
    expect(await screen.findByText(/^Version \d+\.\d+\.\d+/)).toBeInTheDocument()
    await user.click(sw)
    expect(sw).toHaveAttribute('aria-checked', 'false')
    expect((await loadSettings(store)).autoUpdate).toBe(false)
  })
})

describe('Script-Wechsel im Training', () => {
  it('verwirft ein laufendes Szenario und landet auf der Startseite', async () => {
    const user = userEvent.setup()
    const { utils } = setup({ script: 'are', path: '/training/are-s-schuss' })
    await utils
    expect(await screen.findByText(/^Schritt 1[/]/)).toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: 'Hauptnavigation' })
    await user.click(within(nav).getByRole('button', { name: 'Script wechseln' }))
    await user.click(await screen.findByRole('button', { name: 'Ja, Script wechseln' }))
    expect(await screen.findByRole('heading', { name: 'Dein Lernstand' })).toBeInTheDocument()
    expect(screen.queryByText(/^Schritt 1[/]/)).not.toBeInTheDocument()
  })
})

describe('Script wechseln in der Seitenleiste', () => {
  it('ohne laufenden Test/Fall wird direkt gewechselt', async () => {
    const user = userEvent.setup()
    const { store, utils } = setup({ script: 'are', path: '/test' })
    await utils
    const nav = await screen.findByRole('navigation', { name: 'Hauptnavigation' })
    await user.click(within(nav).getByRole('button', { name: 'Script wechseln' }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: 'Dein Lernstand' })).toBeInTheDocument()
    expect((await loadSettings(store)).script).toBe('sky')
  })
  it('bei laufendem Test fragt ein Dialog nach; „Abbrechen“ behält Lauf und Script', async () => {
    const user = userEvent.setup()
    const { store, utils } = setup({ script: 'are', path: '/test' })
    await utils
    await user.click(await screen.findByRole('button', { name: 'Test starten' }))
    const nav = screen.getByRole('navigation', { name: 'Hauptnavigation' })
    await user.click(within(nav).getByRole('button', { name: 'Script wechseln' }))
    const dlg = screen.getByRole('alertdialog')
    expect(dlg).toHaveTextContent('Laufender Test/Fall wird verworfen. Script trotzdem wechseln?')
    await user.click(within(dlg).getByRole('button', { name: 'Abbrechen' }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /^Frage 1 von/ })).toBeInTheDocument()
    expect((await loadSettings(store)).script).toBe('are')
  })
  it('Dialog: Escape bricht ab, Fokus kehrt zu „Script wechseln“ zurück, Text ist verknüpft', async () => {
    const user = userEvent.setup()
    const { utils } = setup({ script: 'are', path: '/test' })
    await utils
    await user.click(await screen.findByRole('button', { name: 'Test starten' }))
    const btn = within(screen.getByRole('navigation', { name: 'Hauptnavigation' })).getByRole('button', { name: 'Script wechseln' })
    await user.click(btn)
    expect(screen.getByRole('alertdialog')).toHaveAccessibleDescription(/Laufender Test\/Fall wird verworfen/)
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(btn).toHaveFocus()
    expect(screen.getByRole('heading', { name: /^Frage 1 von/ })).toBeInTheDocument()
  })
  it('bei laufendem Fall fragt der Dialog ebenfalls nach', async () => {
    const user = userEvent.setup()
    const { utils } = setup({ script: 'are', path: '/training/are-s-schuss' })
    await utils
    expect(await screen.findByText(/^Schritt 1[/]/)).toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: 'Hauptnavigation' })
    await user.click(within(nav).getByRole('button', { name: 'Script wechseln' }))
    expect(screen.getByRole('alertdialog')).toBeInTheDocument()
  })
})

describe('Kopfzeile (Breadcrumb)', () => {
  it('zeigt den aktuellen Bereich und bei Training/Nachschlagen die Unterebene', async () => {
    const user = userEvent.setup()
    const { utils } = setup({ script: 'are', path: '/' })
    await utils
    const crumb = () => document.querySelector('.crumb')!
    expect(await screen.findByRole('heading', { name: 'Dein Lernstand' })).toBeInTheDocument()
    expect(crumb()).toHaveTextContent('Übersicht')
    const nav = screen.getByRole('navigation', { name: 'Hauptnavigation' })
    await user.click(within(nav).getByRole('link', { name: 'Test' }))
    expect(crumb()).toHaveTextContent('Test')
    await user.click(within(nav).getByRole('link', { name: 'Einstellungen' }))
    expect(crumb()).toHaveTextContent('Einstellungen')
    await user.click(within(nav).getByRole('link', { name: 'Nachschlagen' }))
    expect(crumb()).toHaveTextContent('Nachschlagen')
    await user.click(within(nav).getByRole('link', { name: 'Training' }))
    expect(crumb()).toHaveTextContent('Training')
  })
  it('Training: Szenario-Titel in der Kopfzeile', async () => {
    const { utils } = setup({ script: 'are', path: '/training/are-s-schuss' })
    await utils
    await screen.findByText(/^Schritt 1[/]/)
    expect(document.querySelector('.crumb')).toHaveTextContent(/^Training · .+/)
  })
})
