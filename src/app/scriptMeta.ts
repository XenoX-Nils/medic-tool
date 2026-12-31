import type { ContentBundle, ScriptId } from '../content/schema'

export const SCRIPT_META: Record<ScriptId, { tag: string; name: string; text: string }> = {
  are: {
    tag: 'ARE', name: 'Advanced Roleplay Environment',
    text: 'von veryinsanee · Wunden, Blutverlust-Klassen, Triage und Medikamente wie Morphin und Epinephrin.',
  },
  sky: {
    tag: 'SKY', name: 'Sky-Systems Ambulance Job',
    text: 'Vitals-Tablet mit Puls, Blutdruck, SpO₂ und Blutzucker, Minigames und Behandlungsmenü.',
  },
}

const KEY_DE: Record<string, string> = { CommandOrControl: 'Strg', Control: 'Strg', Ctrl: 'Strg', Shift: 'Umschalt' }
export const formatHotkey = (h: string) => h.split('+').map(k => KEY_DE[k] ?? k).join(' + ')

/** Script-Version aus den Inhalten (entries[].scriptVersion), z. B. „v2.56.0“. */
export function bundleVersion(b: ContentBundle): string {
  const v = b.entries[0]?.scriptVersion
  return v ? (v.startsWith('v') ? v : `v${v}`) : ''
}
