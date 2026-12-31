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

- Das Script heißt "Advanced Roleplay Environment v2"; eine Versionsnummer oder ein Changelog steht im Release-Thread nicht (forum, [CFX]).
- Letzte im Thread genannte Aktualisierung: 25.07.2022, Hinweis "Now standalone" (forum, [CFX]).
- Die Installationsdoku nennt keine Script-Version, nur unterstützte Frameworks: ESX (1.1 oder älter, 1.2, Legacy oder neuer) und qb-ambulancejob 1.0.0 (doku, [INST]).
- Die LDoc-Referenz wurde zuletzt am 2022-10-08 generiert und nennt keine Version (doku, [REF]).
- Keine Abhängigkeiten, läuft standalone, mit eingebauter Integration für ESX und QBCore (doku, [INST]; forum, [CFX]).
- Aktuelle Script-Version: **Lücke** (nicht belegbar, siehe Lücken).
- Seit der Update-Meldung vom 07.08.2021 wurden Obfuskation und IP-Lock laut Hersteller entfernt (forum, [CFX4]).

## 2. Vitalwerte und Grenzwerte

- Das Script simuliert Puls, Blutdruck, Schmerz und Blutvolumen (forum, [CFX]).
- Puls-Kategorien (doku, [HR]): grün 46 bis 119 bpm (normal), gelb ab 120 bpm (hoch), rot 45 bpm (niedrig), schwarz 0 bpm (kein Puls). Für 1 bis 44 bpm ist keine Kategorie definiert (doku, [HR]).
- Blutdruck-Kategorien in mmHg (doku, [HR]): normal systolisch < 120 und diastolisch < 80; erhöht systolisch 120-129 und diastolisch < 80; Hypertonie Stufe 1 systolisch 130-139 oder diastolisch 80-89; Stufe 2 systolisch >= 140 oder diastolisch >= 90; hypertensive Krise systolisch > 180 und/oder diastolisch > 120. Ob und wie Zwischenwerte (z. B. 125/85) einzuordnen sind, steht nicht dabei (doku, [HR]). Die Seite nennt keine Spielwirkungen der Kategorien (doku, [HR]).
- Standardwerte: Herzfrequenz 80, Blutvolumen 6000 ml, peripherer Widerstand 100 (forum, [CFX]).
- Bildschirm-Unschärfe bei hohem Blutverlust, wenn das Blutvolumen auf 4200 ml oder weniger fällt (doku, [CC]).
- Der Puls sinkt im bewusstlosen Zustand pro Sekunde um 0,06 (Standard); im Non-Recovery-Modus (Beta) um 4,54 pro Sekunde (doku, [CC]).
- Non-Recovery-Modus bei Puls 0: Standardwert 60000 x 5 ms (= 5 Minuten); die Beschreibung auf der Seite nennt 3 Minuten, die Seite widerspricht sich selbst (doku, [CC]).
- Standard für Verblutungs-/Todeszeit: 900 Sekunden, durch CPR verlängerbar (forum, [CFX]).
- Blutverlust-Klassen (doku, [BL]):

| Klasse | Beschreibung | Blutvolumen |
|---|---|---|
| 1 | keine Warnung | 6 Liter (Standard) |
| 2 | etwas Blut verloren | 5,1 Liter |
| 3 | viel Blut verloren | 4,2 Liter |
| 4 | sehr viel Blut verloren | 3,6 Liter |
| 5 | tödliche Menge verloren | 3 Liter |

- Stabil ist ein Patient laut Doku, wenn alle vier Bedingungen zutreffen: Blutung langsamer als 1/4 des Herzzeitvolumens (praktisch: alle Wunden verbunden), Puls über 40, Blutdruck über 50/60, Blutverlust Klasse 1 oder 2 (doku, [BL]).
- Klasse 5 soll ein angehender Medic laut Guide nicht behandeln (Stabilisieren bräuchte über 2 Liter Infusion); Klasse 4 nur, wenn die Vorräte es zulassen (doku, [BL]).
- Infusionsrate (Standard): 4,1667 ml/s, also 250 ml in 60 Sekunden (forum, [CFX]).

