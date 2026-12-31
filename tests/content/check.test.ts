import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { readBundleFromDisk, runCheck } from '../../scripts/check-content'
import { makeBundle, src } from './makeBundle'

let root: string
const write = (rel: string, data: unknown) => {
  mkdirSync(join(root, rel, '..'), { recursive: true })
  writeFileSync(join(root, rel), typeof data === 'string' ? data : JSON.stringify(data))
}
const writeScript = (script: 'are' | 'sky', b = makeBundle({ script })) => {
  write(`content/${script}/entries.json`, b.entries)
  write(`content/${script}/questions.json`, b.questions)
  write(`content/${script}/scenarios.json`, b.scenarios)
  write(`content/${script}/sources.json`, b.sources)
  write(`content/${script}/gaps.json`, b.gaps)
}

beforeEach(() => { root = mkdtempSync(join(tmpdir(), 'medic-')) })
afterEach(() => rmSync(root, { recursive: true, force: true }))

describe('check-content CLI', () => {
  it('ungenanntes fehlendes Script wird übersprungen', () => {
    const r = runCheck([], root)
    expect(r.code).toBe(0)
    expect(r.out.join('\n')).toMatch(/übersprungen/)
  })
  it('explizit genanntes fehlendes Script ist Fehler', () => {
    const r = runCheck(['--script', 'are'], root)
    expect(r.code).toBe(1)
    expect(r.err.join('\n')).toMatch(/content\/are\/ fehlt/)
  })
  it('gültiges Script ist OK', () => {
    writeScript('are')
    expect(runCheck(['--script', 'are'], root).code).toBe(0)
  })
  it('fehlende Datei im Ordner nennt die Datei', () => {
    writeScript('are')
    rmSync(join(root, 'content/are/sources.json'))
    const r = runCheck(['--script', 'are'], root)
    expect(r.code).toBe(1)
    expect(r.err.join('\n')).toMatch(/content\/are\/sources\.json fehlt/)
  })
  it('kaputtes JSON gibt deutsche Meldung mit Dateiname', () => {
    writeScript('are')
    write('content/are/entries.json', '{ kaputt')
    const r = runCheck(['--script', 'are'], root)
    expect(r.code).toBe(1)
    expect(r.err.join('\n')).toMatch(/content\/are\/entries\.json: ungültiges JSON/)
  })
  it('Common-Quellen und -Glossar werden gemerged', () => {
    writeScript('are')
    write('content/common/sources.json', [src('cs1')])
    write('content/common/glossary.json', [
      { id: 'g1', begriff: 'X', aliase: [], script: 'allgemein', erklaerung: 'e', sources: ['cs1'], status: 'verifiziert' },
    ])
    const { bundle, errors } = readBundleFromDisk(root, 'are')
    expect(errors).toEqual([])
    expect(bundle.sources.map((s) => s.id)).toEqual(['s1', 'cs1'])
    expect(bundle.glossary).toHaveLength(1)
    expect(runCheck(['--script', 'are'], root).code).toBe(0)
  })
})
