# Recherche: Advanced Roleplay Environment (ARE, `visn_are`) von veryinsanee

Stand der Recherche: 2026-12-31. Alle Texte in eigenen Worten. Quelltyp je Aussage in Klammern.
Gemeint ist ausschließlich das Script "Advanced Roleplay Environment" von veryinsanee (Ressourcenname `visn_are`). Treffer zu anderen Scripts (Skelly System und andere Reseller-Namen, "Advanced Health System", AI-Medics, andere Server-Wikis) wurden verworfen. Hinweis: Die Seiten wurden per Abruf-Tool gelesen, das Seiteninhalte zusammenfasst; Screenshots auf den Doku-Seiten (Beispielkonfigurationen) waren nicht lesbar.

Quellen-Abkürzungen (alle `doku` = offizielle Doku des Herstellers, sofern nicht anders angegeben). Alle Doku-Seiten stammen vom selben Hersteller und zählen daher NICHT als voneinander unabhängige Quellen:

- [GG] https://docs.veryinsanee.space/advanced-roleplay-environment/guides/basic-gameplay-guide
- [MED] .../guides/basic-gameplay-guide/medications
- [WB] .../guides/basic-gameplay-guide/wounds-and-bandages
- [BL] .../guides/basic-gameplay-guide/blood-loss-ivs-stabilzation (Schreibweise der URL so im Original)
- [SK] .../guides/basic-gameplay-guide/surgical-kit-and-emergency-revive-kit
- [CPR] .../guides/basic-gameplay-guide/cardiac-arrest-and-cpr
- [MCI] .../guides/basic-gameplay-guide/mass-casualty-incidents-and-triage
- [HR] .../guides/basic-gameplay-guide/heart-rate-and-blood-pressure
- [AM] .../guides/advanced-configuration-guide/adding-medications
- [AI] .../guides/advanced-configuration-guide/adding-infusions
- [AB] .../guides/advanced-configuration-guide/adding-bandages
- [AJ] .../guides/advanced-configuration-guide/adding-injuries
- [CC] .../guides/basic-configuration-guide/client-configuration
- [SC] .../guides/basic-configuration-guide/server-configuration
- [INST] https://docs.veryinsanee.space/advanced-roleplay-environment/installation
- [API] https://docs.veryinsanee.space/advanced-roleplay-environment/api-reference
- [PLG] https://docs.veryinsanee.space/advanced-roleplay-environment/plugin-support
- [IDX] https://docs.veryinsanee.space/llms.txt (Seitenindex der Doku)
- [REF] https://veryinsanee.github.io/visn_are_docs/ (`doku`, LDoc-Referenz des Herstellers)
- [CFX] https://forum.cfx.re/t/standalone-advanced-roleplay-environment-medical-system-v2-paid/1996911 (`forum`, Release-Thread des Herstellers; Seite 1)
- [CFX3] derselbe Thread, `?page=3` (`forum`)
- [CFX4] derselbe Thread, `?page=4` (`forum`)

(`.../` steht für `https://docs.veryinsanee.space/advanced-roleplay-environment/`.)

## 1. Script-Version

- Das Script heißt "Advanced Roleplay Environment v2"; eine Versionsnummer oder ein Changelog steht im Release-Thread nicht (forum, [CFX]) [unverifiziert].
- Letzte im Thread genannte Aktualisierung: 25.07.2022, Hinweis "Now standalone" (forum, [CFX]) [unverifiziert].
- Die Installationsdoku nennt keine Script-Version, nur unterstützte Frameworks: ESX (1.1 oder älter, 1.2, Legacy oder neuer) und qb-ambulancejob 1.0.0 (doku, [INST]) [verifiziert].
- Die LDoc-Referenz wurde zuletzt am 2022-10-08 generiert und nennt keine Version (doku, [REF]) [verifiziert].
- Keine Abhängigkeiten, läuft standalone (doku, [INST]) [verifiziert].
- Eingebaute Integration für ESX und QBCore (doku, [INST]) [verifiziert].
- Derselbe Sachverhalt (standalone, Integration für ESX und QBCore) steht auch im Release-Thread (forum, [CFX]) [unverifiziert]; Hersteller-Quelle, keine unabhängige Bestätigung.
- Aktuelle Script-Version: **Lücke** (nicht belegbar, siehe Lücken).