## 3. Verletzungen pro Körperteil

- Jede Gliedmaße kann verschiedene Verletzungsarten erhalten; jede Art hat eigenen Schmerz, eigene Blutung und eigene empfohlene Behandlung (doku, [WB]). Beispiele: Schuss kann Avulsion verursachen, Fahrzeugaufprall Quetschung, Abrasion oder Kontusion (forum, [CFX]).
- Wundarten (doku, [WB]):
  - Abrasion (Schürfwunde): Reibung an rauer Fläche, typisch bei Fahrzeugunfall und Sturz.
  - Avulsion: gewaltsames Herausreißen einer größeren Struktur, z. B. bei größeren Schusswunden.
  - Kontusion: Prellung, innere Struktur geschädigt ohne Hautverletzung; Fahrzeugunfall oder Sturz.
  - Crush (Quetschung): Haut reißt, darunterliegende Strukturen werden zerrissen oder zertrümmert; Sturz oder Fahrzeugunfall.
  - Cut (Schnitt): glatte Ränder; vor allem durch Splitter und Explosionen.
  - Laceration (Risswunde): unregelmäßige Ränder; meist Fahrzeugunfall oder Sturz.
  - Velocity Wound: kleine Objekte mit hoher Geschwindigkeit, z. B. Kugeln, kleine Splitter.
  - Puncture Wound (Stichwunde): tief und schmal durch spitze Gegenstände wie Messer.
- Konfigurierbare Verletzungsfelder: `causes` (Schadensarten), `bleeding`, `pain` (höher = stärker steigender Puls), `minDamage`, `maxDamage`, `causeLimping` (nur Beine), `causeWeaponAimShake` (nur Arme), `needSewing` (bei Erfüllung der Bedingungen 40 % Chance auf Nähbedarf), `exclusiveBodyParts` (z. B. `{ "head" }`), `timeout` (Sekunden bis Selbstheilung); `causeFracture` ist laut Doku noch nicht implementiert (doku, [AJ]).
- Hinken bei Beinverletzung, optional Ragdoll beim Laufen (25 % Chance, 2000 ms); Zielzittern bei Armverletzung (Beta, standardmäßig aus) (forum, [CFX]).
- Bildschirmeffekte standardmäßig für Blutung und Schmerz (doku, [CC]).
- Vollständige Liste der Körperteile und der Zuordnung Wundart zu Körperteil: **Lücke** (steht nur im Spielcode `injuries.lua`).

## 4. Behandlungen und Abläufe

- Heilen läuft über ein eigenes Medic-Menü; das alte Revive-Menü funktioniert nach der Installation nicht mehr (forum, [CFX4]).
- Ein angeschossener Spieler blutet weiter, bis ein Verband angelegt wird (forum, [CFX4], Aussage des Herstellers).
- Verbandsarten (doku, [WB]):
  - Field Dressing: durchschnittlich, vielseitig, nicht spezialisiert.
  - Packing Bandage: höhere Wiederöffnungschance als Field Dressing, dafür längere Verzögerung bis zur Wiederöffnung.
  - Elastic Bandage: behandelt jede Wunde mit einem einzigen Verband, aber deutlich höhere Wiederöffnungschance und kürzere Verzögerung.
  - QuikClot: unterstützt die natürliche Gerinnung, deutlich weniger wirksam, aber sehr geringe Wiederöffnungschance; Wiederöffnung dauert lange.
