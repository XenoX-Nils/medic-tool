<p align="center"><img src="docs/assets/logo.png" alt="Medic Tool" width="480"></p>

# Medic Tool

Ein Lernwerkzeug für Spielerinnen und Spieler, die die FiveM-Medic-Scripts **ARE** (Advanced Roleplay Environment) und **Sky** (Sky-Systems Ambulance Job) lernen wollen.

- Kein Login.
- Keine Verbindung zu FiveM.
- Alle Daten bleiben lokal auf deinem PC.

## Funktionen

- **Training:** Szenarien durchspielen, untersuchen, entscheiden, behandeln, mit Rückmeldung zu jedem Schritt.
- **Nachschlagen:** Referenz, Medikamente und Glossar mit Suche.
- **Test:** Fragen zu einem Thema oder gemischt, mit Auswertung.
- **Lernstand:** Fortschritt pro Script, jederzeit zurücksetzbar.
- **Globaler Hotkey und Kompaktmodus:** Das Fenster liegt als schmale Ansicht neben dem Spiel.
- **Quellen:** Jede Aussage zeigt ihre Quelle in der App.

## Installation

1. Auf der Seite [Releases](https://github.com/XenoX-Nils/medic-tool/releases) die Datei `Medic Tool_<Version>_x64-setup.exe` herunterladen.
2. Ausführen. Die Installation geschieht nur für deinen Benutzer und braucht keine Administratorrechte.

**Hinweis zu Windows SmartScreen:** Der Installer ist nicht signiert (nur die Update-Pakete sind es). Windows zeigt deshalb evtl. „Windows hat den PC geschützt“. Klicke auf **Weitere Informationen** und dann auf **Trotzdem ausführen**.

## Benutzung

- **Hotkey:** `Strg+Alt+M` zeigt oder versteckt das Fenster, auch während FiveM läuft. Die Kombination lässt sich in den Einstellungen ändern.
- FiveM muss im **Fenstermodus** oder im **randlosen Vollbildmodus** laufen. Im exklusiven Vollbild kann ein Fenster nicht darüber erscheinen und der Hotkey nicht wirken.
- **Server-Abweichungen:** Die Inhalte stammen aus der öffentlichen Dokumentation der Scripts und, wo diese nicht reicht, aus Forum-, Shop- und Videoquellen. Jeder Eintrag nennt seine Quellen. Kann auf deinem Server abweichen: Frag im Zweifel deine Leitung.

## Auto-Update

Beim Start sucht die App im Hintergrund nach einer neuen Version und lädt sie, falls vorhanden, herunter. Dann erscheint der Hinweis „Update bereit – Neustart für Update“. Mit „Jetzt neu starten“ wird installiert. Die Prüfung lässt sich in den Einstellungen unter „Automatisch nach Updates suchen“ abschalten. Ohne Internet passiert nichts, es erscheint keine Fehlermeldung.

## Haftungsausschluss

Dieses Projekt ist ein inoffizielles Lernwerkzeug. Es steht in keiner Verbindung zu den Autoren von ARE (veryinsanee) oder zu Sky-Systems. Die Inhalte stammen aus öffentlicher Dokumentation, und jede Aussage hat in der App eine Quelle.

## Entwicklung

```
npm install
npm run tauri dev        # Desktop-App mit Hot Reload
npm test                 # Unit- und Komponententests
npm run check:content    # Inhalte prüfen (Quellen, Verweise); mit -- --release streng
npm run tauri build      # Installer bauen (Signaturschlüssel in TAURI_SIGNING_PRIVATE_KEY)
```

Releases entstehen beim Push eines Tags `v*` über `.github/workflows/release.yml` als Entwurf.
