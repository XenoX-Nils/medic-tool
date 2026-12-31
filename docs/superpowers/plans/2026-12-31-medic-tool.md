# Medic Tool – Umsetzungsplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Eine Windows-EXE, mit der FiveM-Spieler die Medic-Scripts ARE und Sky über Fallkarten-Training, Nachschlagewerk (inkl. Medikamente und Glossar) und Tests lernen.

**Architecture:** Tauri 2 (Rust-Hülle) mit React-Oberfläche. Alle Inhalte liegen als JSON unter `content/<script>/`, werden mit Zod-Schemas geprüft und von reinen TypeScript-Engines (Quiz, Szenario, Suche, Glossar, Fortschritt) verarbeitet; die UI ist dünn über diesen Engines. Lokale Speicherung über `tauri-plugin-store`, hinter einem Interface, damit die Logik ohne Tauri testbar ist.

**Tech Stack:** Tauri 2, React 19, TypeScript, Vite, Vitest + @testing-library/react + jsdom, Zod, Fuse.js, React Router, Tauri-Plugins: global-shortcut, store, updater, process. Vorhanden auf dem Rechner: Node 26, npm 11, Rust 1.100, VS Build Tools 2022, WebView2, git, gh.

**Spec:** `docs/superpowers/specs/2026-12-31-medic-tool-design.md`

## Global Constraints

- Oberfläche komplett **Deutsch**; nur **Windows**.
- **Kein** Zugriff auf FiveM-Prozess, keine Injection, kein Overlay, keine Netzwerkverbindung außer Update-Prüfung.
- Kein Login, keine Cloud; Daten nur lokal (AppData).
- Aktives Script (`are` | `sky`) wird in den Einstellungen gewählt (beim ersten Start abgefragt); die App zeigt **nur** Inhalte des aktiven Scripts; **keine** Ansicht mischt oder vergleicht beide. Fortschritt pro Script getrennt.
- Jeder Inhalt hat ≥ 1 Quelle (`url`, `typ`: `doku` | `forum` | `shop` | `video` | `guide`) und einen Status `verifiziert` | `nicht-verifiziert`. **Verifiziert** = mindestens eine `doku`-Quelle **oder** ≥ 2 Quellen.
- Tests und Szenarien referenzieren **nur verifizierte** Einträge.
- Inhalte in **eigenen Worten** + Link; keine kopierten Texte, Icons oder Grafiken aus den Scripts. Jeder Eintrag hat `scriptVersion`.
- Hinweis „Kann auf deinem Server abweichen“ an jedem Nachschlage-Eintrag und in jeder Fallkarte.
- Test bestanden ab **80 %**; pro Durchlauf **10–20** zufällige Fragen (Standard 15), Antworten gemischt.
- Szenarien: **4–8 Schritte**; falsche Wahl beendet das Szenario nicht.
- Umfang v1 pro Script: **≥ 5 Szenarien, vollständige Medikamentenliste, ≥ 40 Testfragen**.
- Lücken nach Recherche werden in `content/<script>/gaps.json` geführt und in der App als „noch nicht abgedeckt“ angezeigt.
- Globaler Hotkey Standard **Strg+Umschalt+M** (Tauri-Notation `CommandOrControl+Shift+M`), änderbar; Hinweis auf Fenster-/randlosen Modus.
- Installer (NSIS) + Auto-Update über GitHub Releases eines **öffentlichen** Repos. Keine Code-Signierung.
- UI setzt die in Claude Design **freigegebenen** Artboards um.

## Review Focus

