# Medic Tool – Design

Stand: 2026-12-31 · Status: Entwurf zur Freigabe

## 1. Worum es geht

Ein Windows-Desktop-Programm (EXE), mit dem **FiveM-Spieler** lernen, die beiden Medic-Scripts
**ARE** (Advanced Roleplay Environment – Medical System) und **Sky** (Sky-Systems Ambulance Job)
zu bedienen. Statt eine Doku zu lesen, lernt man **interaktiv**: an geführten Einsätzen,
in einem Nachschlagewerk und mit Wissenstests.

**Für wen:** Spieler, die auf *irgendeinem* FiveM-Server als Medic spielen – sowohl Neulinge, die
trainieren wollen, als auch Erfahrene, die im Einsatz schnell etwas nachschlagen.
Das Tool ist **für Spieler, nicht für Server**: keine Server-Installation, kein Login, unabhängig
vom Framework (ESX, QBCore, Qbox, Standalone).

**Warum:** Die Scripts sind komplex (Vitalwerte, Verletzungen pro Körperteil, Medikamente), die
offiziellen Dokus sind auf Server-Admins ausgerichtet, nicht auf Spieler. Es fehlt ein Ort, an dem
man die Bedienung *übt*.

## 2. Ziele, Nicht-Ziele, Anti-Ziele

**Ziele**
- Training mit interaktiven Fallkarten (inkl. Körperschema) für beide Scripts.
- Nachschlagewerk inkl. vollständiger Medikamenten-Übersicht und Glossar der Fachbegriffe.
- Wissenstests mit Auswertung und lokal gespeichertem Fortschritt.
- Professioneller Auftritt: Installer, Auto-Update, eigenständiges Design, Hotkey.

**Nicht-Ziele (erste Version)**
- Keine Verbindung zum Spiel oder zu einem Server, keine Spieler-Erkennung.
- Kein Login, keine Cloud-Synchronisierung, kein Mehrgeräte-Fortschritt.
- Keine Server-spezifischen Konfigurationen (Inhalte beschreiben das Standardverhalten).
- Keine Code-Signierung (später möglich).
- Nur Deutsch; nur Windows.

**Anti-Ziele (wäre ein Fehlschlag, auch wenn es technisch läuft)**
- **Falsche Inhalte.** Eine Lern-App, deren Tests falsche Antworten als richtig werten, ist schlimmer
  als keine. Jede Aussage braucht eine Quelle.
- **Bann-Risiko.** Nichts, was sich in den FiveM-Prozess einklinkt (kein In-Game-Overlay, keine
  Injection, kein Speicherzugriff).
- **Billig-Optik.** Standard-Template-Look widerspricht dem Anspruch „professionell“.

## 3. Rahmenbedingungen

- Läuft parallel zu FiveM → kleiner Speicher-/CPU-Bedarf.
- Jeder Server kann ARE/Sky anders konfigurieren → Inhalte zeigen sichtbar
  „Kann auf deinem Server abweichen“.
- Quellen sind öffentlich: Sky hat eine ausführliche Doku (docs.sky-systems.net); für ARE gibt es
  Installationsdoku (docs.veryinsanee.space), Forenbeiträge (forum.cfx.re), Shop-Seiten und
  vermutlich Videos/Guides von Servern. ARE ist schlechter dokumentiert – Lücken werden offen
  markiert statt erfunden.
- **Kein Zugriff auf die Scripts selbst** (keine Configs, kein Testserver). Inhalte kommen
  ausschließlich aus öffentlichen Quellen. Für ARE gezielt nach **Spieler-Anleitungen** suchen
  (Server-Wikis, Medic-Guides von RP-Servern, Videos, Foren) – laut Nutzer gibt es die.
- Bleiben bei ARE nach gründlicher Recherche Lücken, erscheint die erste Version trotzdem; die
  Lücken sind in der App als „noch nicht abgedeckt“ sichtbar und werden per Update nachgeliefert.
  *(Entscheidung Claude)*

## 4. Ansätze (betrachtet)

| Ansatz | Bewertung |
|---|---|
| **Tauri + React/TypeScript** | Kleine EXE (~5–15 MB), wenig RAM, volle Gestaltungsfreiheit, eingebauter Installer + Updater. Benötigt Rust zum Bauen. **Gewählt.** |
| Electron + React | Gleiches Prinzip, aber 100–150 MB und mehr RAM – unnötig schwer neben FiveM. |
| C# / WPF | Klein und nativ, aber moderne interaktive Oberflächen (Körperschema, animierte Vitalwerte) deutlich aufwendiger. |
| Web-App (GitHub Pages) | Vorher erwogen, vom Nutzer verworfen: er will eine EXE. |
| FiveM-Resource (In-Game) | Verworfen: Tool ist für Spieler, nicht für Server. |
| Echtes In-Game-Overlay | Verworfen: Anti-Cheat-/Bann-Risiko. Ersatz: Hotkey + Immer-im-Vordergrund. |

