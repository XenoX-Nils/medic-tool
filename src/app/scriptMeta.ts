import type { ScriptId } from '../content/schema'

export const SCRIPT_META: Record<ScriptId, { tag: string; name: string; version: string; text: string }> = {
  are: {
    tag: 'ARE', name: 'Advanced Roleplay Environment', version: 'Doku-Stand v2',
    text: 'von veryinsanee · Wunden, Blutverlust-Klassen, Triage und Medikamente wie Morphin und Epinephrin.',
  },
  sky: {
    tag: 'SKY', name: 'Sky-Systems Ambulance Job', version: 'v2.56.0',
    text: 'Vitals-Tablet mit Puls, Blutdruck, SpO₂ und Blutzucker, Minigames und Behandlungsmenü.',
  },
}

const KEY_DE: Record<string, string> = { CommandOrControl: 'Strg', Control: 'Strg', Ctrl: 'Strg', Shift: 'Umschalt' }
export const formatHotkey = (h: string) => h.split('+').map(k => KEY_DE[k] ?? k).join(' + ')