1. **Script-Wechsel während eines laufenden Tests/Szenarios:** Der Lauf wird verworfen, die App springt zur Startseite des neuen Scripts; kein Inhalt des alten Scripts bleibt sichtbar, kein Fortschritt landet beim falschen Script. → Test in Task 8.
2. **Beschädigte oder fehlende Fortschrittsdatei:** App startet mit leerem Fortschritt und fragt die Script-Wahl erneut ab, statt abzustürzen. → Test in Task 8.
3. **Hotkey von anderem Programm belegt / ungültige Kombination:** Registrierung schlägt still fehl, Einstellungen zeigen „Tastenkombination nicht verfügbar“, alte Kombination bleibt aktiv. → Test in Task 13.
4. **Suche mit Schreibvarianten:** „spo2“ findet „SpO₂“, „tourniquet“/„Tourniquet“, Umlaute vs. „ae/oe/ue“, Glossar-Aliase. → Test in Task 9.
5. **Weniger Fragen im Pool als angefordert / offline beim Start:** Quiz nutzt alle vorhandenen Fragen ohne Duplikate; fehlgeschlagene Update-Prüfung blockiert nichts und zeigt keinen Fehlerdialog. → Tests in Task 10 und Task 14.

---

## Dateistruktur

```
content/
  are/  entries.json  glossary.json  questions.json  scenarios.json  sources.json  gaps.json
  sky/  (gleich)
  common/glossary.json            # allgemeine medizinische Begriffe
docs/research/are.md, sky.md      # Recherche-Notizen mit Quellen
src/
  content/schema.ts               # Zod-Schemas + Typen
  content/validate.ts             # Querschnittsregeln (Refs, verifiziert, Umfang)
  content/load.ts                 # lädt Inhalte eines Scripts
  engine/quiz.ts  scenario.ts  search.ts  glossary.ts  progress.ts  storage.ts
  app/App.tsx  routes.tsx  settings.tsx (Context)  
  features/home/  reference/  training/  quiz/  settings/  compact/  first-run/
  components/BodySchema.tsx  VitalsMonitor.tsx  GlossaryText.tsx  ScriptTag.tsx  SourceList.tsx  ServerHint.tsx
  desktop/shortcut.ts  window.ts  updater.ts
src-tauri/ (Tauri-Hülle, capabilities, tauri.conf.json)
scripts/check-content.ts          # CLI: npm run check:content [-- --release]
tests/  (spiegelt src/)
.github/workflows/release.yml
```

---

### Task 1: Repository + Grundgerüst

**Files:**
- Create: Projekt via `npm create tauri-app@latest` (React, TypeScript, npm) im Projektordner, `.gitignore` (+ `.superpowers/`, `node_modules/`, `src-tauri/target/`), `vitest.config.ts`, `tests/smoke.test.tsx`
- Modify: `package.json` (Scripts `test`, `check:content`), `src-tauri/tauri.conf.json` (productName „Medic Tool“, identifier `de.medictool.app`, Fenster 1200×800, min 900×600)

**Interfaces:**
- Produces: `npm test` (Vitest, jsdom), `npm run tauri dev`, `npm run tauri build`

- [ ] **Step 1:** `git init`, Gerüst erzeugen, Vitest + Testing Library + jsdom installieren.
- [ ] **Step 2: Smoke-Test schreiben** – `tests/smoke.test.tsx`: rendert `<App/>`, erwartet `screen.getByText(/Medic Tool/)`.
- [ ] **Step 3:** `npm test` → PASS (App zeigt Titel „Medic Tool“).
- [ ] **Step 4:** `npm run tauri dev` startet ein Fenster mit „Medic Tool“ (manuell prüfen, schließen).
- [ ] **Step 5: Commit** inkl. Spec und Plan: `git add -A && git commit -m "chore: Tauri+React Grundgerüst, Spec und Plan"`

---

### Task 2: Inhaltsschema + Validierung

**Files:**
- Create: `src/content/schema.ts`, `src/content/validate.ts`, `src/content/load.ts`, `scripts/check-content.ts`
- Test: `tests/content/validate.test.ts`

