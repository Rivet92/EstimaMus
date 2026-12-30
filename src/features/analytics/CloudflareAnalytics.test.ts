import { describe, expect, it } from 'vitest'
import { buildBeaconConfig, CLOUDFLARE_BEACON_SRC } from './cloudflareBeacon'

describe('buildBeaconConfig', () => {
  it('devuelve la URL del beacon y el token en data-cf-beacon', () => {
    const config = buildBeaconConfig('token-123')

    expect(config.src).toBe(CLOUDFLARE_BEACON_SRC)
    expect(JSON.parse(config.dataCfBeacon)).toEqual({ token: 'token-123' })
  })
})
