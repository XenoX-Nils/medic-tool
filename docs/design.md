# UI-Design

Freigegebenes Design (Claude Design, am 31.12.2026 vom Nutzer freigegeben):
https://claude.ai/artifact/PPEAmezicG8xwEaS9XvFVC

## Artboards

| Artboard | Zeigt |
|---|---|
| Startseite | Lernstand pro Script, Weitermachen, Schnellzugriff, Fragen nach Thema |
| Erster Start: Script-Wahl | ARE/SKY-Karten, Hinweis „lokal, pro Script getrennt“ |
| Einstellungen | Script-Umschalter, Hotkey mit Fehlerzustand, Fenster-Optionen, Zurücksetzen |
| Kompaktmodus | 420 × 640, Suche + Eintrag (ARE · Morphin) |
| Fallkarte: Untersuchen | Körperschema + Körperteil-Buttons, Befund, Monitor |
| Fallkarte: Behandeln | Optionen mit Tasten 1–3, Glossar-Unterstreichung |
| Fallkarte: Feedback | falsche Wahl, Monitor mit Delta, „So geht's im Script“ + Quelle |
| Fallkarte: Abschluss | Schritte, Fehler, Lernpunkte, Quellen |
| Nachschlagewerk | Suche, Kategorie-Chips, Liste, Eintrag, Glossar-Tooltip, „Am Körper suchen“ |
| Medikament | Felder, „noch nicht abgedeckt“ gestrichelt, Quellen mit Typ |
| Test: Frage | Fortschrittsleiste pro Frage, Optionen A–D |
| Test: Auswertung | Prozent mit 80-%-Grenze, Themen, falsch beantwortete Fragen mit Erklärung |

## Regeln aus dem Design

- App-Rahmen: Seitenleiste 224 px (Übersicht, Training, Nachschlagen, Test, Einstellungen; unten Script-Tag + Version, „Script wechseln“, Hotkey), Kopfzeile 56 px mit Breadcrumb und Buttons „Immer im Vordergrund“ und „Kompaktmodus“.
- Vitalwerte immer in `--font-mono`; Farbe nach Status `--ok`/`--warn`/`--crit`, nie Farbe allein (Legende/Text dabei).
- Monitor zeigt nur Werte, die das Szenario setzt (ARE: kein SpO₂; Blutzucker nur wenn gesetzt).
- Glossar-Begriffe: gepunktete Unterstreichung in `--accent`, Tooltip mit Erklärung, Aliassen, Quelle.
- „noch nicht abgedeckt“: gestrichelter Rahmen, kursiv, `--text-muted`.
- Klickflächen mindestens 44 px; echte `<button>`/`<a>`/`<input>` mit Label.
- Tokens: `src/styles/tokens.css`.

## Änderungen nach Freigabe

- 31.12.2026: Logo des Nutzers übernommen (`docs/assets/logo.png`; Kreuz-Marke als App-Icon `src-tauri/icons/*` und Seitenleiste `src/assets/logo-mark.png`). Akzentfarbe auf Logo-Mint `#01F4B9` umgestellt (vorher Cyan `#22D3EE`), auf Wunsch des Nutzers.
- 31.12.2026: Standard-Hotkey von „Strg + Umschalt + M“ auf „Strg + Alt + M“ geändert: Strg + Umschalt + M ist auf vielen PCs schon belegt (z. B. Microsoft Teams: Stummschalten), beim manuellen Test bestätigt.