**Interfaces:**
- Produces (Typen aus `schema.ts`, jeweils Zod-Schema `XSchema` + `type X = z.infer<…>`):
  - `ScriptId = 'are' | 'sky'`
  - `BodyPart = 'kopf' | 'torso' | 'arm-links' | 'arm-rechts' | 'bein-links' | 'bein-rechts'`
  - `Source { id; typ: 'doku'|'forum'|'shop'|'video'|'guide'; titel; url }`
  - `Status = 'verifiziert' | 'nicht-verifiziert'`
  - `Category = 'verletzung'|'behandlung'|'medikament'|'item'|'vitalwert'|'befehl'`
  - `Entry { id; script; category; titel; kurz; text; bodyParts?: BodyPart[]; medikament?: { wirkung; vitalEffekte; einsatz; dosierung; ueberdosis; itemName; anwendung }; sources: string[]; status; scriptVersion }`
  - `GlossaryTerm { id; begriff; aliase: string[]; script: ScriptId | 'allgemein'; erklaerung; sources; status }`
  - `Question { id; script; thema: Category; frage; optionen: {id; text}[]; richtig: string[]; erklaerung; entryRefs: string[] }`
  - `Vitals { puls: number; sys: number; dia: number; spo2: number; bewusstsein: 'wach'|'ansprechbar'|'schmerz'|'bewusstlos' }` (nach Recherche um script-spezifische Werte erweiterbar)
  - `VitalDelta = Partial<Omit<Vitals,'bewusstsein'>> & { bewusstsein?: Vitals['bewusstsein'] }`
  - `Step` = `{ kind:'decision'; frage; optionen: {id; text; richtig: boolean; kritisch?: boolean; feedback; soImScript?: string; delta?: VitalDelta}[] }` | `{ kind:'examine'; frage; befunde: {part: BodyPart; entryRef}[] }` | `{ kind:'treat'; frage; part: BodyPart; optionen: {id; entryRef; richtig: boolean; kritisch?: boolean; feedback; soImScript: string; delta?: VitalDelta}[] }`
  - `Scenario { id; script; titel; lage; startVitals: Vitals; schritte: Step[]; entryRefs: string[] }`
  - `Gap { thema; grund }`
  - `ContentBundle { script; entries; glossary; questions; scenarios; sources; gaps }`
  - `validateBundle(b: ContentBundle, opts?: { release?: boolean }): string[]` – Liste deutscher Fehlermeldungen, leer = ok
  - `loadBundle(script: ScriptId): ContentBundle` – via `import.meta.glob` aus `content/<script>/*.json` + `content/common/glossary.json`
  - CLI `npm run check:content [-- --release]` → Exit 1 bei Fehlern

- [ ] **Step 1: Failing Tests** – `tests/content/validate.test.ts` mit Mini-Fixture-Bundle (`makeBundle()` Helper):
```ts
it('ok für gültiges Bundle', () => expect(validateBundle(makeBundle())).toEqual([]))
it('Eintrag ohne Quelle', () => expect(validateBundle(makeBundle({ entry: { sources: [] } }))).toContainEqual(expect.stringMatching(/keine Quelle/)))
it('verifiziert mit nur einer forum-Quelle ist Fehler', () => …toContainEqual(expect.stringMatching(/nicht als verifiziert belegbar/)))
it('verifiziert mit einer doku-Quelle ist ok', …)
it('verifiziert mit zwei forum-Quellen ist ok', …)
it('Frage referenziert nicht-verifizierten Eintrag', () => …stringMatching(/nicht verifiziert/))
it('Frage ohne richtige Antwort / richtig-ID nicht in optionen', …)
it('unbekannte Quellen- oder Eintrags-Referenz', …)
it('doppelte IDs', …)
it('Szenario mit 3 oder 9 Schritten', () => …stringMatching(/4–8 Schritte/))
it('Inhalt eines anderen Scripts im Bundle', () => …stringMatching(/falsches Script/))
it('release: < 5 Szenarien oder < 40 Fragen ist Fehler, ohne release nicht', …)
```
- [ ] **Step 2:** `npx vitest run tests/content` → FAIL (Module fehlen).
- [ ] **Step 3:** Schemas, `validateBundle`, `loadBundle`, CLI implementieren (CLI via `tsx`).
- [ ] **Step 4:** `npx vitest run tests/content` → PASS.
- [ ] **Step 5: Commit** `feat: Inhaltsschema und Validierung`

---

### Task 3: Recherche Sky

