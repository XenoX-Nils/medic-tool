# Recherche: Sky-Systems Ambulance Job (`sky_ambulancejob`)

Stand der Recherche: 2026-12-31. Alle Texte in eigenen Worten. Quelltyp je Aussage in Klammern.
Abkürzungen der Quellen (alle `doku`, offizielle Sky-Systems-Dokumentation, sofern nicht anders angegeben):

- [CL] https://www.sky-systems.net/docs/jobs/ambulancejob/changelog
- [OV] https://www.sky-systems.net/docs/jobs/ambulancejob/overview
- [VIT] https://www.sky-systems.net/docs/jobs/ambulancejob/features/vitals
- [MED] https://www.sky-systems.net/docs/jobs/ambulancejob/features/custom-medications
- [WEAR] https://www.sky-systems.net/docs/jobs/ambulancejob/features/medical-wearables
- [INV] https://www.sky-systems.net/docs/jobs/ambulancejob/reference/inventories
- [CMD] https://www.sky-systems.net/docs/jobs/ambulancejob/reference/commands
- [FAQ] https://www.sky-systems.net/docs/jobs/ambulancejob/reference/faq
- [PVD] https://www.sky-systems.net/docs/jobs/ambulancejob/api/patient-and-vital-data
- [CFG] https://www.sky-systems.net/docs/jobs/ambulancejob/setup/configuration
- [INS] https://www.sky-systems.net/docs/jobs/ambulancejob/setup/installation
- [SHOP] https://www.sky-systems.net/en/shop/ambulance-system (`doku`, Store-Seite des Herstellers)
- [CFX] https://forum.cfx.re/t/sky-systems-ambulance-job-the-most-advanced-ems-system-for-fivem/5391392 (`forum`, Release-Thread des Herstellers)

Hinweis: docs.sky-systems.net leitet auf www.sky-systems.net um; die Inhalte sind identisch.

## 1. Script-Version

- Aktuell laut Changelog: **2.56.0**, Datum 25.12.2026 (doku, [CL]).
- Der cfx.re-Thread (erneut abgerufen) listet 2.42.0 als neueste Version, ist also veraltet (forum, [CFX]). Maßgeblich ist der Changelog. Dieser nennt für 2.42.0 "24 Sept", 2.40.0 "19 Sept", 2.19.0 "1 Jun" (Jahr nicht ablesbar), jeweils ohne Änderungstexte (doku, [CL]).
- Voraussetzungen: `sky_base` und `sky_jobs_base`; Frameworks ESX Legacy, QBCore, Qbox (doku, [CFX], [INS]).
- Narcan-Überdosis-Behandlung erst ab Ambulance 2.40.0 und Crime System 0.4.0 (doku, [INS]).

## 2. Vitalwerte und Grenzwerte

Vier Vitalwerte werden live simuliert und vom Medic gemessen: Puls, Blutdruck, SpO2, Blutzucker (doku, [SHOP]; ebenso forum, [CFX], beide vom Hersteller, daher keine unabhängige Zweitquelle). Messung per Minigame: doku, [SHOP].

| Wert | Einheit | Zulässiger Wertebereich im System | Anzeige |
|---|---|---|---|
| Puls (`heart_rate`) | bpm | 0 bis 220 | `%.0f bpm` |
| Blutdruck (`blood_pressure`) | mmHg | systolisch 0-260, diastolisch 0-160; entweder 0/0 (Herzstillstand) oder systolisch > diastolisch | `x / y mmHg` |
| Sauerstoffsättigung (`oxygen_level`) | % SpO2 | 0 bis 100 | `x% SpO2` |
| Blutzucker (`blood_sugar`) | mg/dL | 20 bis 600 | `x mg/dL` |

Quelle: doku, [PVD]. Zusätzlich gibt es einen Aktivitätsmodus (`rest`, `walk`, `run`, `sprint`, `swim`, `dive`, `climb`, `combat`) mit einer Last von 0.0-1.0, der die Werte beeinflusst (doku, [PVD]).

Beispiel-Profil Ruhe/Lauf: Basis 78 bpm, 118/76 mmHg, 98 % SpO2, 100 mg/dL; im Lauf z. B. 117 bpm, 135/76 (doku, [PVD]).

Zusammenhänge (doku, [SHOP]): Blutverlust senkt den Blutdruck; Hunger senkt den Blutzucker; unbehandelt kann es zu Pulszusammenbruch und Herzstillstand kommen. Blutdruck kann laut FAQ nur durch Blutverlust fallen (doku, [FAQ]). Herzstillstand setzt Puls und Blutdruck auf 0 (doku, [VIT]).

