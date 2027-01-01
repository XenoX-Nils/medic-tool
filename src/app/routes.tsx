import logoMark from '../assets/logo-mark.png'
import { useEffect, useRef, useState } from 'react'
import { BusyContext } from './busy'
import { NavLink, Navigate, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router'
import { useContent, useSettings } from './settings'
import { bundleVersion, formatHotkey } from './scriptMeta'
import { ScriptTag } from '../components/ScriptTag'
import { FirstRun } from '../features/first-run/FirstRun'
import { HomePage } from '../features/home/HomePage'
import { SettingsPage } from '../features/settings/SettingsPage'
import { ReferenceEntry, ReferenceIndex, ReferencePage } from '../features/reference/ReferencePage'
import { MedicationPage } from '../features/reference/MedicationPage'
import { GlossaryPage } from '../features/reference/GlossaryPage'
import { TrainingList, TrainingScenario } from '../features/training/TrainingPage'
import { QuizPage } from '../features/quiz/QuizPage'
import { CompactView } from '../features/compact/CompactView'
import { useCompact } from '../desktop/useCompact'
import { useHotkeyStatus } from '../desktop/context'

const Icon = ({ d }: { d: string }) => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
)
const NAV = [
  { to: '/', label: 'Übersicht', end: true, d: 'M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z' },
  { to: '/training', label: 'Training', d: 'M2 12h4l3-8 4 16 3-8h6' },
  { to: '/nachschlagen', label: 'Nachschlagen', d: 'M4 4h6a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H4zM20 4h-6a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h7z' },
  { to: '/test', label: 'Test', d: 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zM8 12l3 3 5-6' },
  { to: '/einstellungen', label: 'Einstellungen', d: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z' },
]

/** Kopfzeile: aktueller Bereich, bei Training und Nachschlagen mit Unterebene. */
function crumbFor(pathname: string, bundle: { scenarios: { id: string; titel: string }[]; entries: { id: string; titel: string }[] }): string {
  const [seg, id] = pathname.split('/').filter(Boolean)
  switch (seg) {
    case undefined: return 'Übersicht'
    case 'training': { const t = id && bundle.scenarios.find(s => s.id === id)?.titel; return t ? `Training · ${t}` : 'Training' }
    case 'nachschlagen': { const t = id && bundle.entries.find(e => e.id === id)?.titel; return t ? `Nachschlagen · ${t}` : 'Nachschlagen' }
    case 'medikamente': return 'Nachschlagen · Medikamente'
    case 'glossar': return 'Nachschlagen · Glossar'
    case 'test': return 'Test'
    case 'einstellungen': return 'Einstellungen'
    default: return 'Übersicht'
  }
}

function Shell() {
  const { settings, update, setScript } = useSettings()
  const bundle = useContent()
  const script = settings.script!
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const setCompact = useCompact()
  const [hkStatus] = useHotkeyStatus()
  const prev = useRef(script)
  const busy = useRef(false)
  const [confirmSwitch, setConfirmSwitch] = useState(false)
  const confirmRef = useRef<HTMLHeadingElement>(null)
  const switchBtn = useRef<HTMLButtonElement>(null)
  const closeConfirm = () => { setConfirmSwitch(false); switchBtn.current?.focus() }
  useEffect(() => { if (confirmSwitch) confirmRef.current?.focus() }, [confirmSwitch])
  const other = script === 'are' ? 'sky' : 'are'
  // Script-Wechsel: laufende Zustände verwerfen (Outlet wird per key neu gemountet) und zur Startseite.
  useEffect(() => {
    if (prev.current !== script) { prev.current = script; navigate('/', { replace: true }) }
  }, [script, navigate])

  return (
    <div className="app">
      <nav className="side" aria-label="Hauptnavigation">
        <div className="logo">
          <img src={logoMark} width={28} height={28} alt="" />
          MEDIC TOOL
        </div>
        {NAV.map(n => (
          <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => `nav${isActive || (n.to === '/nachschlagen' && /^[/](medikamente|glossar)/.test(pathname)) ? ' on' : ''}`}>
            <Icon d={n.d} />{n.label}
          </NavLink>
        ))}
        <div style={{ flex: 1 }} />
        <div className="scriptbox">
          <div className="row-between"><ScriptTag script={script} /><span className="mono muted tiny">{bundleVersion(bundle)}</span></div>
          <button ref={switchBtn} className="link-btn small" onClick={() => (busy.current ? setConfirmSwitch(true) : setScript(other))}>Script wechseln</button>
        </div>
        {hkStatus === 'belegt' || hkStatus === 'ungueltig'
          ? <div className="mono muted tiny hk hk-off"><s>{formatHotkey(settings.hotkey)}</s> nicht aktiv</div>
          : <div className="mono muted tiny hk">{formatHotkey(settings.hotkey)}</div>}
      </nav>
      <main className="main">
        <header className="top">
          <span className="crumb">{crumbFor(pathname, bundle)}</span>
          <div className="row-gap">
            <button className={`ibtn${settings.alwaysOnTop ? ' on' : ''}`} aria-label="Immer im Vordergrund" aria-pressed={settings.alwaysOnTop}
              onClick={() => update({ alwaysOnTop: !settings.alwaysOnTop })}>
              <Icon d="M9 4h6l-1 6 4 4H6l4-4zM12 14v7" />
            </button>
            <button className="ibtn" aria-label="Kompaktmodus" onClick={() => setCompact(true)}>
              <Icon d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7" />
            </button>
          </div>
        </header>
        {confirmSwitch && (
          <div className="panel danger stack switch-confirm" role="alertdialog" aria-labelledby="switch-h" aria-describedby="switch-d" onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); closeConfirm() } }}>
            <h2 id="switch-h" ref={confirmRef} tabIndex={-1}>Script wechseln?</h2>
            <p id="switch-d">Laufender Test/Fall wird verworfen. Script trotzdem wechseln?</p>
            <div className="row-gap">
              <button type="button" className="btn danger-btn" onClick={() => { setConfirmSwitch(false); setScript(other) }}>Ja, Script wechseln</button>
              <button type="button" className="btn" onClick={closeConfirm}>Abbrechen</button>
            </div>
          </div>
        )}
        <BusyContext.Provider value={busy}><div className="content"><Outlet key={script} /></div></BusyContext.Provider>
      </main>
    </div>
  )
}

export function AppRoutes() {
  const { settings } = useSettings()
  if (!settings.script) return <FirstRun />
  return (
    <Routes>
      <Route path="kompakt" element={<CompactView />} />
      <Route element={<Shell />}>
        <Route index element={<HomePage />} />
        <Route path="training">
          <Route index element={<TrainingList />} />
          <Route path=":id" element={<TrainingScenario />} />
        </Route>
        <Route path="nachschlagen" element={<ReferencePage />}>
          <Route index element={<ReferenceIndex />} />
          <Route path=":id" element={<ReferenceEntry />} />
        </Route>
        <Route path="medikamente/:id?" element={<MedicationPage />} />
        <Route path="glossar" element={<GlossaryPage />} />
        <Route path="test" element={<QuizPage />} />
        <Route path="einstellungen" element={<SettingsPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
