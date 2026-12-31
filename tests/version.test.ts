import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'

const read = (p: string) => readFileSync(p, 'utf8')
describe('Version', () => {
  const pkg = JSON.parse(read('package.json')).version
  const tauri = JSON.parse(read('src-tauri/tauri.conf.json')).version
  const cargo = /^version = "([^"]+)"/m.exec(read('src-tauri/Cargo.toml'))![1]
  it('package.json, tauri.conf.json und Cargo.toml sind 1.0.0', () => {
    expect([pkg, tauri, cargo]).toEqual(['1.0.0', '1.0.0', '1.0.0'])
  })
  it('Release-Workflow prüft Tag gegen die Version aus tauri.conf.json vor dem Build', () => {
    const wf = read('.github/workflows/release.yml')
    expect(wf.indexOf('tauri.conf.json')).toBeGreaterThan(-1)
    expect(wf.indexOf('GITHUB_REF_NAME')).toBeLessThan(wf.indexOf('tauri-apps/tauri-action'))
  })
  it('Cargo.toml hat keine Vorlagenreste und keine persönlichen Angaben', () => {
    const c = read('src-tauri/Cargo.toml')
    expect(c).toContain('description = "Lern-Tool für die FiveM-Medic-Scripts ARE und Sky"')
    expect(c).toContain('authors = ["Medic Tool"]')
    expect(c).not.toMatch(/@/)
  })
  it('Opener ist auf http(s) beschränkt', () => {
    const cap = read('src-tauri/capabilities/default.json')
    expect(cap).not.toContain('opener:default')
    expect(cap).toContain('opener:allow-open-url')
  })
})