Kritische Grenzen: Die Doku nennt keine festen numerischen Alarmschwellen (siehe Lücken). Beispiel einer Verletzung "Explosion": SpO2 84, Blutdruck 70/40, Puls 170, Herzstillstand (doku, [VIT]).

Die Bleedout-Zeit für öffentliche Ersthilfe beträgt standardmäßig 5 Minuten verlängert, einmal pro Patient (doku, [SHOP]).

## 3. Verletzungen

Allgemein (doku, [SHOP], [OV]): offene Wunden, Schusswunden, starke Blutung (mehrere Intensitäten, Blutverlust über Zeit, Bewusstlosigkeit), Frakturen (über Röntgen/MRT/CT erkennbar), Schmerz in mehreren Stufen (wirkt auf Bild und Kamera), K.o. durch Faustkämpfe (klingt von selbst ab), Herzstillstand. Blutung, Schmerz, Frakturen, K.o., Todes-Timeout und "bewusster Blutdruck" lassen sich per `/jobconfig` an- und ausschalten (doku, [CFG]).

Pro Körperteil: In der Doku erscheinen nur die Zonen `upper_body` und `lower_body` bei Wunden (Beispiel Explosion: Wunde 60 % Chance oben, 30 % unten) (doku, [VIT]). Frakturen werden an Arm, Bein, Hand und Fuß erwähnt (doku, [WEAR]). Eine vollständige Liste je Körperteil ist nicht dokumentiert (Lücke).

Konfigurationsfelder einer Verletzung: `type`, `chance`, `zones`, `foreignObject`/`requiresExtraction` (Projektilsplitter), `bleeding`, Vitalwerte (doku, [VIT]).

Todesursachen-Gruppen (doku, [VIT]):
- Starke Blutung / kritischer Blutdruckabfall: Explosion, Überfahren/Rammen, Sturz, Tier, Messer, Schuss.
- Kritisch niedriger Sauerstoff: Ertrinken, Gas, Feuer (Rauch), Explosion (Lungenverletzung).
- Kritisch niedriger Blutzucker: Hunger.
- Kritischer Pulsabfall: Durst.

## 4. Behandlungen und Abläufe