- Bandagen-Konfigfelder: `effectiveness` (höherwertige Verletzungen werden zuerst versorgt), `cooldown` (Sekunden der Anwendung, Beispiel 10), `reopeningChance` (0-1, bei Wunden mit Nähbedarf), `reopeningMinDelay`, `reopeningMaxDelay` (doku, [AB]). Standard: 10 % Wiederöffnung, Verzögerung 120-200 s (forum, [CFX]).
- Surgical Kit: gehört zur Spezialausrüstung des Medics und verschließt verbundene Wunden durch Nähen dauerhaft (doku, [SK]). Das Nähsystem ist standardmäßig aktiv (`m_enableSewings`), Blutverlust beim Nähen 0,1 (doku, [CC]).
- Emergency Revive Kit (ERK): setzt den Patientenstatus vollständig auf Standard zurück, egal welche Zustände vorliegen (doku, [SK]).
- Infusionen (doku, [BL]): Blut (überträgt Blut, Menge vorsichtig wählen) und Propofol (Narkose, hält bis die Infusion durchgelaufen ist). Zusätzlich nennt der Thread Blut- und Nährstoffinfusionen mit unterschiedlicher Wirkung (forum, [CFX]).
- Infusions-Konfigfelder: `availableVolumes` (z. B. 100 und 200 ml), `cooldown` (Sekunden der UI-Aktion), `ivChangePerSecond` (ml pro Sekunde), `onTick`, `onFinish`; bei 3 ml/s braucht eine 100-ml-Infusion rund 34 Sekunden (doku, [AI]).
- Herzstillstand (kein Puls), Reihenfolge laut Guide (doku, [CPR]): 1. Tourniquets an verletzten Gliedmaßen, 2. Kopf und Torso verbinden, 3. CPR bis Puls zurückkehrt oder ein Medic übernimmt. Puls nach je 2 CPR-Runden prüfen; nicht während der CPR prüfen, da das ein falsch positives Ergebnis liefert (doku, [CPR]).
- CPR kann die Todeszeit verlängern (forum, [CFX]). Aktionen Puls prüfen, Blutdruck prüfen, CPR sind konfigurierbar (forum, [CFX]).
- Nicht-Medics können Bewusstlose mit bestimmten Behandlungen wiederbeleben; manche Verletzungen brauchen Spezial-Items (forum, [CFX]).
- Massenanfall und Triage (doku, [MCI]): Zuerst sichten, wer welche Versorgung wann braucht. Kategorien: Immediate (rot, sofortige qualifizierte Versorgung), Delayed (gelb; die Seite wiederholt dort die Beschreibung von Immediate, vermutlich Fehler), Minor (grün, kaum Versorgung, kann sich bei Bewusstsein oft selbst helfen), Expectant (schwarz, Behandlung ginge auf Kosten anderer). Medics haben immer Vorrang. Die Seite nennt keine Zahlenkriterien.
- Triage-System serverseitig schaltbar (`m_triageSystem`); 3D-Triage-Marker standardmäßig an, sichtbar bis 7 GTA-Einheiten, Aktualisierung alle 1000 ms (doku, [SC], [CC]).
- Tragen: Bewusstlose können getragen und in Fahrzeuge gesetzt oder herausgeholt werden; Leichensäcke (Bodybags) sind möglich (forum, [CFX]). Nach dem Einpacken beträgt die Bewusstlosigkeitsdauer standardmäßig 300 Sekunden (doku, [CC]).
- Notruf-Funktion: Knopfdruck im toten Zustand, Cooldown 120 s, Empfänger ambulance, Standard-Telefon gcphone (forum, [CFX]).
- Sewing, Spawn-Schutz: Schaden wird nach 7500 ms nach Spawn aktiviert (forum, [CFX]).
- Eine genaue Schritt-für-Schritt-Prozedur für Verbandsauswahl je Wundart und für das Stabilisieren nennt die Doku nicht (doku, [WB], [BL]).

## 5. Medikamente

Die Doku nennt in [MED] drei Medikamente. Item-Namen (`itemName`) sind für keines belegt: **Lücke**. Konkrete Dosierung und Überdosis-Grenzen je Medikament sind ebenfalls nicht dokumentiert. Allgemeine Regel der Doku: Niemand soll sich selbst oder anderen Medikamente geben, ohne vorher einen Medic zu fragen und die Erlaubnis zu haben (doku, [MED]).

