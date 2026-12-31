import { describe, it, expect } from 'vitest'
import { render, screen, within, fireEvent, waitFor } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { memoryStore } from '../../src/engine/storage'
import { loadProgress, recordScenario } from '../../src/engine/progress'
import { SettingsProvider } from '../../src/app/settings'
import { AppRoutes } from '../../src/app/routes'
import { loadBundle } from '../../src/content/load'
import { ScenarioPlayer } from '../../src/features/training/ScenarioPlayer'
import type { Scenario } from '../../src/content/schema'

const sky = loadBundle('sky')
const are = loadBundle('are')
const [E1, E2] = sky.entries
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

const FIX: Scenario = {
  id: 'fix', script: 'sky', titel: 'Fixture-Fall', lage: 'Ein Patient liegt am Straßenrand.',
  startVitals: { puls: 90, sys: 120, dia: 80, spo2: 97, bewusstsein: 'wach' },
  entryRefs: [E1.id, E2.id],
  schritte: [
    {
      kind: 'decision', frage: 'Was tust du zuerst?',
      optionen: [
        { id: 'a', text: 'Sofort wegfahren', richtig: false, kritisch: true, feedback: 'Das ist falsch.', delta: { puls: 12, sys: -12 } },
        { id: 'b', text: 'Patient ansprechen', richtig: true, feedback: 'Genau, ansprechen.', soImScript: 'Per Interaktionsmenü ansprechen.' },
      ],
    },
    { kind: 'examine', frage: 'Untersuche den Patienten.', befunde: [{ part: 'kopf', entryRef: E1.id }, { part: 'torso', entryRef: E2.id }] },
    {
      kind: 'treat', frage: 'Versorge die Wunde.', part: 'bein-links',
      optionen: [
        { id: 't1', entryRef: E1.id, richtig: true, feedback: 'Gut versorgt.', soImScript: 'Item am Bein anwenden.' },
        { id: 't2', entryRef: E2.id, richtig: false, feedback: 'Falsches Mittel.', soImScript: 'So nicht.' },
      ],
    },
    { kind: 'decision', frage: 'Und jetzt?', optionen: [{ id: 'r', text: 'Transportieren', richtig: true, feedback: 'Passt.', soImScript: 'Ins Fahrzeug laden.' }] },
  ],
}

async function mount(ui: React.ReactNode, script: 'are' | 'sky' = 'sky') {
  const store = memoryStore()
  await store.set('settings', { script, hotkey: 'CommandOrControl+Shift+M', alwaysOnTop: false })
  return { store, ...render(<SettingsProvider store={store}><MemoryRouter initialEntries={['/']}>{ui}</MemoryRouter></SettingsProvider>) }
}
async function player() { const m = await mount(<ScenarioPlayer scenario={FIX} />); await screen.findByText(/Schritt 1\/4/); return m }
const btn = (name: string | RegExp) => screen.getByRole('button', { name })
const tile = (name: string) => screen.getByRole('group', { name })

async function playAll() {
  fireEvent.click(btn('Patient ansprechen'))
  fireEvent.click(btn('Kopf')); fireEvent.click(btn('Torso'))
  fireEvent.click(btn('Bein links'))
  fireEvent.click(btn(new RegExp(esc(E1.titel))))
  fireEvent.click(btn('Transportieren'))
}