Jede Aussage nennt ihre eigene Quelle.
- **Verband anlegen**: stoppt die Blutung je offener Wunde (doku, [VIT]); Bandagieren läuft als Minigame (doku, [SHOP]). Für Wundverbände ist die Minigame-ID nicht belegt; `bandage_wrap` ist nur für Gips, Schiene, Kopf-, Hals- und Torsoverband belegt (doku, [WEAR]).
- **Kugel entfernen**: Minigame zur Projektilentfernung (doku, [SHOP]); Verletzungen können einen Fremdkörper mit nötiger Extraktion haben (doku, [VIT]).
- **Tourniquet** als vorübergehende Lösung sowie Gaze und Quick-Clot-Verbände (doku, [SHOP]); `pressure_bandage` als Druckverband-Item (doku, [INV]).
- **Blutinfusion** (Item `blood_infusion`): stellt den Blutdruck nach Blutverlust wieder her; geht der Patient vorher in Asystolie, danach CPR (doku, [VIT]; Item doku, [INV]).
- **CPR**: nach der Blutinfusion, wenn der Patient vor der Blutdruck-Erholung flatlined (doku, [VIT]); rhythmusbasierte Kompressionen per Leertaste oder Mausklick plus Beatmung, Zyklenzahl konfigurierbar (doku, [SHOP]).
- **Beatmungsbeutel** (`bag_valve_mask`): stellt Beatmung wieder her und hebt Atemwerte nach Sauerstoffmangel (doku, [VIT]); als Minigame für die Sauerstoffmaske (doku, [WEAR]).
- **Glukose** bei kritisch niedrigem Blutzucker (Hunger) (doku, [VIT]).
- **Kochsalzinfusion** (`saline_infusion`) nach Pulsabfall (Durst); nach Stabilisierung Wiederbelebung ohne CPR (doku, [VIT]; Item doku, [INV]).
- **Vitals-Tablet** zur Überwachung (doku, [VIT]).
- **Frakturen**: Erkennung per Röntgen, MRT oder CT (doku, [SHOP]); Behandlung durch Gips (Arm/Bein, links/rechts) oder Schlinge/Schiene (Arm). Mit `autoFromFractures` werden passende Arm-/Bein-/Hand-/Fußfrakturen beim Anlegen als behandelt markiert und Schmerz normal gelindert (doku, [WEAR]).
- **Ablauf Wearables**: Medic diagnostiziert Patient, öffnet Behandlungsmenü, wählt Wearable (bei Gips Dauer), Minigame läuft, Server prüft, ein Item wird verbraucht (doku, [WEAR]).
- **Gips entfernen**: Medic braucht `cast_saw` (nicht verbraucht), Minigame `bullet_extraction` (doku, [WEAR]).
- **Öffentliche Ersthilfe**: verlängert den Bleedout-Timer (Standard 5 Min), einmal pro Patient (doku, [SHOP]); optional Erste-Hilfe-Lizenz-Item erforderlich (doku, [SHOP], Abschnitt "License-Gated Training"; ebenso forum, [CFX]).
- **Patient während der Behandlung einfrieren oder beweglich lassen** (bis die Behandlungsdistanz überschritten wird): im Release-Thread der Version 2.40.0 zugeschrieben (forum, [CFX]). Der Changelog [CL] nennt für 2.40.0 nur Datum 19. Sept, keine Inhalte.
- Krücken/Rollstuhl, vom Medic mit Dauer vergeben (doku, [SHOP]); Trage aus Fahrzeug-Kofferraum oder Inventar-Item (doku, [SHOP], forum, [CFX]); Leichensack und Morgue-Lieferung (doku, [SHOP]); NPC-Arzt im Krankenhaus behandelt oder belebt Spieler, die sich in der Notaufnahme melden, sobald die Zahl aktiver Medics unter einer einstellbaren Schwelle liegt; KI-Sanitäter kann gegen Gebühr vom Deathscreen aus gerufen werden, kommt im Rettungswagen, belebt den Spieler wieder und fährt weg (doku, [SHOP], Abschnitte "Hospital NPC Doctors", "NPC Medic Callouts"); Bildgebung Röntgen/MRT/CT (doku, [SHOP]); Krankenhausbetten und Respawn im Bett (doku, [OV]).
- Gips-Dauern (Minuten): 30, 60, 120, 240, 480, 1440, 4320, 10080, oder bis zur Entfernung (Standard) (doku, [WEAR]). Gips am Bein: Bewegung 0.75, kein Sprinten/Springen; Gips am Arm: keine Waffen/Nahkampf (doku, [WEAR]).

## 5. Medikamente

Die Doku beschreibt für die Standard-Medikamente **keine** Details zu Wirkung, Dosierung oder Überdosis. Vorhanden ist nur die Item-Liste ([INV]) mit kurzer Zweckangabe sowie drei ausführlich dokumentierte Beispiel-Medikamente ([MED]). Felder ohne Beleg sind als **Lücke** markiert.

### Standard-Medikamente (Quelle für alles: doku, [INV], [INS])

| itemName | wirkung (laut Item-Zweck) | vitalEffekte | einsatz | dosierung | ueberdosis | anwendung |
|---|---|---|---|---|---|---|
| `ibuprofen` | Schmerzlinderung, entzündungshemmend | Lücke | leichter Schmerz (Ableitung, nicht belegt) | Lücke | Lücke | Lücke (vermutlich Inventar oder Behandlungsmenü) |
| `oxycodon` | starkes Opioid-Schmerzmittel | Lücke | Lücke | Lücke | Lücke | Lücke |
| `morphine` | sehr starke Schmerzlinderung | Lücke | Lücke | Lücke | Lücke | Lücke |
| `bp_medication` | senkt hohen Blutdruck | Blutdruck sinkt (aus Zweck) | zu hoher Blutdruck | Lücke | Lücke | Lücke |
| `epinephrine` | Notfallmedikament für kritische Patienten | Lücke | kritischer Patient | Lücke | Lücke | Lücke |
| `narcan` | behandelt Überdosen (nur Sky Crimesystem) | Lücke | Drogenüberdosis | ein Item pro erfolgreicher Behandlung | Lücke (Ableitung "Gegenmittel, keine Überdosis" nicht belegt) | On-Duty-Medic über Diagnose-Menü; ab Ambulance 2.40.0 + Crime System 0.4.0 (doku, [INS]; Narcan im Release-Thread bestätigt, forum, [CFX]) |
| `glucose` | schnelle Energie | hebt Blutzucker (aus Behandlung "Glukose bei Unterzuckerung", [VIT]) | kritisch niedriger Blutzucker | Lücke | Lücke | Lücke |