| Feld | Morphin | Epinephrin (Adrenalin) | Fentanyl | Propofol (Infusion) |
|---|---|---|---|---|
| wirkung | Schmerzmittel (doku, [MED]) | Adrenalin; erhöht Chance auf spontanes Aufwachen (doku, [MED]) | Schmerzmittel (doku, [MED]) | Narkose bis die Infusion endet (doku, [BL]) |
| vitalEffekte | senkt Puls um bis zu 35 bpm; Wirkung hält ca. 30 min; Maximum ca. 30 s nach Gabe (doku, [MED]) | steigert Puls um bis zu 50 bpm innerhalb von ca. 10 s; wirkt ca. 2 min (doku, [MED]) | Wirkdauer ca. 30 min, Maximum ca. 30 s nach Gabe; Puls-Effekt nicht angegeben (doku, [MED]) | Lücke |
| einsatz | nur wenn der Patient den Schmerz nicht mehr selbst durchstehen kann, da es Komplikationen bei späteren Verletzungen verursachen kann (doku, [MED]) | oft als Gegenmittel bei Morphin-Überdosis (doku, [MED]) | nur wenn der Patient den Schmerz nicht mehr selbst durchstehen kann (doku, [MED]) | Narkose (doku, [BL]) |
| dosierung | Lücke | Lücke | Lücke | Lücke (Mengen per Infusion wählbar, konkrete Werte nicht lesbar) |
| ueberdosis | Überdosis existiert implizit, da Epinephrin dagegen eingesetzt wird (doku, [MED]); Schwelle Lücke | Lücke | Lücke | Lücke |
| itemName | Lücke | Lücke | Lücke | Lücke |
| anwendung | Lücke (Spritze als Prop belegt, forum, [CFX]); Medic-Menü (forum, [CFX4]) | Lücke | Lücke | Infusion (doku, [BL]) |

Hinweis: Im Release-Thread sind nur Morphin und Epinephrin als Beispiele genannt, Propofol als Narkose-Medikament (forum, [CFX]); Fentanyl steht nur in der Doku [MED].

Allgemeines Medikamenten-Modell (Konfiguration, kein Medikament im engen Sinn, doku, [AM]):
- `painReduce`: Schmerzreduktion pro Sekunde mal Wirkungsfaktor.
- `hrIncreaseLow` (Puls unter 55), `hrIncreaseNormal` (55-110), `hrIncreaseHigh` (über 110): Pulsänderung als Bereich min/max, je nach aktuellem Puls.
- `timeInSystem` (Sekunden im Körper), `timeTillMaxEffect` (Sekunden bis voller Wirkung).
- `maxDose`: Anzahl gleicher Medikamente im Körper, ab der `onOverDose` ausgelöst wird (Beispielwert 5).
- `viscosityChange`: prozentuale Änderung der Blutviskosität (max 100).
- Wirkungsfaktor: steigt quadratisch bis 1 bis zum Zeitpunkt des Maximums und fällt dann linear bis zum Ende der Verweildauer (doku, [AM]).
- Die Beispielwerte stammen aus einer Beispielkonfiguration, nicht aus echten Medikamenten.

## 6. Items

- Standardmäßig müssen Spieler für Aktionen keine Items besitzen (`m_itemsNeeded = false`); der Job ambulance ist ausgenommen (doku, [SC]; forum, [CFX]).
- Aktionen werden nur angezeigt, wenn die nötigen Items vorhanden sind (`m_onlyShowActionsIfPlayerHasRequiredItems`, Standard an) (forum, [CFX]; doku, [CC]).
- Bei Tod gehen Geld, Items und Waffen verloren (Standard) (forum, [CFX]).
- Prop-Objekte (Verbände, Spritzen) können am Boden erscheinen: Lebensdauer 5 Minuten, maximal 50 Objekte (forum, [CFX]).
- Konkrete Item-Namen (Verbände, Tourniquet, Spritzen, Kits): **Lücke**.

## 7. Befehle, Tasten, Menüpfade