## 2. Vitalwerte und Grenzwerte

- Das Script simuliert Puls, Blutdruck, Schmerz und Blutvolumen (forum, [CFX]) [unverifiziert].
- Puls-Kategorien (doku, [HR]) [verifiziert]: grün 46 bis 119 bpm (normal), gelb ab 120 bpm (hoch), rot 45 bpm (niedrig), schwarz 0 bpm (kein Puls). Für 1 bis 44 bpm ist keine Kategorie definiert (doku, [HR]) [verifiziert]. Hinweis: Der Einzelwert "rot = 45 bpm" neben grün 46-119 wirkt wie ein Fehler oder eine Eigenart der Seite; es gibt also keinen belegten Bereich für 1-44 bpm. Content-Autoren dürfen keine Fragen auf einen 1-44-bpm-Bereich bauen.
- Blutdruck-Kategorien in mmHg (doku, [HR]) [verifiziert]: normal systolisch < 120 und diastolisch < 80; erhöht systolisch 120-129 und diastolisch < 80; Hypertonie Stufe 1 systolisch 130-139 oder diastolisch 80-89; Stufe 2 systolisch >= 140 oder diastolisch >= 90; hypertensive Krise systolisch > 180 und/oder diastolisch > 120. Ob und wie Zwischenwerte (z. B. 125/85) einzuordnen sind, steht nicht dabei (doku, [HR]) [verifiziert]. Die Seite nennt keine Spielwirkungen der Kategorien (doku, [HR]) [verifiziert].
- Standardwerte: Herzfrequenz 80, Blutvolumen 6000 ml, peripherer Widerstand 100 (forum, [CFX]) [unverifiziert].
- Bildschirm-Unschärfe bei hohem Blutverlust, wenn das Blutvolumen auf 4200 ml oder weniger fällt (doku, [CC]) [verifiziert].
- Der Puls sinkt im bewusstlosen Zustand pro Sekunde um 0,06 (Standard); im Non-Recovery-Modus (Beta) um 4,54 pro Sekunde (doku, [CC]) [verifiziert].
- [widersprüchlich – nicht verwenden] Non-Recovery-Modus bei Puls 0: Standardwert 60000 x 5 ms (= 5 Minuten), die Beschreibung auf derselben Seite nennt 3 Minuten; die Seite widerspricht sich selbst, keine Frage darauf bauen (doku, [CC]).
- Standard für Verblutungs-/Todeszeit: 900 Sekunden, durch CPR verlängerbar (forum, [CFX]) [unverifiziert].
- Blutverlust-Klassen (doku, [BL]) [verifiziert]:

| Klasse | Beschreibung | Blutvolumen | Quelle |
|---|---|---|---|
| 1 | keine Warnung | 6 Liter (Standard) | doku, [BL] [verifiziert] |
| 2 | etwas Blut verloren | 5,1 Liter | doku, [BL] [verifiziert] |
| 3 | viel Blut verloren | 4,2 Liter | doku, [BL] [verifiziert] |
| 4 | sehr viel Blut verloren | 3,6 Liter | doku, [BL] [verifiziert] |
| 5 | tödliche Menge verloren | 3 Liter | doku, [BL] [verifiziert] |

- Stabil ist ein Patient laut Doku, wenn alle vier Bedingungen zutreffen: Blutung langsamer als 1/4 des Herzzeitvolumens (praktisch: alle Wunden verbunden), Puls über 40, Blutdruck über 50/60, Blutverlust Klasse 1 oder 2 (doku, [BL]) [verifiziert].
- Klasse 5 soll ein angehender Medic laut Guide nicht behandeln (Stabilisieren bräuchte über 2 Liter Infusion); Klasse 4 nur, wenn die Vorräte es zulassen (doku, [BL]) [verifiziert].
- Infusionsrate (Standard): 4,1667 ml/s, also 250 ml in 60 Sekunden (forum, [CFX]) [unverifiziert].