Verwandte Verbrauchsitems (keine Medikamente im engen Sinn, [INV]): `blood_infusion` (Blut auffüllen), `saline_infusion` (Patienten stabilisieren), `gauze`, `pressure_bandage`, `quickclot`, `tourniquet`.
Zusätzlich nennt [INS] Framework-Heilitems `bandage`, `firstaid`, `medkit` (`Config.HealingItems`); Details nicht dokumentiert. Standard-Schmerzmittel gibt es laut Store in verschiedenen Stärken; sie sollen zur Situation passen (doku, [SHOP]).

### Beispiel-Custom-Medikamente (doku, [MED])

1. **`vomex`** (Typ `medication`, Einmalgabe): Schmerz -2, Dauer 2 s, Item wird verbraucht, jeder darf es nutzen (`lockAccess=false`), Anwendung aus dem Inventar an sich selbst. Dosierung/Überdosis nicht dokumentiert. Wirkungsbeschreibung (Übelkeit) nur aus dem Namen abgeleitet: Lücke.
2. **`fentanyl`** (Typ `infusion`): Schmerz -8, Wirkdauer 300 s, Infusion 5 Minuten (Tick 1 s), Volumen 20 (informativ); nur Medics im Dienst (`lockAccess=true`), Anwendung über das Behandlungsmenü am Patienten. Beispiel-Callbacks: Bildschirm blendet über 15 s aus/ein, Patient geht alle 5 s zu Boden; serverseitig +0,1 Blut bei Blutvolumen < 60 und Schmerz sinkt um ein Fünftel pro Tick. Überdosis: nicht dokumentiert.
3. **`defibrillator`** (Typ `custom`): 8 s Anwendung, wiederverwendbar, nur Medics, belebt Ziel nach 6 s wieder. Item wird nicht verbraucht.
4. **`kuehlpack`**: nur als konfiguriertes Kühl-Item in [INV] genannt; Wirkung Lücke.

Hinweis: Diese vier Items gelten nur, solange sie in `config/custom_medications.lua` konfiguriert sind (doku, [INV]).

## 6. Items (Inventar, 28 laut [INV])

Wundversorgung: `gauze`, `pressure_bandage`, `quickclot`, `tourniquet`. Infusionen: `blood_infusion`, `saline_infusion`. Medikamente: `glucose`, `ibuprofen`, `oxycodon`, `morphine`, `bp_medication`, `epinephrine`, `narcan`. Wearables: `cast_bandage` (Gips), `splint` (Schlinge), `head_bandage`, `neck_brace`, `torso_bandage`, `oxygen_mask`, `cast_saw` (Werkzeug). Mobilität/Transport: `crutch`, `wheelchair`, `stretcher`, `rescue_backpack`. Custom: `vomex`, `kuehlpack`, `fentanyl`, `defibrillator`. (doku, [INV])

Alte Namen aus 2.34.x: `gipsverband`->`cast_bandage`, `schiene`->`splint`, `kopfverband`->`head_bandage`, `halskrause`->`neck_brace`, `torsobandage`->`torso_bandage`, `sauerstoffmaske`->`oxygen_mask`, `gipssaege`->`cast_saw` (doku, [WEAR]).
Weitere erwähnte Items: Erste-Hilfe-Lizenz (optional), Mitarbeiterausweis fürs Duty-Terminal, Leichensäcke (doku, [SHOP]).

## 7. Befehle, Tasten, Menüpfade

Befehle (Admin, sofern nicht anders; Berechtigungen in `Config.CommandPermissions`, Standardgruppen god/superadmin/admin) (doku, [CMD]):