describe('Training', { timeout: 20000 }, () => {
  it('zeigt Lage, Vitalwerte und Schrittanzeige „Schritt 1/4“', async () => {
    await player()
    expect(screen.getByText('Schritt 1/4')).toBeInTheDocument()
    expect(screen.getByText('Ein Patient liegt am Straßenrand.')).toBeInTheDocument()
    expect(screen.getByText('Was tust du zuerst?')).toBeInTheDocument()
    expect(within(tile('Puls')).getByText('90')).toBeInTheDocument()
    expect(within(tile('Blutdruck')).getByText('120/80')).toBeInTheDocument()
    expect(within(tile('SpO₂')).getByText('97')).toBeInTheDocument()
    expect(within(tile('Bewusstsein')).getByText('wach')).toBeInTheDocument()
    expect(screen.queryByRole('group', { name: 'Blutzucker' })).not.toBeInTheDocument()
    expect(screen.getByText('Kann auf deinem Server abweichen')).toBeInTheDocument()
  })

  it('Statusfarben haben immer auch ein Textlabel', async () => {
    await player()
    expect(within(tile('Puls')).getByText('OK')).toBeInTheDocument()
    fireEvent.click(btn('Sofort wegfahren'))
    expect(within(tile('Puls')).getByText('Achtung')).toBeInTheDocument() // 102 > 100
  })

  it('falsche Wahl zeigt Feedback, Vitalwert sinkt sichtbar, Antwort erneut möglich', async () => {
    await player()
    fireEvent.click(btn('Sofort wegfahren'))
    const fb = screen.getByRole('region', { name: 'Rückmeldung' })
    expect(fb).toHaveTextContent('Das ist falsch.')
    expect(fb).toHaveAttribute('data-kind', 'bad')
    expect(fb).toHaveFocus()
    expect(within(tile('Puls')).getByText('102')).toBeInTheDocument()
    expect(within(tile('Puls')).getByText('+12')).toBeInTheDocument()
    expect(within(tile('Blutdruck')).getByText('108/80')).toBeInTheDocument()
    expect(within(tile('Blutdruck')).getByText(/−12/)).toBeInTheDocument()
    expect(screen.getByText('Schritt 1/4')).toBeInTheDocument()
    expect(btn(/^Sofort wegfahren/)).toBeDisabled()
    expect(btn('Patient ansprechen')).toBeEnabled()
  })

  it('richtige Wahl zeigt Begründung und „So geht\'s im Script“', async () => {
    await player()
    fireEvent.click(btn('Patient ansprechen'))
    const fb = screen.getByRole('region', { name: 'Rückmeldung' })
    expect(fb).toHaveAttribute('data-kind', 'ok')
    expect(fb).toHaveTextContent('Genau, ansprechen.')
    expect(fb).toHaveTextContent("So geht's im Script")
    expect(fb).toHaveTextContent('Per Interaktionsmenü ansprechen.')
    expect(screen.getByText('Schritt 2/4')).toBeInTheDocument()
  })

  it('Glossarbegriff in einer Option ist nicht klickbar verschachtelt; Klick wählt genau einmal', async () => {
    const term = sky.glossary[0].begriff
    const sc: Scenario = { ...FIX, schritte: [{ kind: 'decision', frage: 'F?', optionen: [
      { id: 'a', text: `Nimm ${term} sofort`, richtig: false, kritisch: true, feedback: 'Nein.' },
      { id: 'b', text: 'Warte ab', richtig: true, feedback: 'Ja.' },
    ] }, FIX.schritte[3]] }
    await mount(<ScenarioPlayer scenario={sc} />)
    await screen.findByText(/Schritt 1[/]2/)
    const opt = btn(new RegExp(esc(term)))
    expect(within(opt).queryAllByRole('button')).toHaveLength(0)
    fireEvent.click(within(opt).getByText(term))
    expect(screen.getByRole('region', { name: 'Rückmeldung' })).toHaveTextContent('Nein.')
    expect(screen.getAllByText('Kritischer Fehler')).toHaveLength(1)
  })

  it('Zifferntasten wählen Optionen', async () => {
    await player()
    fireEvent.keyDown(document.body, { key: '2' })
    expect(screen.getByText('Schritt 2/4')).toBeInTheDocument()
  })

  it('Zifferntasten werden in Eingabefeldern ignoriert', async () => {
    await player()
    const input = document.createElement('input'); document.body.appendChild(input)
    fireEvent.keyDown(input, { key: '2' })
    input.remove()
    expect(screen.getByText('Schritt 1/4')).toBeInTheDocument()
  })

  it('Untersuchen: Klick auf verletztes Körperteil markiert Befund, Fehlgriff ist neutral', async () => {
    await player()
    fireEvent.click(btn('Patient ansprechen'))
    fireEvent.click(btn('Arm links'))
    const fb = screen.getByRole('region', { name: 'Rückmeldung' })
    expect(fb).toHaveTextContent('Hier ist nichts Auffälliges.')
    expect(fb).toHaveAttribute('data-kind', 'neutral')
    expect(btn('Arm links')).toHaveAttribute('aria-pressed', 'false')
    fireEvent.click(btn('Kopf'))
    expect(btn('Kopf')).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('region', { name: 'Rückmeldung' })).toHaveAttribute('data-kind', 'ok')
    expect(screen.getByRole('region', { name: 'Rückmeldung' })).toHaveTextContent('Befund gefunden.')
    expect(screen.getByText('Schritt 2/4')).toBeInTheDocument()
    fireEvent.click(btn('Torso'))
    expect(screen.getByText('Schritt 3/4')).toBeInTheDocument()
  })

  it('Behandeln: erst Körperteil, dann Item wählen', async () => {
    await player()
    fireEvent.click(btn('Patient ansprechen')); fireEvent.click(btn('Kopf')); fireEvent.click(btn('Torso'))
    expect(screen.queryByRole('button', { name: new RegExp(esc(E1.titel)) })).not.toBeInTheDocument()
    fireEvent.click(btn('Arm rechts'))
    expect(screen.getByText('Die Verletzung ist woanders.')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: new RegExp(esc(E1.titel)) })).not.toBeInTheDocument()
    fireEvent.click(btn('Bein links'))
    fireEvent.click(btn(new RegExp(esc(E2.titel))))
    expect(screen.getByRole('region', { name: 'Rückmeldung' })).toHaveAttribute('data-kind', 'bad')
    expect(screen.getByText('Schritt 3/4')).toBeInTheDocument()
    fireEvent.click(btn(new RegExp(esc(E1.titel))))
    expect(screen.getByText('Schritt 4/4')).toBeInTheDocument()
  })

  it('Abschluss zeigt Fehler/kritische Fehler und speichert Fortschritt genau einmal', async () => {
    const { store } = await player()
    fireEvent.click(btn('Sofort wegfahren'))
    await playAll()
    fireEvent.click(btn('Zum Ergebnis'))
    expect(screen.getByRole('heading', { name: 'Fall abgeschlossen' })).toBeInTheDocument()
    expect(within(tile('Fehler')).getByText('1')).toBeInTheDocument()
    expect(within(tile('Kritische Fehler')).getByText('1')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: new RegExp(esc(E1.titel)) })).toHaveAttribute('href', `/nachschlagen/${E1.id}`)
    expect(screen.getByRole('link', { name: 'Zur Liste' })).toHaveAttribute('href', '/training')
    await waitFor(async () => expect((await loadProgress(store, 'sky')).szenarien.fix).toEqual({ abgeschlossen: true, besteFehler: 1 }))
    expect(within(screen.getByRole('group', { name: 'Nochmal ansehen' })).getByText(/Das ist falsch./)).toBeInTheDocument()
    expect(within(screen.getByRole('group', { name: 'Werte am Ende' })).getByText(/102 bpm · 108[/]80 mmHg · SpO₂ 97 %/)).toBeInTheDocument()
    expect(screen.getByText(E1.kurz.slice(0, 20), { exact: false })).toBeInTheDocument()
    expect(screen.getByText('Kann auf deinem Server abweichen')).toBeInTheDocument()
    // „Nochmal“ startet neu, ohne dass der Fortschritt verschlechtert wird
    fireEvent.click(btn('Nochmal'))
    expect(screen.getByText('Schritt 1/4')).toBeInTheDocument()
  })

  it('echtes Sky-Szenario mit Blutzucker zeigt SpO₂ und Blutzucker', async () => {
    const sc = sky.scenarios.find(s => s.startVitals.blutzucker !== undefined)!
    await mount(<ScenarioPlayer scenario={sc} />)
    await screen.findByText(/Schritt 1\//)
    expect(within(tile('Blutzucker')).getByText(String(sc.startVitals.blutzucker))).toBeInTheDocument()
    expect(within(tile('Blutzucker')).getByText('mg/dL')).toBeInTheDocument()
    expect(within(tile('Blutzucker')).getByText('Kritisch')).toBeInTheDocument()
    expect(tile('SpO₂')).toBeInTheDocument()
  })

  it('echtes ARE-Szenario hat keine SpO₂-Kachel', async () => {
    await mount(<ScenarioPlayer scenario={are.scenarios[0]} />, 'are')
    await screen.findByText(/Schritt 1\//)
    expect(screen.queryByRole('group', { name: 'SpO₂' })).not.toBeInTheDocument()
    expect(tile('Puls')).toBeInTheDocument()
  })
})