Kein Code. Deliverable: `docs/research/sky.md`.

- [ ] **Step 1:** Offizielle Doku (docs.sky-systems.net, Ambulance Job inkl. Changelog), cfx.re-Thread, Spieler-Guides/Videos/Server-Wikis durchsuchen (WebSearch/web-fetch).
- [ ] **Step 2:** Notizen in eigenen Worten, gegliedert nach: Vitalwerte + Grenzwerte, Verletzungen pro Körperteil, Behandlungen/Abläufe (inkl. CPR, Frakturen), **alle Medikamente** (Felder wie `Entry.medikament`), Items, Befehle/Tasten/Menüpfade, Fachbegriffe, aktuelle Script-Version. Jede Aussage mit Quell-URL + Quelltyp.
- [ ] **Step 3:** Abschnitt „Lücken“ mit allem, was nicht belegbar war.
- [ ] **Step 4: Commit** `docs: Recherche Sky`

### Task 4: Recherche ARE

Wie Task 3, Deliverable `docs/research/are.md`. Quellen: docs.veryinsanee.space, veryinsanee.space, cfx.re-Thread (ARE v2), gezielt **Spieler-Anleitungen**: Server-Wikis/Medic-Guides von RP-Servern („ARE Medic Guide“, „Advanced Roleplay Environment Anleitung“, deutsch + englisch), YouTube-Tutorials. Achtung: mehrere Fremd-Scripts tragen den Namen ARE – nur Inhalte zum veryinsanee-ARE übernehmen. Commit `docs: Recherche ARE`.

---

### Task 5: Inhalte Sky (JSON)

**Files:** Create `content/sky/*.json`, `content/common/glossary.json`

**Interfaces:** Consumes Schemas aus Task 2, Recherche aus Task 3.

- [ ] **Step 1:** `sources.json`, `entries.json` (alle Kategorien, vollständige Medikamente), `glossary.json` (Sky-Begriffe) + `common/glossary.json` (allgemein: SpO₂, Tourniquet, CPR, Schock, Bewusstseinsstufen …), `gaps.json`.
- [ ] **Step 2:** `questions.json` ≥ 40 Fragen über alle Themen, nur auf verifizierte Einträge.
- [ ] **Step 3:** `scenarios.json` ≥ 5 Szenarien, je 4–8 Schritte, jedes mit mindestens einem `examine`- und einem `treat`-Schritt.
- [ ] **Step 4:** `npm run check:content -- --release` → Exit 0. (Release-Grenzen sind pro Script; bis ARE fertig ist, nur `sky` prüfen: CLI nimmt optional `--script sky`.)
- [ ] **Step 5: Commit** `content: Sky v1`

### Task 6: Inhalte ARE (JSON)

Wie Task 5 für `content/are/`. Was die Recherche nicht trägt, geht nach `gaps.json`; Release-Grenzen (≥ 5 Szenarien, ≥ 40 Fragen) bleiben verbindlich – reichen verifizierte Einträge dafür nicht, **anhalten und den Nutzer fragen** (Spec erlaubt reduzierte Inhalte, die Zahlen-Untergrenze ist Spec-Wert). `npm run check:content -- --release` → Exit 0. Commit `content: ARE v1`.

---

### Task 7: UI-Design in Claude Design (Freigabe-Gate)

Kein Code. Deliverable: freigegebenes Design-Artifact auf claude.ai, Link in `docs/design.md`.