Der Nutzer hat **Tauri, eigenes Fenster mit Hotkey, kein Overlay** freigegeben.

## 5. Was gebaut wird

### 5.1 App-Grundgerüst
- Startseite: Fortschrittsübersicht + Einstieg in Training / Nachschlagewerk / Tests.
- **Script-Auswahl in den Einstellungen** (ARE oder Sky). Beim ersten Start wird gefragt, danach
  jederzeit in den Einstellungen umschaltbar. Die ganze App (Training, Nachschlagewerk, Tests,
  Glossar-Begriffe aus dem Script) zeigt dann **nur Inhalte des gewählten Scripts**; ein Tag
  (ARE/SKY) im Kopfbereich zeigt, welches aktiv ist. Fortschritt wird pro Script getrennt gespeichert.
  Es gibt **keine** Ansicht, die beide Scripts mischt oder vergleicht.
- **Globaler Hotkey** (Standard **Strg+Umschalt+M**, änderbar): holt das Fenster nach vorne /
  blendet es aus. Eine Tastenkombination statt einer einzelnen F-Taste, weil ein globaler Hotkey
  die Taste dem Spiel wegnimmt und viele Server F-Tasten belegen. *(Entscheidung Claude)*
  Hinweis in der App: funktioniert zuverlässig nur, wenn FiveM im **Fenster- oder randlosen Modus**
  läuft (bei exklusivem Vollbild kann Windows kein Fenster darüberlegen).
- **Immer im Vordergrund** (umschaltbar).
- **Kompaktmodus:** kleines Fenster nur mit Suche + Nachschlagewerk, zum Danebenlegen.
- Einstellungen: aktives Script, Hotkey, Fenster-Optionen, Fortschritt zurücksetzen.
- **Installer** (Startmenü, Deinstallation) und **Auto-Update** über GitHub Releases in einem
  **öffentlichen** Repository (der Updater braucht so keinen eingebetteten Zugangsschlüssel).
  *(Entscheidung Claude)*

### 5.2 Training – Fallkarten mit Körperschema (gewählt: Variante A + B)
- Ein Szenario gehört zu genau einem Script, 4–8 Schritte.
- Jede Fallkarte zeigt: Lagetext, **Live-Vitalwerte** (Puls, Blutdruck, SpO₂, Bewusstsein und was
  das Script sonst nutzt), Schrittanzeige.
- **Schritttypen:**
  - *Entscheidung:* 2–4 Antwortknöpfe.
  - *Untersuchen:* Körperschema, der Spieler klickt Körperteile ab und findet die Verletzungen.
  - *Behandeln:* Körperteil wählen → Item/Aktion wählen (wie im Script-Menü).
- Nach jeder Wahl: richtig/falsch, **Begründung**, und **„So geht's im Script“** (Menüpfad, Item,
  Befehl).
- Falsche Wahl beendet das Szenario nicht: Vitalwerte verschlechtern sich, Spieler kann korrigieren.
  Am Ende Bewertung (z. B. Anzahl Fehler, kritische Fehler).
- Fortschritt: abgeschlossene Szenarien + beste Bewertung pro Szenario.

### 5.3 Nachschlagewerk
- Volltextsuche, Filter nach Kategorie (Script ergibt sich aus den Einstellungen).
- Kategorien: Verletzungen, Behandlungen, **Medikamente**, Items/Ausrüstung, Vitalwerte &
  Grenzwerte, Befehle/Tasten.
- **Körperschema-Einstieg:** Klick auf ein Körperteil → mögliche Verletzungen dort + Behandlung.
- **Medikamenten-Übersicht** (eigener Bereich): pro Script alle Medikamente mit Wirkung,
  Effekt auf Vitalwerte, Einsatzgebiet, Dosierung/Grenzen, Überdosis-/Nebenwirkungen,
  Item-Name und Anwendung im Script (nur das in den Einstellungen gewählte Script).
- **Glossar der Fachbegriffe:** die wichtigsten medizinischen Begriffe und Abkürzungen
  (z. B. SpO₂, Tourniquet, Reanimation/CPR, Schock, Bewusstseinsstufen) sowie Script- und
  RP-Begriffe (z. B. „down“, „Revive“, „Koma“), jeweils kurz und spielerverständlich erklärt.
  Fachbegriffe sind **überall in der App** (Fallkarten, Tests, Nachschlage-Einträge) markiert und
  zeigen beim Darüberfahren/Anklicken ihre Erklärung.