## 3. Verletzungen pro Körperteil

- Jede Gliedmaße kann verschiedene Verletzungsarten erhalten; jede Art hat eigenen Schmerz, eigene Blutung und eigene empfohlene Behandlung (doku, [WB]) [verifiziert]. Beispiele: Schuss kann Avulsion verursachen, Fahrzeugaufprall Quetschung, Abrasion oder Kontusion (forum, [CFX]) [unverifiziert].
- Wundarten (doku, [WB]) [verifiziert]:
  - Abrasion (Schürfwunde): Reibung an rauer Fläche, typisch bei Fahrzeugunfall und Sturz.
  - Avulsion: gewaltsames Herausreißen einer größeren Struktur, z. B. bei größeren Schusswunden.
  - Kontusion: Prellung, innere Struktur geschädigt ohne Hautverletzung; Fahrzeugunfall oder Sturz.
  - Crush (Quetschung): Haut reißt, darunterliegende Strukturen werden zerrissen oder zertrümmert; Sturz oder Fahrzeugunfall.
  - Cut (Schnitt): glatte Ränder; vor allem durch Splitter und Explosionen.
  - Laceration (Risswunde): unregelmäßige Ränder; meist Fahrzeugunfall oder Sturz.
  - Velocity Wound: kleine Objekte mit hoher Geschwindigkeit, z. B. Kugeln, kleine Splitter.
  - Puncture Wound (Stichwunde): tief und schmal durch spitze Gegenstände wie Messer.
- Konfigurierbare Verletzungsfelder: `causes` (Schadensarten), `bleeding`, `pain` (höher = stärker steigender Puls), `minDamage`, `maxDamage`, `causeLimping` (nur Beine), `causeWeaponAimShake` (nur Arme), `needSewing` (bei Erfüllung der Bedingungen 40 % Chance auf Nähbedarf), `exclusiveBodyParts` (z. B. `{ "head" }`), `timeout` (Sekunden bis Selbstheilung); `causeFracture` ist laut Doku noch nicht implementiert (doku, [AJ]) [verifiziert].
- Hinken bei Beinverletzung, optional Ragdoll beim Laufen (25 % Chance, 2000 ms); Zielzittern bei Armverletzung (Beta, standardmäßig aus) (forum, [CFX]) [unverifiziert].
- Bildschirmeffekte standardmäßig für Blutung und Schmerz (doku, [CC]) [verifiziert].
- Vollständige Liste der Körperteile und der Zuordnung Wundart zu Körperteil: **Lücke** (steht nur im Spielcode `injuries.lua`).

## 4. Behandlungen und Abläufe

- Heilen läuft über ein eigenes Medic-Menü; das alte Revive-Menü funktioniert nach der Installation nicht mehr (forum, [CFX4]) [unverifiziert].
- Ein angeschossener Spieler blutet weiter, bis ein Verband angelegt wird (forum, [CFX4], Aussage des Herstellers) [unverifiziert].
- Verbandsarten (doku, [WB]) [verifiziert]:
  - Field Dressing: durchschnittlich, vielseitig, nicht spezialisiert.
  - Packing Bandage: höhere Wiederöffnungschance als Field Dressing, dafür längere Verzögerung bis zur Wiederöffnung.
  - Elastic Bandage: behandelt jede Wunde mit einem einzigen Verband, aber deutlich höhere Wiederöffnungschance und kürzere Verzögerung.
  - QuikClot: unterstützt die natürliche Gerinnung, deutlich weniger wirksam, aber sehr geringe Wiederöffnungschance; Wiederöffnung dauert lange.