- [ ] **Step 1:** `Artifact` quickstart `intent: "design"`, Design-Typ anlegen (Titel „Medic Tool UI“), Typ-Anweisungen folgen.
- [ ] **Step 2:** Artboards (1200×800, Kompakt 420×640) mit **echten Inhalten** aus Task 5/6: Startseite (Fortschritt), Script-Wahl beim ersten Start, Fallkarte (Entscheidung / Untersuchen mit Körperschema / Behandeln / Feedback mit „So geht's im Script“ / Abschluss), Nachschlagewerk (Liste+Suche, Eintrag, Medikament, Körperschema-Einstieg, Glossar-Tooltip, „noch nicht abgedeckt“), Test (Frage, Auswertung), Einstellungen (Script, Hotkey inkl. Fehlerzustand, Fenster-Optionen, Zurücksetzen), Kompaktmodus. Stil: dunkel, Rettungswagen-Monitor, Monospace-Vitalwerte, Rot/Gelb/Grün, Akzent Cyan, ARE/SKY-Tag.
- [ ] **Step 3:** Link an den Nutzer, Feedback einarbeiten, **explizite Freigabe abwarten**.
- [ ] **Step 4:** Design-Tokens (Farben, Schriften, Abstände) nach `src/styles/tokens.css` übertragen, `docs/design.md` mit Link. Commit `design: freigegebenes UI-Design`.

---

### Task 8: Einstellungen, Speicherung, App-Rahmen

**Files:**
- Create: `src/engine/storage.ts`, `src/engine/progress.ts`, `src/app/settings.tsx`, `src/app/routes.tsx`, `src/features/first-run/FirstRun.tsx`, `src/features/settings/SettingsPage.tsx`, `src/features/home/HomePage.tsx`, `src/components/ScriptTag.tsx`
- Test: `tests/engine/progress.test.ts`, `tests/app/settings.test.tsx`

**Interfaces:**
- Produces:
  - `interface KeyValueStore { get<T>(key: string): Promise<T | undefined>; set(key: string, v: unknown): Promise<void> }`; `memoryStore(): KeyValueStore`; `tauriStore(file = 'medictool.json'): KeyValueStore` (tauri-plugin-store)
  - `Settings { script: ScriptId | null; hotkey: string; alwaysOnTop: boolean }`, Default `{ script: null, hotkey: 'CommandOrControl+Shift+M', alwaysOnTop: false }`
  - `ScriptProgress { szenarien: Record<id, { abgeschlossen: true; besteFehler: number }>; tests: { datum: string; thema: Category | null; prozent: number; bestanden: boolean }[] }`
  - `loadSettings(s: KeyValueStore): Promise<Settings>`, `saveSettings(s, v)`, `loadProgress(s, script): Promise<ScriptProgress>`, `recordScenario(s, script, id, fehler)`, `recordTest(s, script, result)`, `resetProgress(s, script?)`
  - React: `<SettingsProvider store>` + `useSettings(): { settings; setScript(id); update(partial) }`, `useContent(): ContentBundle` (aktives Script)

- [ ] **Step 1: Failing Tests**
```ts
// progress.test.ts
it('Fortschritt ist pro Script getrennt', async () => { await recordScenario(st,'sky','s1',0); expect((await loadProgress(st,'are')).szenarien).toEqual({}) })
it('besteFehler behält das Minimum', …)
it('beschädigte Daten → leerer Fortschritt / Default-Settings, kein Throw', async () => { await st.set('settings', 'kaputt'); expect(await loadSettings(st)).toEqual(DEFAULT_SETTINGS) })
// settings.test.tsx
it('ohne gewähltes Script erscheint die Script-Wahl', …)
it('nach Wahl „Sky“ zeigt der Kopf den Tag SKY und nur Sky-Inhalte', …)
it('Script-Wechsel in den Einstellungen während eines Tests verwirft den Lauf und navigiert zur Startseite', …)  // Review Focus 1
```
- [ ] **Step 2:** `npx vitest run tests/engine/progress.test.ts tests/app` → FAIL.
- [ ] **Step 3:** Implementieren; Laden validiert mit Zod, bei Fehler Default. Layout und Styles nach den freigegebenen Artboards.
- [ ] **Step 4:** Tests → PASS.
- [ ] **Step 5: Commit** `feat: Einstellungen, Script-Wahl, Fortschritt`

---

### Task 9: Glossar + Nachschlagewerk

**Files:**
- Create: `src/engine/search.ts`, `src/engine/glossary.ts`, `src/components/GlossaryText.tsx`, `src/components/BodySchema.tsx` (SVG, eigene Grafik), `src/components/SourceList.tsx`, `src/components/ServerHint.tsx`, `src/features/reference/*`
- Test: `tests/engine/search.test.ts`, `tests/engine/glossary.test.ts`, `tests/features/reference.test.tsx`

**Interfaces:**
- Produces:
  - `normalize(s: string): string` – Kleinschreibung, ₂→2, ä→ae/ö→oe/ü→ue/ß→ss, Diakritika weg
  - `searchEntries(entries: Entry[], terms: GlossaryTerm[], query: string, category?: Category): Entry[]` (Fuse.js über normalisierte Titel/kurz/text + Glossar-Aliase)
  - `segmentGlossary(text: string, terms: GlossaryTerm[]): ({ text: string } | { text: string; term: GlossaryTerm })[]` – längster Treffer zuerst, ganze Wörter, case-insensitive
  - `<GlossaryText text>` – markiert Begriffe, Tooltip bei Hover/Klick
  - `<BodySchema highlighted?: BodyPart[]; onSelect?(p: BodyPart)>`
  - Routen `/nachschlagen`, `/nachschlagen/:id`, `/medikamente`, `/glossar`
- [ ] **Step 1: Failing Tests**
```ts
it('„spo2“ findet Eintrag „SpO₂“', …)                       // Review Focus 4
it('„Schmerzmittel“ findet Medikament über Glossar-Alias', …)
it('„Uebelkeit“ findet „Übelkeit“', …)
it('Kategorie-Filter medikament liefert nur Medikamente', …)
it('segmentGlossary markiert „Tourniquet“ in „Lege ein tourniquet an“', …)
it('segmentGlossary markiert keine Teilwörter (CPR in „CPRX“ nicht)', …)
it('Eintragsseite zeigt Quellen-Links und „Kann auf deinem Server abweichen“', …)
it('Klick auf Körperteil bein-rechts listet nur Einträge mit bodyParts bein-rechts', …)
it('Medikamentenseite zeigt alle Felder von entry.medikament', …)
it('gaps werden als „noch nicht abgedeckt“ gelistet', …)
it('nicht-verifizierte Einträge tragen sichtbar „nicht verifiziert“', …)
```
- [ ] **Step 2:** Tests → FAIL.
- [ ] **Step 3:** Implementieren.
- [ ] **Step 4:** Tests → PASS.
- [ ] **Step 5: Commit** `feat: Nachschlagewerk, Medikamente, Glossar`

---

### Task 10: Tests (Quiz)

**Files:** Create `src/engine/quiz.ts`, `src/features/quiz/*`; Test `tests/engine/quiz.test.ts`, `tests/features/quiz.test.tsx`

**Interfaces:**
- Consumes: `Question`, `recordTest` (Task 8), `<GlossaryText>` für Fragen/Antworten/Erklärungen (Task 9)
- Produces:
  - `PASS_THRESHOLD = 0.8`, `DEFAULT_COUNT = 15`
  - `drawQuiz(pool: Question[], opts: { thema?: Category; count?: number; rng?: () => number }): Question[]` – zieht ohne Duplikate, mischt Optionen; `count` auf [10, 20] begrenzt, bei kleinerem Pool alle
  - `gradeQuiz(quiz: Question[], answers: Record<string, string[]>): { richtig: number; gesamt: number; prozent: number; bestanden: boolean; falsch: { frage: Question; gegeben: string[] }[] }` – Frage zählt nur bei exakt gleicher Antwortmenge
- [ ] **Step 1: Failing Tests**
```ts
it('Pool von 7 Fragen, count 15 → 7 Fragen, keine doppelt', …)   // Review Focus 5
it('count 30 wird auf 20 begrenzt, count 3 auf 10', …)
it('gleicher rng-Seed → gleiche Reihenfolge', …)
it('12 von 15 richtig = 80 % → bestanden; 11 von 15 → nicht', …)
it('Mehrfachauswahl: nur exakt richtige Menge zählt', …)
it('Auswertung listet falsche Antworten mit Erklärung und Link zum Eintrag', …)  // UI
it('Ergebnis landet im Verlauf des aktiven Scripts', …)                          // UI
```
- [ ] **Step 2–4:** FAIL → implementieren → PASS.
- [ ] **Step 5: Commit** `feat: Wissenstests`

---

### Task 11: Szenario-Engine

**Files:** Create `src/engine/scenario.ts`; Test `tests/engine/scenario.test.ts`

**Interfaces:**
- Consumes: `Scenario`, `Step`, `Vitals`, `VitalDelta`
- Produces:
  - `ScenarioState { scenario; schritt: number; vitals: Vitals; fehler: number; kritischeFehler: number; geloest: Set<string> /* gefundene Befunde (examine) */; letztesFeedback?: Feedback; fertig: boolean }`
  - `Feedback { richtig: boolean; text: string; soImScript?: string }`
  - `start(s: Scenario): ScenarioState`
  - `choose(st: ScenarioState, optionId: string): ScenarioState` (decision/treat) – richtig → nächster Schritt; falsch → `fehler+1` (und `kritischeFehler+1` wenn `kritisch`), `delta` anwenden, **gleicher Schritt bleibt aktiv**
  - `examine(st: ScenarioState, part: BodyPart): ScenarioState` – Treffer fügt Befund hinzu; Schritt fertig, wenn alle Befunde gefunden; Fehlklick zählt nicht als Fehler
  - `clampVitals(v: Vitals): Vitals` – puls 0–250, sys 0–260, dia 0–200, spo2 0–100
- [ ] **Step 1: Failing Tests**
```ts
it('richtige Wahl geht zum nächsten Schritt', …)
it('falsche Wahl: fehler+1, delta angewendet, Schritt bleibt', …)
it('kritische falsche Wahl zählt kritischeFehler', …)
it('Vitalwerte werden begrenzt (spo2 nie < 0 oder > 100)', …)
it('examine: Schritt erst fertig, wenn alle Befunde gefunden', …)
it('letzter Schritt richtig → fertig: true', …)
it('choose auf fertigem Szenario ändert nichts', …)
```
- [ ] **Step 2–4:** FAIL → implementieren (reine Funktionen, unveränderliche Zustände) → PASS.
- [ ] **Step 5: Commit** `feat: Szenario-Engine`

### Task 12: Training-UI (Fallkarten)

**Files:** Create `src/components/VitalsMonitor.tsx`, `src/features/training/*` (Liste, `ScenarioPlayer`, `DecisionStep`, `ExamineStep`, `TreatStep`, `FeedbackPanel`, `ScenarioResult`); Test `tests/features/training.test.tsx`

**Interfaces:** Consumes Engine aus Task 11, `BodySchema`/`GlossaryText`/`ServerHint` (Task 9), `recordScenario` (Task 8). Routen `/training`, `/training/:id`.

- [ ] **Step 1: Failing Tests** (mit Fixture-Szenario)
```ts
it('zeigt Lage, Vitalwerte und Schrittanzeige „Schritt 1/4“', …)
it('falsche Wahl zeigt Feedback, Vitalwert sinkt sichtbar, Antwort erneut möglich', …)
it('richtige Wahl zeigt Begründung und „So geht's im Script“', …)
it('Untersuchen: Klick auf verletztes Körperteil markiert Befund', …)
it('Behandeln: erst Körperteil, dann Item wählen', …)
it('Abschluss zeigt Fehler/kritische Fehler und speichert Fortschritt', …)
it('Liste markiert abgeschlossene Szenarien mit bester Bewertung', …)
```
- [ ] **Step 2–4:** FAIL → implementieren nach Artboards → PASS.
- [ ] **Step 5: Commit** `feat: Training mit Fallkarten und Körperschema`

---

### Task 13: Desktop-Funktionen (Hotkey, Vordergrund, Kompaktmodus)

**Files:** Create `src/desktop/shortcut.ts`, `src/desktop/window.ts`, `src/features/compact/CompactView.tsx`; Modify `src-tauri/Cargo.toml`, `src-tauri/src/lib.rs`, `src-tauri/capabilities/default.json`, `src/features/settings/SettingsPage.tsx`; Test `tests/desktop/shortcut.test.ts`

**Interfaces:**
- Produces:
  - `interface ShortcutApi { register(accel: string, cb: () => void): Promise<void>; unregister(accel: string): Promise<void> }` + Tauri-Impl (plugin-global-shortcut)
  - `changeHotkey(api: ShortcutApi, alt: string, neu: string, cb): Promise<{ ok: true } | { ok: false; grund: 'belegt' | 'ungueltig' }>` – bei Fehler alte Kombination wieder registrieren
  - `toggleWindow()` (sichtbar+fokussiert ↔ verstecken), `setAlwaysOnTop(b)`, `setCompact(b)` (420×640 ↔ 1200×800, Route `/kompakt`)
- [ ] **Step 1: Failing Tests**
```ts
it('neue Kombination wird registriert, alte abgemeldet', …)
it('register wirft → { ok:false, grund:"belegt" }, alte bleibt registriert', …)   // Review Focus 3
it('leere/ungültige Kombination → grund "ungueltig", nichts geändert', …)
```
- [ ] **Step 2–4:** FAIL → implementieren → PASS. Einstellungen zeigen bei Fehler „Tastenkombination nicht verfügbar“ und den Hinweis zum Fenster-/randlosen Modus.
- [ ] **Step 5:** Manuell: `npm run tauri dev`, Strg+Umschalt+M blendet aus/ein, „Immer im Vordergrund“ wirkt, Kompaktmodus zeigt Suche + Nachschlagewerk.
- [ ] **Step 6: Commit** `feat: Hotkey, Immer im Vordergrund, Kompaktmodus`

---

### Task 14: Installer, Auto-Update, Release

**Files:** Modify `src-tauri/tauri.conf.json` (bundle `nsis`, Icons, `plugins.updater` mit pubkey + endpoint `https://github.com/<owner>/medic-tool/releases/latest/download/latest.json`); Create `src/desktop/updater.ts`, `.github/workflows/release.yml` (tauri-action, Windows), `README.md`; Test `tests/desktop/updater.test.ts`

**Interfaces:**
- Produces: `checkForUpdate(api: UpdaterApi): Promise<'aktuell' | 'update-installiert' | 'fehler'>` – wirft nie
- [ ] **Step 1: Failing Tests**
```ts
it('Netzwerkfehler → "fehler", kein Throw, kein Dialog', …)   // Review Focus 5
it('Update vorhanden → herunterladen, installieren, "update-installiert"', …)
```
- [ ] **Step 2–4:** FAIL → implementieren (Check beim Start im Hintergrund, Hinweis „Neustart für Update“) → PASS.
- [ ] **Step 5:** Signaturschlüssel erzeugen (`npm run tauri signer generate`), privaten Schlüssel **nicht** committen.
- [ ] **Step 6:** **Nutzer fragen**, bevor das öffentliche GitHub-Repo erstellt und Secrets gesetzt werden (nach außen sichtbar). Danach `gh repo create`, Secrets `TAURI_SIGNING_PRIVATE_KEY`(+`_PASSWORD`) setzen.
- [ ] **Step 7:** `npm run tauri build` → `src-tauri/target/release/bundle/nsis/Medic Tool_*_x64-setup.exe` existiert; Installieren, Starten, Deinstallieren manuell prüfen.
- [ ] **Step 8: Commit** `feat: Installer und Auto-Update`

---

### Task 15: Abschlussprüfung

- [ ] **Step 1:** `npm test` → alle PASS; `npm run check:content -- --release` → Exit 0 für beide Scripts.
- [ ] **Step 2:** `npm run tauri build` erfolgreich; Installer-Durchlauf: erster Start fragt Script, Training/Nachschlagen/Test pro Script durchspielen, Script wechseln, Fortschritt bleibt getrennt.
- [ ] **Step 3:** Vergleich der UI mit den freigegebenen Artboards (Screenshots), Abweichungen beheben.
- [ ] **Step 4: Commit/Tag** `v1.0.0` – Release-Push nur nach Freigabe durch den Nutzer.
