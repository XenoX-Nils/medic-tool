import { GlossaryText } from '../../components/GlossaryText'
import type { Step } from '../../content/schema'

type Examine = Extract<Step, { kind: 'examine' }>

export function ExamineStep({ step, found }: { step: Examine; found: number }) {
  return (
    <div className="stack">
      <h2 className="q"><GlossaryText text={step.frage} /></h2>
      <p className="small muted">Tippe im Körperschema auf Körperteile, um sie zu untersuchen.</p>
      <p className="small mono" role="status">Befunde: {found}/{step.befunde.length}</p>
    </div>
  )
}