- Bandagen-Konfigfelder: `effectiveness` (höherwertige Verletzungen werden zuerst versorgt), `cooldown` (Sekunden der Anwendung, Beispiel 10), `reopeningChance` (0-1, bei Wunden mit Nähbedarf), `reopeningMinDelay`, `reopeningMaxDelay` (doku, [AB]) [verifiziert]. Standard: 10 % Wiederöffnung, Verzögerung 120-200 s (forum, [CFX]) [unverifiziert].
- Surgical Kit: gehört zur Spezialausrüstung des Medics und verschließt verbundene Wunden durch Nähen dauerhaft (doku, [SK]) [verifiziert]. Das Nähsystem ist standardmäßig aktiv (`m_enableSewings`), Blutverlust beim Nähen 0,1 (doku, [CC]) [verifiziert].
- Emergency Revive Kit (ERK): setzt den Patientenstatus vollständig auf Standard zurück, egal welche Zustände vorliegen (doku, [SK]) [verifiziert].
- Infusionen (doku, [BL]) [verifiziert]: Blut (überträgt Blut, Menge vorsichtig wählen) und Propofol (Narkose, hält bis die Infusion durchgelaufen ist). Zusätzlich nennt der Thread Blut- und Nährstoffinfusionen mit unterschiedlicher Wirkung (forum, [CFX]) [unverifiziert].
- Infusions-Konfigfelder: `availableVolumes` (z. B. 100 und 200 ml), `cooldown` (Sekunden der UI-Aktion), `ivChangePerSecond` (ml pro Sekunde), `onTick`, `onFinish`; bei 3 ml/s braucht eine 100-ml-Infusion rund 34 Sekunden (doku, [AI]) [verifiziert].
- Herzstillstand (kein Puls), Reihenfolge laut Guide (doku, [CPR]) [verifiziert]: 1. Tourniquets an verletzten Gliedmaßen, 2. Kopf und Torso verbinden, 3. CPR bis Puls zurückkehrt oder ein Medic übernimmt. Puls nach je 2 CPR-Runden prüfen; nicht während der CPR prüfen, da das ein falsch positives Ergebnis liefert (doku, [CPR]) [verifiziert].
- CPR kann die Todeszeit verlängern (forum, [CFX]) [unverifiziert]. Aktionen Puls prüfen, Blutdruck prüfen, CPR sind konfigurierbar (forum, [CFX]) [unverifiziert].
- Nicht-Medics können Bewusstlose mit bestimmten Behandlungen wiederbeleben; manche Verletzungen brauchen Spezial-Items (forum, [CFX]) [unverifiziert].
- Massenanfall und Triage (doku, [MCI]) [verifiziert, außer den als widersprüchlich markierten Teilen]: Zuerst sichten, wer welche Versorgung wann braucht. Kategorien: Immediate (rot, sofortige qualifizierte Versorgung), Delayed (gelb) [widersprüchlich – nicht verwenden: die Seite wiederholt dort die Beschreibung von Immediate, vermutlich Kopierfehler], Minor (grün, kaum Versorgung, kann sich bei Bewusstsein oft selbst helfen), Expectant (schwarz, Behandlung ginge auf Kosten anderer; Beispiel der Seite "Class 5 blood loss", obwohl [MCI] selbst nur vier Triage-Kategorien aufführt; die fünf Blutverlust-Klassen stehen auf [BL] [widersprüchlich – nicht verwenden]). Medics haben immer Vorrang. Die Seite nennt keine Zahlenkriterien.
- Triage-System serverseitig schaltbar (`m_triageSystem`); 3D-Triage-Marker standardmäßig an, sichtbar bis 7 GTA-Einheiten, Aktualisierung alle 1000 ms (doku, [SC], [CC]) [verifiziert].
- Tragen: Bewusstlose können getragen und in Fahrzeuge gesetzt oder herausgeholt werden; Leichensäcke (Bodybags) sind möglich (forum, [CFX]) [unverifiziert]. Nach dem Einpacken beträgt die Bewusstlosigkeitsdauer standardmäßig 300 Sekunden (doku, [CC]) [verifiziert].
- Notruf-Funktion: Knopfdruck im toten Zustand, Cooldown 120 s, Empfänger ambulance, Standard-Telefon gcphone (forum, [CFX]) [unverifiziert].
- Spawn-Schutz: Schaden wird nach 7500 ms nach Spawn aktiviert (forum, [CFX]) [unverifiziert].
- Eine genaue Schritt-für-Schritt-Prozedur für Verbandsauswahl je Wundart und für das Stabilisieren nennt die Doku nicht (doku, [WB], [BL]) [verifiziert].