Beschreibungen je Befehl, eigene Worte (doku, [CMD], erneut abgerufen 2026-12-31):
- `/jobconfig`: öffnet den gemeinsamen Job-Konfigurator; danach "Ambulance Jobs" wählen (Admin).
- `/jobconfigimport sky_ambulancejob`: übernimmt lokale Jobs, Fahrzeuge, Einstellungen, Features und Interaktionen in die laufende Runtime (Admin).
- `/revive [id]`: belebt den Spieler mit der ID wieder, ohne ID sich selbst (Admin).
- `/stopdeathtimeout [id]`: entfernt den Todes-Timeout eines Spielers (Admin).
- `/removemobilityaid id`: nimmt einem Spieler Krücke oder Rollstuhl ab (Admin).
- `/removemedicalprop id [typ|all]`: entfernt ein medizinisches Wearable oder alle aktiven medizinischen Props eines Spielers (Admin).
- `/kill [id]`: tötet sich selbst oder, mit Berechtigung, einen anderen Spieler (Admin).
- `/stretchereditor [modell]`: öffnet den Tragen-Editor für ein unterstütztes Fahrzeugmodell (Admin).
- `/refunds`: öffnet das Menü zur Verwaltung von Rückerstattungen (Admin).
- `/insurance`: öffnet das Krankenversicherungs-Menü (Spieler).
- `/setboss [job] [grade]`: gibt einem Job-Rang alle Chef-Rechte (Chefmenü, Großhandel, Fahrzeughändler usw.) (Admin).
- Legacy, nur wenn `Config.UseJobConfigurator` deaktiviert ist: `/hospitalcreator` (eigenständiger Editor zum Platzieren von Krankenhäusern), `/hospitalbeds` (Krankenhausbetten im eigenständigen Editor einrichten). Mit aktivem Job-Konfigurator (Standard) läuft das über `/jobconfig`.
- Berechtigungen in `config/config.lua` unter `Config.CommandPermissions`.

Diagnose-Befehl `sky_deathdebug` (Deathscreen-/Charakter-Diagnose), im Release-Thread der Version 2.42.0 zugeschrieben (forum, [CFX]); in Doku-Befehlsliste [CMD] und Shop-Seite nicht enthalten.

Tasten: CPR-Kompression per Leertaste oder Mausklick (doku, [SHOP]). Weitere Tastenbelegungen nicht dokumentiert. Menüpfade: Behandlungsmenü nach Diagnose eines nahen Patienten (doku, [WEAR]); Medikament per Inventar (Selbstnutzung) oder Behandlungsmenü (Patient).

## 8. Fachbegriffe

Puls/Herzfrequenz, Blutdruck (systolisch/diastolisch), SpO2, Blutzucker, Herzstillstand/Asystolie, Infusion, Bleedout/Todes-Timeout, Fraktur, Gips, Schlinge/Schiene, Halskrause, Tourniquet, Druckverband, Quick-Clot, Beatmungsbeutel (Bag Valve Mask), Defibrillator, Narcan (Naloxon), Opioid, MRT/CT/Röntgen. (doku, [VIT], [WEAR], [INV])

## Lücken

- Wirkung, Vitaleffekte, Einsatz, Dosierung, Überdosis und Anwendung der Standard-Medikamente `ibuprofen`, `oxycodon`, `morphine`, `bp_medication`, `epinephrine`, `glucose` sind nirgends offiziell dokumentiert; sie stehen im Spielcode (`Config.Medications`, Escrow-geschützt) und wurden nicht gefunden. Keine Spieler-Guides oder Videos zu Sky gefunden.
- Numerische Schwellen für "kritisch" bei Vitalwerten, Normbereiche für Alarm.
- Verletzungen je Körperteil (nur upper_body/lower_body belegt), Frakturtypen, Schmerz- und Blutungsstufen.
- CPR: konkrete Zyklenzahl und Rhythmus-Tasten außer Leertaste/Klick.
- Weitere Tastenbelegungen im Spiel.
- Changelog-Details: nur 2.56.0 hat Texte, alle anderen Versionen nur Datum. Die Aussage "seit 2.19.0 wirkt Inventar-Nutzung auf den Nutzer, Behandlungsmenü-Nutzung auf den Patienten" stammt nur aus einem Suchsnippet und ist nicht belegt (entfernt). Einzelseite zum Dosis/Überdosis-Verhalten von `narcan` fehlt.
- Die Seiten `features/insurance`, `setup/permissions`, `setup/hospital-setup` und Hooks-API wurden nicht ausgewertet (nicht medizinisch relevant).
- Unabhängige Quellen (Spieler-Guides, Server-Wikis, nicht vom Hersteller stammende Videos) wurden in zwei Suchläufen nicht gefunden. [CFX] und [SHOP] stammen beide vom Hersteller. Gefundene YouTube-Showcases (https://www.youtube.com/@sky-systems/videos, https://www.youtube.com/watch?v=CcEv0hevGRU) sind Hersteller-Videos und wurden nicht inhaltlich ausgewertet. Verifizierung hängt daher an der `doku`-Regel.
