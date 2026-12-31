import { describe, it, expect, vi } from 'vitest'
import { render, screen, within, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, useNavigate } from 'react-router'
import { memoryStore } from '../../src/engine/storage'
import { loadSettings } from '../../src/engine/progress'
import { SettingsProvider } from '../../src/app/settings'
import { AppRoutes } from '../../src/app/routes'
import { DesktopProvider } from '../../src/desktop/context'
import { DesktopBridge } from '../../src/desktop/DesktopBridge'
import type { ShortcutApi } from '../../src/desktop/shortcut'
import type { WindowApi } from '../../src/desktop/window'

function fakes(opts: { failRegister?: (a: string) => boolean } = {}) {
  const shortcut = {
    register: vi.fn(async (a: string) => { if (opts.failRegister?.(a)) throw new Error('belegt') }),
    unregister: vi.fn(async () => {}),
  } satisfies ShortcutApi
  const win = {
    setAlwaysOnTop: vi.fn(async () => {}), setSize: vi.fn(async () => {}), setMinSize: vi.fn(async () => {}),
    show: vi.fn(async () => {}), hide: vi.fn(async () => {}), setFocus: vi.fn(async () => {}), unminimize: vi.fn(async () => {}),
    isVisible: vi.fn(async () => true), isFocused: vi.fn(async () => true), isMinimized: vi.fn(async () => false),
  } satisfies WindowApi
  return { shortcut, win }
}

async function setup(path: string, f = fakes(), alwaysOnTop = false) {
  const store = memoryStore()
  await store.set('settings', { script: 'sky', hotkey: 'CommandOrControl+Shift+M', alwaysOnTop })
  render(
    <DesktopProvider api={f}>
      <SettingsProvider store={store}>
        <DesktopBridge />
        <MemoryRouter initialEntries={[path]}><AppRoutes /></MemoryRouter>
      </SettingsProvider>
    </DesktopProvider>,
  )
  return { store, ...f }
}

describe('Hotkey-Aufnahme', () => {
  it('speichert die neue Kombination erst nach erfolgreichem Registrieren', async () => {
    const user = userEvent.setup()
    const s = await setup('/einstellungen')
    const input = await screen.findByRole('textbox', { name: /Globaler Hotkey/ })
    expect(input).toHaveValue('Strg + Umschalt + M')
    await user.click(screen.getByRole('button', { name: 'Aufnehmen' }))
    await user.keyboard('{Control>}{Shift>}k{/Shift}{/Control}')
    await waitFor(() => expect(input).toHaveValue('Strg + Umschalt + K'))
    expect(s.shortcut.unregister).toHaveBeenCalledWith('CommandOrControl+Shift+M')
    expect(s.shortcut.register).toHaveBeenLastCalledWith('CommandOrControl+Shift+K', expect.any(Function))
    await waitFor(async () => expect((await loadSettings(s.store)).hotkey).toBe('CommandOrControl+Shift+K'))
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
  })

  it('bei belegter Kombination: Fehlertext, aria-invalid, alter Hotkey bleibt gespeichert', async () => {
    const user = userEvent.setup()
    const s = await setup('/einstellungen', fakes({ failRegister: a => a === 'Alt+F1' }))
    const input = await screen.findByRole('textbox', { name: /Globaler Hotkey/ })
    await user.click(screen.getByRole('button', { name: 'Aufnehmen' }))
    await user.keyboard('{Alt>}{F1}{/Alt}')
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Tastenkombination nicht verfügbar')
    expect(alert).toHaveTextContent('Strg + Umschalt + M')
    expect(alert).toHaveTextContent(/bleibt aktiv/)
    expect(alert).toHaveTextContent(/Fenster- oder randlosen Vollbildmodus/)
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAttribute('aria-describedby', alert.id)
    expect(input).toHaveValue('Strg + Umschalt + M')
    expect((await loadSettings(s.store)).hotkey).toBe('CommandOrControl+Shift+M')
    // alte Kombination wurde wieder registriert
    expect(s.shortcut.register).toHaveBeenLastCalledWith('CommandOrControl+Shift+M', expect.any(Function))
  })

  it('Aufnahme meldet den eigenen Hotkey ab; Escape meldet ihn wieder an und ändert nichts', async () => {
    const user = userEvent.setup()
    const s = await setup('/einstellungen')
    await screen.findByRole('textbox', { name: /Globaler Hotkey/ })
    await waitFor(() => expect(s.shortcut.register).toHaveBeenCalledTimes(1)) // Start-Anmeldung
    await new Promise(r => setTimeout(r, 0))
    s.shortcut.register.mockClear(); s.shortcut.unregister.mockClear()
    await user.click(screen.getByRole('button', { name: 'Aufnehmen' }))
    expect(s.shortcut.unregister).toHaveBeenCalledWith('CommandOrControl+Shift+M')
    expect(screen.getByRole('status')).toHaveTextContent(/von einem anderen Programm belegt/)
    await user.keyboard('{Escape}')
    await waitFor(() => expect(s.shortcut.register).toHaveBeenCalledWith('CommandOrControl+Shift+M', expect.any(Function)))
    await user.keyboard('{Control>}j{/Control}')
    expect(s.shortcut.register).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Aufnehmen' })).toBeInTheDocument()
  })

  it('Aufnahme mit nicht unterstützter Taste: genaue Meldung, alter Hotkey wieder angemeldet', async () => {
    const user = userEvent.setup()
    const s = await setup('/einstellungen')
    await screen.findByRole('textbox', { name: /Globaler Hotkey/ })
    await waitFor(() => expect(s.shortcut.register).toHaveBeenCalledTimes(1))
    await new Promise(r => setTimeout(r, 0))
    s.shortcut.register.mockClear()
    await user.click(screen.getByRole('button', { name: 'Aufnehmen' }))
    await user.keyboard('{Control>}={/Control}')
    expect(await screen.findByRole('alert')).toHaveTextContent('Diese Taste wird nicht unterstützt')
    await waitFor(() => expect(s.shortcut.register).toHaveBeenCalledWith('CommandOrControl+Shift+M', expect.any(Function)))
    expect((await loadSettings(s.store)).hotkey).toBe('CommandOrControl+Shift+M')
  })

  it('Taste ohne Modifikator wird als ungültig gemeldet und nichts geändert', async () => {
    const user = userEvent.setup()
    const s = await setup('/einstellungen')
    await screen.findByRole('textbox', { name: /Globaler Hotkey/ })
    await user.click(screen.getByRole('button', { name: 'Aufnehmen' }))
    await user.keyboard('k')
    expect(await screen.findByRole('alert')).toHaveTextContent('Tastenkombination nicht verfügbar')
    expect((await loadSettings(s.store)).hotkey).toBe('CommandOrControl+Shift+M')
  })
})