## 5. Medikamente

Die Doku nennt in [MED] drei Medikamente. Item-Namen (`itemName`) sind für keines belegt: **Lücke**. Konkrete Dosierung und Überdosis-Grenzen je Medikament sind ebenfalls nicht dokumentiert. Allgemeine Regel der Doku: Niemand soll sich selbst oder anderen Medikamente geben, ohne vorher einen Medic zu fragen und die Erlaubnis zu haben (doku, [MED]) [verifiziert].

| Feld | Morphin | Epinephrin (Adrenalin) | Fentanyl | Propofol (Infusion) |
|---|---|---|---|---|
| wirkung | Schmerzmittel (doku, [MED]) [verifiziert] | Adrenalin; erhöht Chance auf spontanes Aufwachen (doku, [MED]) [verifiziert] | Schmerzmittel (doku, [MED]) [verifiziert] | Narkose bis die Infusion endet (doku, [BL]) [verifiziert] |
| vitalEffekte | senkt Puls um bis zu 35 bpm; Wirkung hält ca. 30 min; Maximum ca. 30 s nach Gabe (doku, [MED]) [verifiziert] | steigert Puls um bis zu 50 bpm innerhalb von ca. 10 s; wirkt ca. 2 min (doku, [MED]) [verifiziert] | Wirkdauer ca. 30 min, Maximum ca. 30 s nach Gabe; Puls-Effekt nicht angegeben (doku, [MED]) [verifiziert] | Lücke |
| einsatz | nur wenn der Patient den Schmerz nicht mehr selbst durchstehen kann, da es Komplikationen bei späteren Verletzungen verursachen kann (doku, [MED]) [verifiziert] | oft als Gegenmittel bei Morphin-Überdosis (doku, [MED]) [verifiziert] | nur wenn der Patient den Schmerz nicht mehr selbst durchstehen kann (doku, [MED]) [verifiziert] | Narkose (doku, [BL]) [verifiziert] |
| dosierung | Lücke | Lücke | Lücke | Lücke (Infusionsmengen sind im Menü wählbar, `availableVolumes`, doku, [AI] [verifiziert]; konkrete Propofol-Werte nicht lesbar) |
| ueberdosis | Doku sagt nur, Epinephrin werde oft gegen Morphin-Überdosen eingesetzt (doku, [MED]) [verifiziert]; Schwelle und Ablauf: Lücke | Lücke | Lücke | Lücke |
| itemName | Lücke | Lücke | Lücke | Lücke |
| anwendung | Lücke (Spritze als Prop belegt, forum, [CFX]); Medic-Menü (forum, [CFX4]) [unverifiziert] | Lücke | Lücke | Infusion (doku, [BL]) [verifiziert] |

Hinweis: Im Release-Thread sind nur Morphin und Epinephrin als Beispiele genannt, Propofol als Narkose-Medikament (forum, [CFX]) [unverifiziert]; Fentanyl steht nur in der Doku (doku, [MED]) [verifiziert], nicht im Thread.

Allgemeines Medikamenten-Modell (Konfiguration, kein Medikament im engen Sinn; die Seite nennt keine Standardmedikamente) (doku, [AM]) [verifiziert]:
- `painReduce`: Schmerzreduktion pro Sekunde mal Wirkungsfaktor (doku, [AM]) [verifiziert].
- `hrIncreaseLow` (Puls unter 55), `hrIncreaseNormal` (55-110), `hrIncreaseHigh` (über 110): Pulsänderung als Bereich min/max, je nach aktuellem Puls (doku, [AM]) [verifiziert].
- `timeInSystem` (Sekunden im Körper), `timeTillMaxEffect` (Sekunden bis voller Wirkung) (doku, [AM]) [verifiziert].
- `maxDose`: Anzahl gleicher Medikamente im Körper, ab der `onOverDose` ausgelöst wird (Beispielwert 5) (doku, [AM]) [verifiziert].
- `viscosityChange`: prozentuale Änderung der Blutviskosität (max 100) (doku, [AM]) [verifiziert].
- Wirkungsfaktor: steigt quadratisch bis 1 bis zum Zeitpunkt des Maximums und fällt dann linear bis zum Ende der Verweildauer (doku, [AM]) [verifiziert].
- Die Beispielwerte stammen aus einer Beispielkonfiguration, nicht aus echten Medikamenten (doku, [AM]) [verifiziert].