- Standardtasten (forum, [CFX]): G Notruf, Y Selbst-Menü, H Menü für andere Spieler, X Interaktion abbrechen, K manueller Respawn. Die Tasten sind laut Doku konfigurierbar (doku, [CC]).
- Befehl `revive`: im Script enthalten, in der Server-Config aktivierbar (`m_reviveCommand`), standardmäßig nur Admin, optionales Argument Spieler-ID (doku, [INST], [SC]).
- Menüzugriff und medizinische Aktionen können auf den Job ambulance beschränkt werden, standardmäßig aus (forum, [CFX]; doku, [SC]).
- Manueller Respawn bei Bewusstlosigkeit ist standardmäßig deaktiviert (doku, [CC]).
- Das Menü zeigt Spielerübersicht, verfügbare Aktionen und ein Aktionsprotokoll (forum, [CFX]).
- Weitere Menüpfade und Aktionen (`actions`-Datei): Lücke.

## 8. Fachbegriffe

Abrasion, Avulsion, Kontusion, Crush, Cut, Laceration, Velocity Wound, Puncture Wound (doku, [WB]); Field Dressing, Packing Bandage, Elastic Bandage, QuikClot (doku, [WB]); Surgical Kit, Emergency Revive Kit (doku, [SK]); Blutverlust-Klassen 1-5, Stabilisierung (doku, [BL]); Immediate/Delayed/Minor/Expectant, Triage, Massenanfall (doku, [MCI]); Herzfrequenz, systolisch/diastolisch, hypertensive Krise (doku, [HR]); Infusion, Propofol, Anästhesie (doku, [BL]); Tourniquet, CPR (doku, [CPR]); Non-Recovery-Modus, Bleedout (doku, [CC]; forum, [CFX]).

## Unabhängige Bestätigung

Es wurde keine Quelle gefunden, die nicht vom Hersteller stammt (Spieler-Guide, Server-Wiki, Video). Die Doku-Seiten und der Release-Thread sind alle vom Hersteller. Ein Teil der Release-Thread-Aussagen entspricht der Doku (Morphin und Epinephrin ändern den Puls, Propofol als Narkose, Blut-Infusionen, Bandagen, CPR); das ist keine unabhängige Bestätigung. Alle Fakten mit Quelle `doku` zählen als verifiziert. Fakten, die nur im Thread (`forum`) stehen, gelten als nicht verifiziert (z. B. Tastenbelegung, Standardwerte der Config, Todeszeit 900 s, Notruf).

## Lücken

- Aktuelle Script-Version und Changelog: nicht belegbar. Der Store (store.veryinsanee.space) lieferte 403, die Projektseite veryinsanee.space/page/visn-are 404. Versionsangaben von Resellern (z. B. "2025 Newest Version") stammen nur aus Suchsnippets und wurden nicht übernommen.
- Item-Namen aller Medikamente, Verbände und Kits.
- Dosierung und Überdosis-Schwellen für Morphin, Epinephrin, Fentanyl, Propofol; Wirkung von Fentanyl auf den Puls; Vitaleffekte von Propofol.
- Welche Wunde mit welchem Verband behandelt wird; konkrete Wiederöffnungswerte je Verbandsart (nur Standardwerte aus dem Thread, nicht pro Typ); Beispielkonfigurationen auf den Doku-Seiten sind nur Screenshots.
- Verletzungen je Körperteil (Liste der Körperteile, Zuordnung zu Wundarten, Frakturen: laut Doku nicht implementiert).
- Behandlung von Überdosis außer dem Hinweis auf Epinephrin; Bedienung von Surgical Kit und ERK (Ablauf, Zahlen).
- Zahlenkriterien für die Triage; Pulsbereich 1-44 bpm; Einordnung von Blutdruck-Zwischenwerten.
- Die Doku-Triage-Tabelle enthält mutmaßlich Copy-Fehler (Delayed = Immediate); die Seite [BL] nennt 5 Klassen, [MCI] verweist auf Klassen, die dort nicht definiert sind.
- Unabhängige Spieler-Guides, Server-Wikis, YouTube-Tutorials (deutsch/englisch): trotz mehrerer Suchläufe (u. a. "visn_are", "ARE Medic Guide", "Advanced Roleplay Environment Anleitung", YouTube) nichts gefunden. Eine Aussage aus einem Reseller-Snippet (Preis, Verkäufer, "633 Server") wurde nicht übernommen.
- Seite 2 des Release-Threads wurde nicht ausgewertet; Seite 1, 3 und 4 ja.
