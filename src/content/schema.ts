import { z } from 'zod'

export const ScriptIdSchema = z.enum(['are', 'sky'])
export type ScriptId = z.infer<typeof ScriptIdSchema>

export const BodyPartSchema = z.enum(['kopf', 'torso', 'arm-links', 'arm-rechts', 'bein-links', 'bein-rechts'])
export type BodyPart = z.infer<typeof BodyPartSchema>

export const SourceSchema = z.object({
  id: z.string().min(1),
  typ: z.enum(['doku', 'forum', 'shop', 'video', 'guide']),
  titel: z.string(),
  url: z.string().refine((u) => /^https?:\/\/\S+$/.test(u) && URL.canParse(u), 'url muss eine gültige http(s)-URL sein'),
})
export type Source = z.infer<typeof SourceSchema>

export const StatusSchema = z.enum(['verifiziert', 'nicht-verifiziert'])
export type Status = z.infer<typeof StatusSchema>

export const CategorySchema = z.enum(['verletzung', 'behandlung', 'medikament', 'item', 'vitalwert', 'befehl'])
export type Category = z.infer<typeof CategorySchema>

export const EntrySchema = z.object({
  id: z.string().min(1),
  script: ScriptIdSchema,
  category: CategorySchema,
  titel: z.string().min(1),
  kurz: z.string(),
  text: z.string(),
  bodyParts: z.array(BodyPartSchema).optional(),
  medikament: z
    .object({
      wirkung: z.string(),
      vitalEffekte: z.string(),
      einsatz: z.string(),
      dosierung: z.string(),
      ueberdosis: z.string(),
      itemName: z.string(),
      anwendung: z.string(),
    })
    .optional(),
  sources: z.array(z.string()),
  status: StatusSchema,
  scriptVersion: z.string().min(1),
})
export type Entry = z.infer<typeof EntrySchema>

export const GlossaryTermSchema = z.object({
  id: z.string().min(1),
  begriff: z.string().min(1),
  aliase: z.array(z.string()),
  script: z.union([ScriptIdSchema, z.literal('allgemein')]),
  erklaerung: z.string(),
  sources: z.array(z.string()),
  status: StatusSchema,
})
export type GlossaryTerm = z.infer<typeof GlossaryTermSchema>

export const QuestionSchema = z.object({
  id: z.string().min(1),
  script: ScriptIdSchema,
  thema: CategorySchema,
  frage: z.string().min(1),
  optionen: z.array(z.object({ id: z.string(), text: z.string() })),
  richtig: z.array(z.string()),
  erklaerung: z.string(),
  entryRefs: z.array(z.string()),
})
export type Question = z.infer<typeof QuestionSchema>

export const VitalsSchema = z.object({
  puls: z.number(),
  sys: z.number(),
  dia: z.number(),
  /** Sauerstoffsättigung in % (optional; ARE beschreibt keinen SpO₂-Wert) */
  spo2: z.number().optional(),
  bewusstsein: z.enum(['wach', 'ansprechbar', 'schmerz', 'bewusstlos']),
  /** Blutzucker in mg/dL (optional, z. B. Sky: 20–600) */
  blutzucker: z.number().optional(),
})
export type Vitals = z.infer<typeof VitalsSchema>

export const VitalDeltaSchema = VitalsSchema.partial()
export type VitalDelta = z.infer<typeof VitalDeltaSchema>

const DecisionOptionSchema = z.object({
  id: z.string(),
  text: z.string(),
  richtig: z.boolean(),
  kritisch: z.boolean().optional(),
  feedback: z.string(),
  soImScript: z.string().optional(),
  delta: VitalDeltaSchema.optional(),
})

const TreatOptionSchema = z.object({
  id: z.string(),
  entryRef: z.string(),
  richtig: z.boolean(),
  kritisch: z.boolean().optional(),
  feedback: z.string(),
  soImScript: z.string(),
  delta: VitalDeltaSchema.optional(),
})

export const StepSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('decision'), frage: z.string(), optionen: z.array(DecisionOptionSchema) }),
  z.object({
    kind: z.literal('examine'),
    frage: z.string(),
    befunde: z.array(z.object({ part: BodyPartSchema, entryRef: z.string() })),
  }),
  z.object({ kind: z.literal('treat'), frage: z.string(), part: BodyPartSchema, optionen: z.array(TreatOptionSchema) }),
])
export type Step = z.infer<typeof StepSchema>

export const ScenarioSchema = z.object({
  id: z.string().min(1),
  script: ScriptIdSchema,
  titel: z.string().min(1),
  lage: z.string(),
  startVitals: VitalsSchema,
  schritte: z.array(StepSchema),
  entryRefs: z.array(z.string()),
})
export type Scenario = z.infer<typeof ScenarioSchema>

export const GapSchema = z.object({ thema: z.string(), grund: z.string() })
export type Gap = z.infer<typeof GapSchema>

export const ContentBundleSchema = z.object({
  script: ScriptIdSchema,
  entries: z.array(EntrySchema),
  glossary: z.array(GlossaryTermSchema),
  questions: z.array(QuestionSchema),
  scenarios: z.array(ScenarioSchema),
  sources: z.array(SourceSchema),
  gaps: z.array(GapSchema),
})
export type ContentBundle = z.infer<typeof ContentBundleSchema>