## 6. Items

- Die Option `m_itemsNeeded` verlangt für Aktionen Items; sie ist ein Server-Config-Schalter (doku, [SC]) [verifiziert].
- Der Job ambulance ist standardmäßig von der Item-Pflicht ausgenommen (`m_ignoreItemsNeededJobs`) (doku, [SC]) [verifiziert].
- Standardwert `m_itemsNeeded = false`, also standardmäßig keine Items nötig (doku, [SC]) [verifiziert].
- Dass der Thread denselben Standardwert nennt, ist keine unabhängige Bestätigung (forum, [CFX]) [unverifiziert].
- Aktionen werden nur angezeigt, wenn die nötigen Items vorhanden sind (`m_onlyShowActionsIfPlayerHasRequiredItems`, Option in der Client-Config) (doku, [CC]) [verifiziert].
- Standardwert dieser Option: an (forum, [CFX]) [unverifiziert].
- Bei Tod gehen Geld, Items und Waffen verloren (Standard) (forum, [CFX]) [unverifiziert].
- Prop-Objekte (Verbände, Spritzen) können am Boden erscheinen: Lebensdauer 5 Minuten, maximal 50 Objekte (forum, [CFX]) [unverifiziert].
- Konkrete Item-Namen (Verbände, Tourniquet, Spritzen, Kits): **Lücke**.

## 7. Befehle, Tasten, Menüpfade

- Standardtasten (forum, [CFX]) [unverifiziert]: G Notruf, Y Selbst-Menü, H Menü für andere Spieler, X Interaktion abbrechen, K manueller Respawn. Die Tasten sind laut Doku konfigurierbar (doku, [CC]) [verifiziert].
- Befehl `revive`: im Script enthalten, in der Server-Config aktivierbar (`m_reviveCommand`), standardmäßig nur Admin, optionales Argument Spieler-ID (doku, [INST], [SC]) [verifiziert].
- Das Menü lässt sich auf bestimmte Jobs beschränken (`m_limitMenuToJobs`; ob das auch die medizinischen Aktionen betrifft, nennt die Seite nicht) (doku, [SC]) [verifiziert].
- Menüzugriff und medizinische Aktionen können auf den Job ambulance beschränkt werden, beides standardmäßig aus (forum, [CFX]) [unverifiziert].
- Manueller Respawn bei Bewusstlosigkeit ist standardmäßig deaktiviert (doku, [CC]) [verifiziert].
- Das Menü zeigt Spielerübersicht, verfügbare Aktionen und ein Aktionsprotokoll (forum, [CFX]) [unverifiziert].
- Weitere Menüpfade und Aktionen (`actions`-Datei): Lücke.

## 8. Fachbegriffe

Abrasion, Avulsion, Kontusion, Crush, Cut, Laceration, Velocity Wound, Puncture Wound (doku, [WB]) [verifiziert]; Field Dressing, Packing Bandage, Elastic Bandage, QuikClot (doku, [WB]) [verifiziert]; Surgical Kit, Emergency Revive Kit (doku, [SK]) [verifiziert]; Blutverlust-Klassen 1-5, Stabilisierung (doku, [BL]) [verifiziert]; Immediate/Minor/Expectant, Triage, Massenanfall (doku, [MCI]) [verifiziert]; Delayed (doku, [MCI]) [widersprüchlich – nicht verwenden: Definition ist auf der Seite eine Kopie von Immediate]; Herzfrequenz, systolisch/diastolisch, hypertensive Krise (doku, [HR]) [verifiziert]; Infusion, Propofol, Anästhesie (doku, [BL]) [verifiziert]; Tourniquet, CPR (doku, [CPR]) [verifiziert]; Non-Recovery-Modus (doku, [CC]) [verifiziert]; Bleedout/Todeszeit (forum, [CFX]) [unverifiziert].