- Jeder Eintrag: Quelle(n) mit Link + Hinweis „Kann auf deinem Server abweichen“.

### 5.4 Tests
- Multiple Choice (eine oder mehrere richtige Antworten), getrennt nach Script und Thema
  (inkl. Medikamente).
- Pro Durchlauf 10–20 zufällig gezogene Fragen, Antworten gemischt.
- **Bestanden ab 80 %.** Auswertung mit allen falschen Antworten + Erklärung + Link zum
  passenden Nachschlage-Eintrag.
- Verlauf aller Versuche und Fortschrittsanzeige pro Thema.

### 5.5 Inhalte
- Alle Inhalte (Szenarien, Nachschlage-Einträge, Medikamente, Testfragen) liegen als **Datendateien
  getrennt vom Code**, mit festem, geprüftem Schema. Neue Inhalte oder ein drittes Script
  brauchen keine Code-Änderung.
- Inhalte werden per Internet-Recherche erstellt; **jede Aussage hat eine Quelle**. Unsicheres wird
  als „nicht verifiziert“ markiert oder weggelassen – nie erfunden.
- Testfragen und Szenario-Antworten dürfen nur auf Einträgen beruhen, die im Nachschlagewerk
  stehen (eine Wahrheitsquelle).
- Umfang erste Version (Richtwert): pro Script ≥ 5 Szenarien, vollständige Medikamentenliste,
  ≥ 40 Testfragen **pro Script**. *(Entscheidung Claude)*
- **Quellenarten** *(Entscheidung Claude)*: offizielle Doku, Forenbeiträge (cfx.re), Shop-Seiten,
  Videos/Server-Guides. Jede Quelle trägt ihren Typ; jeder Eintrag einen Status
  `verifiziert` / `nicht verifiziert`. **Tests und Szenarien verwenden nur verifizierte Einträge.**
  Ein Eintrag gilt als verifiziert, wenn er aus offizieller Doku stammt oder von ≥ 2 unabhängigen
  Quellen gestützt wird.
- **Eigene Worte + Link** *(Entscheidung Claude)*: Texte aus Dokus/Shop-Seiten der (kostenpflichtigen)
  Scripts werden nicht kopiert, sondern in eigenen Worten zusammengefasst und verlinkt; keine
  fremden Icons/Grafiken. Jeder Eintrag hat ein Feld für die Script-Version, auf die er sich bezieht.

### 5.6 Speicherung
- Fortschritt, Testverlauf und Einstellungen lokal im Benutzerprofil (AppData), ohne Login.
- Inhalts-Updates kommen mit App-Updates.

### 5.7 Design
- **Das visuelle Design wird in Claude Design erstellt** (Design-Artifact mit Artboards auf
  claude.ai), bevor die Oberfläche umgesetzt wird. Mindestens: Startseite, Script-Auswahl beim
  ersten Start, Fallkarte (Entscheidung, Untersuchen mit Körperschema, Behandeln, Feedback),
  Nachschlagewerk inkl. Medikamente und Glossar-Tooltip, Test + Auswertung, Einstellungen,
  Kompaktmodus. Der Nutzer gibt das Design frei; die React-Oberfläche setzt die freigegebenen
  Artboards um.
- Leitlinie: dunkles, medizinisches Interface im Stil eines Rettungswagen-Monitors (vgl. Entwurf in
  `.superpowers/brainstorm/`): Monospace-Zahlen für Vitalwerte, Farbcodes rot/gelb/grün,
  Akzentfarbe Cyan, Script-Tag (ARE/SKY) sichtbar.

## 6. Qualität

- Logik (Szenario-Ablauf, Vitalwert-Änderungen, Test-Bewertung, Fortschritt) wird testgetrieben
  entwickelt.
- Inhaltsdateien werden beim Build gegen ihr Schema geprüft (fehlende Quellen, kaputte Verweise,
  Fragen ohne richtige Antwort → Build schlägt fehl).

## 7. Dem Builder überlassen

- Genaue Projektstruktur, State-Management, Styling-Lösung, Format der Datendateien (JSON/YAML/MD).
- Konkrete Vitalwert-Simulation (wie stark sich Werte bei Fehlern verändern), solange sie zu den
  recherchierten Script-Werten passt.
- Aufbau der Körperschema-Grafik (SVG empfohlen).
- Reihenfolge der Umsetzung; empfohlen: Inhalts-Recherche (früh, weil sie den Umfang bestimmt) →
  UI-Design in Claude Design + Freigabe → Grundgerüst → Inhaltsschema → Nachschlagewerk/Glossar → Tests → Training →
  Installer/Updater → Inhalte auffüllen.
- Name/Branding der App (Arbeitstitel „Medic Tool“).
