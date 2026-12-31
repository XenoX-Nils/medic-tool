import { describe, it, expect, vi } from 'vitest'
import { checkForUpdate, type UpdaterApi } from '../../src/desktop/updater'

function fake(opts: { update?: boolean; checkFails?: boolean; downloadFails?: boolean } = {}) {
  const log: string[] = []
  const api: UpdaterApi = {
    async check() {
      log.push('check')
      if (opts.checkFails) throw new Error('getaddrinfo ENOTFOUND github.com')
      if (!opts.update) return null
      return {
        version: '1.2.3',
        async download() { log.push('download'); if (opts.downloadFails) throw new Error('signature') },
        async install() { log.push('install') },
      }
    },
  }
  return { api, log }
}

describe('checkForUpdate', () => {
  it('Netzwerkfehler → "fehler", kein Throw, kein Dialog', async () => {
    const alert = vi.fn()
    vi.stubGlobal('alert', alert)
    const { api } = fake({ checkFails: true })
    await expect(checkForUpdate(api)).resolves.toBe('fehler')
    expect(alert).not.toHaveBeenCalled()
    vi.unstubAllGlobals()
  })
  it('Fehler beim Herunterladen (z. B. Signatur) → "fehler"', async () => {
    const { api } = fake({ update: true, downloadFails: true })
    await expect(checkForUpdate(api)).resolves.toBe('fehler')
  })
  it('kein Update → "aktuell", es wird nichts geladen', async () => {
    const { api, log } = fake()
    await expect(checkForUpdate(api)).resolves.toBe('aktuell')
    expect(log).toEqual(['check'])
  })
  it('Update vorhanden → herunterladen (ohne Neustart), "update-installiert", Update wird gemeldet', async () => {
    const { api, log } = fake({ update: true })
    const bereit = vi.fn()
    await expect(checkForUpdate(api, bereit)).resolves.toBe('update-installiert')
    expect(log).toEqual(['check', 'download'])
    expect(bereit).toHaveBeenCalledOnce()
    expect(bereit.mock.calls[0][0].version).toBe('1.2.3')
  })
})
