export const CLOUDFLARE_BEACON_SRC = 'https://static.cloudflareinsights.com/beacon.min.js'

export interface BeaconConfig {
  src: string
  dataCfBeacon: string
}

/** Construye los atributos del script del beacon de Cloudflare Web Analytics. */
export function buildBeaconConfig(token: string): BeaconConfig {
  return {
    src: CLOUDFLARE_BEACON_SRC,
    dataCfBeacon: JSON.stringify({ token }),
  }
}