## Unabhängige Bestätigung

Es wurde keine Quelle gefunden, die nicht vom Hersteller stammt (Spieler-Guide, Server-Wiki, Video). Die Doku-Seiten und der Release-Thread sind alle vom Hersteller. Ein Teil der Release-Thread-Aussagen entspricht der Doku (Morphin und Epinephrin ändern den Puls, Propofol als Narkose, Blut-Infusionen, Bandagen, CPR); das ist keine unabhängige Bestätigung. Fakten mit Quelle `doku` sind inline als [verifiziert] markiert, Fakten nur aus dem Thread (`forum`) als [unverifiziert]; Fakten, bei denen sich die Doku selbst widerspricht, sind als [widersprüchlich – nicht verwenden] markiert und zählen nicht als verifiziert. Beispiele für [unverifiziert]: Tastenbelegung, Standardwerte der Config, Todeszeit 900 s, Notruf.

## Lücken

- Zwei YouTube-Links der fivemx-Listing wurden nicht geprüft (fivemx.com liefert 410) und sind nicht ausgewertet; vermutlich Reseller- oder Hersteller-Promo. Sie sind keine bestätigten unabhängigen Tutorials und ändern die Aussage im letzten Lücken-Punkt nicht, dass keine geprüften YouTube-Tutorials gefunden wurden.
- Aktuelle Script-Version und Changelog: nicht belegbar. Der Store (store.veryinsanee.space) lieferte 403, die Projektseite veryinsanee.space/page/visn-are 404. Versionsangaben von Resellern (z. B. "2025 Newest Version") stammen nur aus Suchsnippets und wurden nicht übernommen.
- Item-Namen aller Medikamente, Verbände und Kits.
- Dosierung und Überdosis-Schwellen für Morphin, Epinephrin, Fentanyl, Propofol; Wirkung von Fentanyl auf den Puls; Vitaleffekte von Propofol.
- Welche Wunde mit welchem Verband behandelt wird; konkrete Wiederöffnungswerte je Verbandsart (nur Standardwerte aus dem Thread, nicht pro Typ); Beispielkonfigurationen auf den Doku-Seiten sind nur Screenshots.
- Verletzungen je Körperteil (Liste der Körperteile, Zuordnung zu Wundarten, Frakturen: laut Doku nicht implementiert).
- Behandlung von Überdosis außer dem Hinweis auf Epinephrin; Bedienung von Surgical Kit und ERK (Ablauf, Zahlen).
- Zahlenkriterien für die Triage; Pulsbereich 1-44 bpm; Einordnung von Blutdruck-Zwischenwerten.
- Die Doku-Triage-Tabelle enthält mutmaßlich Copy-Fehler (Delayed = Immediate); die Seite [BL] definiert 5 Blutverlust-Klassen, die Seite [MCI] nennt 4 Triage-Kategorien und verweist auf Blutverlust-Klassen (Beispiel "Class 5", Zahlen 3 und 5), die sie selbst nicht definiert; die Definition steht nur auf [BL].
- Unabhängige Spieler-Guides, Server-Wikis, YouTube-Tutorials (deutsch/englisch), die geprüft werden konnten: trotz mehrerer Suchläufe (u. a. "visn_are", "ARE Medic Guide", "Advanced Roleplay Environment Anleitung", YouTube) nichts gefunden. Eine Aussage aus einem Reseller-Snippet (Preis, Verkäufer, "633 Server") wurde nicht übernommen.
- Seite 2 des Release-Threads wurde nicht ausgewertet; Seite 1, 3 und 4 ja.
