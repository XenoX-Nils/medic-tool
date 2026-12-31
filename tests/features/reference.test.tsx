import { describe, it, expect } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router'
import { memoryStore } from '../../src/engine/storage'
import { SettingsProvider } from '../../src/app/settings'
import { AppRoutes } from '../../src/app/routes'
import { loadBundle } from '../../src/content/load'

async function setup(path: string, script: 'are' | 'sky' = 'sky') {
  const store = memoryStore()
  await store.set('settings', { script, hotkey: 'CommandOrControl+Shift+M', alwaysOnTop: false })
  render(
    <SettingsProvider store={store}>
      <MemoryRouter initialEntries={[path]}><AppRoutes /></MemoryRouter>
    </SettingsProvider>,
  )
}

const sky = loadBundle('sky')
const are = loadBundle('are')

describe('Nachschlagewerk', () => {
  it('Eintragsseite zeigt Quellen-Links und „Kann auf deinem Server abweichen“', async () => {
    const entry = sky.entries.find(x => x.sources.length > 0)!
    await setup(`/nachschlagen/${entry.id}`)
    expect(await screen.findByRole('heading', { level: 1, name: entry.titel })).toBeInTheDocument()
    expect(screen.getByText(/Kann auf deinem Server abweichen/)).toBeInTheDocument()
    const src = sky.sources.find(s => s.id === entry.sources[0])!
    const link = screen.getByRole('link', { name: new RegExp(src.titel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')) })
    expect(link).toHaveAttribute('href', src.url)
  })

  it('Suche „spo2“ findet den Sauerstoffsättigungs-Eintrag', async () => {
    const user = userEvent.setup()
    await setup('/nachschlagen')
    await user.type(await screen.findByLabelText(/Suchen in/), 'spo2')
    const list = screen.getByRole('list', { name: 'Suchergebnisse' })
    expect(within(list).getAllByRole('link').some(a => /Sauerstoffsättigung/.test(a.textContent ?? ''))).toBe(true)
  })

  it('Kategorie-Chip „Medikamente“ zeigt nur Medikamente', async () => {
    const user = userEvent.setup()
    await setup('/nachschlagen')
    await user.click(await screen.findByRole('button', { name: 'Medikamente' }))
    const list = screen.getByRole('list', { name: 'Suchergebnisse' })
    expect(within(list).getAllByRole('link')).toHaveLength(sky.entries.filter(x => x.category === 'medikament').length)
  })

  it('Klick auf Körperteil bein-rechts listet nur Einträge mit bodyParts bein-rechts', async () => {
    const user = userEvent.setup()
    await setup('/nachschlagen', 'are')
    await user.click(await screen.findByRole('button', { name: 'Am Körper suchen' }))
    await user.click(screen.getByRole('button', { name: 'Bein rechts' }))
    const list = screen.getByRole('list', { name: 'Suchergebnisse' })
    const expected = are.entries.filter(x => x.bodyParts?.includes('bein-rechts'))
    expect(expected.length).toBeGreaterThan(0)
    const links = within(list).getAllByRole('link')
    expect(links.map(a => a.textContent)).toEqual(expect.arrayContaining(expected.map(x => expect.stringContaining(x.titel))))
    expect(links).toHaveLength(expected.length)
  })

  it('gaps werden als „noch nicht abgedeckt“ gelistet', async () => {
    await setup('/nachschlagen')
    const region = await screen.findByRole('region', { name: 'Noch nicht abgedeckt' })
    for (const g of sky.gaps) expect(within(region).getByText(g.thema)).toBeInTheDocument()
  })

  it('nicht-verifizierte Einträge tragen sichtbar „nicht verifiziert“', async () => {
    const entry = sky.entries.find(x => x.status === 'nicht-verifiziert')!
    await setup(`/nachschlagen/${entry.id}`)
    expect(await screen.findByText(/nicht verifiziert/)).toBeVisible()
  })

  it('verifizierte Einträge zeigen „verifiziert“ mit Version', async () => {
    const entry = sky.entries.find(x => x.status === 'verifiziert')!
    await setup(`/nachschlagen/${entry.id}`)
    expect(await screen.findByText(new RegExp(`verifiziert · .*${entry.scriptVersion.replace(/\./g, '\\.')}`))).toBeInTheDocument()
  })

  it('zeigt nur Inhalte des aktiven Scripts', async () => {
    await setup(`/nachschlagen/${are.entries[0].id}`, 'sky')
    expect(screen.queryByRole('heading', { level: 1, name: are.entries[0].titel })).not.toBeInTheDocument()
  })
})

describe('Glossar-Tooltip', () => {
  it('öffnet bei Klick und per Tastatur, zeigt Erklärung und Aliase', async () => {
    const user = userEvent.setup()
    const term = sky.glossary.find(g => g.aliase.length > 0 && sky.entries.some(e => e.script === 'sky' && new RegExp(`(?<![\\p{L}\\p{N}])${g.begriff.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu').test(e.text)))!
    const entry = sky.entries.find(e => new RegExp(`(?<![\\p{L}\\p{N}])${term.begriff.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'iu').test(e.text))!
    await setup(`/nachschlagen/${entry.id}`)
    const btn = await screen.findAllByRole('button', { name: new RegExp(term.begriff.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') })
    await user.click(btn[0])
    const tip = screen.getByRole('tooltip')
    expect(tip).toHaveTextContent(term.erklaerung.slice(0, 30))
    expect(tip).toHaveTextContent(/Auch: /)
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('tooltip')).not.toBeInTheDocument()
  })
})

describe('Medikamente', () => {
  it('Medikamentenseite zeigt alle Felder von entry.medikament', async () => {
    const med = sky.entries.find(x => x.id === 'sky-med-ibuprofen')!
    await setup(`/medikamente/${med.id}`)
    const art = await screen.findByRole('article')
    for (const l of ['Wirkung', 'Vitalwirkung', 'Einsatz', 'Dosierung', 'Überdosis', 'Anwendung', 'Item-Name']) {
      expect(within(art).getByText(l)).toBeInTheDocument()
    }
    expect(within(art).getByText(med.medikament!.itemName)).toBeInTheDocument()
    expect(within(art).getByText(med.medikament!.wirkung)).toBeInTheDocument()
    const gapFields = within(art).getAllByText('noch nicht abgedeckt')
    expect(gapFields.length).toBeGreaterThanOrEqual(4)
    expect(gapFields[0].closest('.fld')).toHaveClass('gapf')
  })

  it('/medikamente zeigt Liste und wählt den ersten Eintrag', async () => {
    await setup('/medikamente')
    const list = await screen.findByRole('list', { name: 'Medikamente' })
    expect(within(list).getAllByRole('link')).toHaveLength(sky.entries.filter(x => x.category === 'medikament').length)
    expect(await screen.findByRole('article')).toBeInTheDocument()
  })
})

describe('Glossar-Seite', () => {
  it('listet alle Begriffe des aktiven Scripts', async () => {
    await setup('/glossar')
    expect(await screen.findByRole('heading', { level: 1, name: 'Glossar' })).toBeInTheDocument()
    for (const g of sky.glossary.slice(0, 5)) expect(screen.getAllByText(g.begriff).length).toBeGreaterThan(0)
  })
})

describe('Medikament-Lücken (ARE)', () => {
  it('Item-Name „noch nicht abgedeckt“ erscheint im Lücken-Stil', async () => {
    const med = are.entries.find(x => x.category === 'medikament' && x.medikament?.itemName === 'noch nicht abgedeckt')!
    await setup(`/medikamente/${med.id}`, 'are')
    const art = await screen.findByRole('article')
    const lbl = within(art).getByText('Item-Name')
    expect(lbl.closest('.fld')).toHaveClass('gapf')
    expect(lbl.closest('.fld')!.querySelector('p')).not.toHaveClass('mono')
  })
})