describe('Abschluss: Nächster Fall', { timeout: 20000 }, () => {
  it('zeigt „Nächster Fall“ nur, solange es einen offenen Fall gibt', async () => {
    const sc = { ...FIX, schritte: [FIX.schritte[3]] }
    const { store } = await mount(<ScenarioPlayer scenario={sc} />)
    await screen.findByText(/Schritt 1[/]1/)
    fireEvent.click(btn('Transportieren')); fireEvent.click(btn('Zum Ergebnis'))
    const next = await screen.findByRole('link', { name: 'Nächster Fall' })
    expect(next).toHaveAttribute('href', `/training/${sky.scenarios[0].id}`)
    for (const s of sky.scenarios) await recordScenario(store, 'sky', s.id, 0)
    fireEvent.click(btn('Nochmal')); fireEvent.click(btn('Transportieren')); fireEvent.click(btn('Zum Ergebnis'))
    await screen.findByRole('heading', { name: 'Fall abgeschlossen' })
    await waitFor(() => expect(screen.queryByRole('link', { name: 'Nächster Fall' })).not.toBeInTheDocument())
  })
})

describe('Training-Routen', { timeout: 20000 }, () => {
  async function route(path: string, script: 'are' | 'sky', pre?: (s: ReturnType<typeof memoryStore>) => Promise<void>) {
    const store = memoryStore()
    await store.set('settings', { script, hotkey: 'CommandOrControl+Shift+M', alwaysOnTop: false })
    await pre?.(store)
    render(<SettingsProvider store={store}><MemoryRouter initialEntries={[path]}><AppRoutes /></MemoryRouter></SettingsProvider>)
    return store
  }
  it('Liste zeigt nur Szenarien des aktiven Scripts und markiert abgeschlossene mit bester Bewertung', async () => {
    await route('/training', 'sky', async s => { await recordScenario(s, 'sky', sky.scenarios[0].id, 0); await recordScenario(s, 'sky', sky.scenarios[1].id, 2) })
    await screen.findByRole('heading', { name: 'Training' })
    const links = screen.getAllByRole('link').filter(a => a.getAttribute('href')?.startsWith('/training/'))
    expect(links).toHaveLength(sky.scenarios.length)
    expect(screen.queryByText(are.scenarios[0].titel)).not.toBeInTheDocument()
    expect(await screen.findByText('Abgeschlossen · 0 Fehler')).toBeInTheDocument()
    expect(screen.getByText('Bestes Ergebnis: 2 Fehler')).toBeInTheDocument()
    expect(screen.getAllByText('Noch nicht gespielt')).toHaveLength(sky.scenarios.length - 2)
  })

  it('/training/:id öffnet die Fallkarte, unbekannte Id führt zurück zur Liste', async () => {
    await route(`/training/${are.scenarios[0].id}`, 'are')
    expect(await screen.findByText(/Schritt 1\//)).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: are.scenarios[0].titel })).toBeInTheDocument()
  })
  it('unbekannte Szenario-Id zeigt Hinweis mit Link zur Liste', async () => {
    await route('/training/gibt-es-nicht', 'are')
    expect(await screen.findByText('Dieses Szenario gibt es nicht.')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Zur Liste' })).toHaveAttribute('href', '/training')
  })
})
