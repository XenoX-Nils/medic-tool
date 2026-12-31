import type { ScriptId } from '../content/schema'
import { SCRIPT_META } from '../app/scriptMeta'

export function ScriptTag({ script, large = false }: { script: ScriptId; large?: boolean }) {
  return <span className={large ? 'tag tag-lg' : 'tag'}>{SCRIPT_META[script].tag}</span>
}