describe('Hotkey-Status beim Start', () => {
  it('Anmeldung schlägt fehl: Einstellungen zeigen den Hinweis, Seitenleiste markiert „nicht aktiv“', async () => {
    await setup('/einstellungen', fakes({ failRegister: () => true }))
    const alert = await screen.findByRole('alert')
    expect(alert).toHaveTextContent('Tastenkombination nicht verfügbar')
    expect(alert).toHaveTextContent(/nicht aktiv/)
    expect(alert).not.toHaveTextContent(/bleibt aktiv/)
    expect(alert).toHaveTextContent(/Fenster- oder randlosen Vollbildmodus/)
    expect(screen.getByRole('textbox', { name: /Globaler Hotkey/ })).toHaveAttribute('aria-invalid', 'true')
    const nav = screen.getByRole('navigation', { name: 'Hauptnavigation' })
    expect(nav).toHaveTextContent(/nicht aktiv/)
  })

  it('Erfolg: kein Hinweis, Anmeldung beginnt mit Abmelden (Webview-Neuladen)', async () => {
    const s = await setup('/einstellungen')
    await screen.findByRole('textbox', { name: /Globaler Hotkey/ })
    await waitFor(() => expect(s.shortcut.register).toHaveBeenCalled())
    expect(s.shortcut.unregister.mock.invocationCallOrder[0]).toBeLessThan(s.shortcut.register.mock.invocationCallOrder[0])
    expect(screen.queryByRole('alert')).not.toBeInTheDocument()
    expect(screen.getByRole('navigation', { name: 'Hauptnavigation' })).not.toHaveTextContent(/nicht aktiv/)
  })
})

describe('Desktop-Brücke', () => {
  it('registriert den gespeicherten Hotkey beim Start und wendet „Immer im Vordergrund“ an', async () => {
    const s = await setup('/', fakes(), true)
    await screen.findByRole('navigation', { name: 'Hauptnavigation' })
    await waitFor(() => expect(s.shortcut.register).toHaveBeenCalledWith('CommandOrControl+Shift+M', expect.any(Function)))
    expect(s.win.setAlwaysOnTop).toHaveBeenCalledWith(true)
  })

  it('Schalter „Immer im Vordergrund“ in den Einstellungen setzt das Fensterflag', async () => {
    const user = userEvent.setup()
    const s = await setup('/einstellungen')
    await user.click(await screen.findByRole('switch', { name: 'Immer im Vordergrund' }))
    await waitFor(() => expect(s.win.setAlwaysOnTop).toHaveBeenLastCalledWith(true))
    expect((await loadSettings(s.store)).alwaysOnTop).toBe(true)
  })

  it('Seitenleiste zeigt den Hotkey in deutscher Form', async () => {
    await setup('/')
    const nav = await screen.findByRole('navigation', { name: 'Hauptnavigation' })
    expect(within(nav).getByText('Strg + Umschalt + M')).toBeInTheDocument()
  })
})

describe('Kompaktmodus', () => {
  it('Kopfleisten-Knopf verkleinert das Fenster und zeigt die Kompaktansicht ohne Seitenleiste', async () => {
    const user = userEvent.setup()
    const s = await setup('/nachschlagen')
    await user.click(await screen.findByRole('button', { name: 'Kompaktmodus' }))
    expect(await screen.findByRole('searchbox', { name: 'Suchen' })).toBeInTheDocument()
    expect(s.win.setSize).toHaveBeenLastCalledWith(420, 640)
    expect(screen.queryByRole('navigation', { name: 'Hauptnavigation' })).not.toBeInTheDocument()
  })

  it('/kompakt: Suche mit Autofokus findet Einträge, zeigt Details und Quellen; „Großes Fenster“ geht zurück', async () => {
    const user = userEvent.setup()
    const s = await setup('/kompakt')
    const q = await screen.findByRole('searchbox', { name: 'Suchen' })
    expect(q).toHaveFocus()
    expect(screen.queryByRole('navigation', { name: 'Hauptnavigation' })).not.toBeInTheDocument()
    await user.type(q, 'spo2')
    const list = screen.getByRole('list', { name: 'Suchergebnisse' })
    expect(within(list).getAllByRole('button').some(b => /Sauerstoffsättigung/.test(b.textContent ?? ''))).toBe(true)
    expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
    expect(screen.getByRole('contentinfo')).toHaveTextContent(/Quelle/)
    expect(within(screen.getByRole('article')).getByText('Kann auf deinem Server abweichen')).toBeInTheDocument()
    // auch bei einem Medikament (Felder statt Fließtext)
    await user.clear(q); await user.type(q, 'morphin')
    expect(within(screen.getByRole('article')).getByText('Kann auf deinem Server abweichen')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Großes Fenster' }))
    expect(s.win.setSize).toHaveBeenLastCalledWith(1200, 800)
    expect(await screen.findByRole('navigation', { name: 'Hauptnavigation' })).toBeInTheDocument()
  })

  it('/kompakt: „Immer im Vordergrund“ schaltet um', async () => {
    const user = userEvent.setup()
    const s = await setup('/kompakt')
    await user.click(await screen.findByRole('button', { name: 'Immer im Vordergrund' }))
    await waitFor(() => expect(s.win.setAlwaysOnTop).toHaveBeenLastCalledWith(true))
  })
})

describe('Kompaktmodus und Verlauf', () => {
  const Back = () => { const nav = useNavigate(); return <><button onClick={() => nav(-1)}>test-zurück</button><button onClick={() => nav(1)}>test-vor</button></> }
  it('Zurück/Vor im Verlauf hält Fenstergröße und Ansicht zusammen', async () => {
    const user = userEvent.setup()
    const f = fakes()
    const store = memoryStore()
    await store.set('settings', { script: 'sky', hotkey: 'CommandOrControl+Shift+M', alwaysOnTop: false })
    render(
      <DesktopProvider api={f}>
        <SettingsProvider store={store}>
          <MemoryRouter initialEntries={['/nachschlagen']}><Back /><AppRoutes /></MemoryRouter>
        </SettingsProvider>
      </DesktopProvider>,
    )
    await user.click(await screen.findByRole('button', { name: 'Kompaktmodus' }))
    await screen.findByRole('searchbox', { name: 'Suchen' })
    await waitFor(() => expect(f.win.setSize).toHaveBeenLastCalledWith(420, 640))
    await user.click(screen.getByRole('button', { name: 'Großes Fenster' }))
    await screen.findByRole('navigation', { name: 'Hauptnavigation' })
    await waitFor(() => expect(f.win.setSize).toHaveBeenLastCalledWith(1200, 800))
    await user.click(screen.getByRole('button', { name: 'test-zurück' })) // zurück nach /kompakt
    await screen.findByRole('searchbox', { name: 'Suchen' })
    await waitFor(() => expect(f.win.setSize).toHaveBeenLastCalledWith(420, 640))
    await user.click(screen.getByRole('button', { name: 'test-zurück' })) // zurück nach /nachschlagen
    await screen.findByRole('navigation', { name: 'Hauptnavigation' })
    await waitFor(() => expect(f.win.setSize).toHaveBeenLastCalledWith(1200, 800))
    expect(f.win.setMinSize).toHaveBeenLastCalledWith(900, 600)
  })
})
