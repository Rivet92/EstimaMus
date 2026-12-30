import { useEffect } from 'react'
import { legalConfig } from '@/config/legal'
import { buildBeaconConfig } from './cloudflareBeacon'

/**
 * Carga Cloudflare Web Analytics (sin cookies) solo si hay token configurado.
 * El script es externo para respetar la CSP; se retira al desmontar.
 */
export function CloudflareAnalytics() {
  const token = legalConfig.analyticsToken

  useEffect(() => {
    if (!token) return

    const config = buildBeaconConfig(token)
    const script = document.createElement('script')
    script.defer = true
    script.src = config.src
    script.dataset.cfBeacon = config.dataCfBeacon
    script.dataset.estimamusAnalytics = 'cloudflare'
    document.head.appendChild(script)

    return () => {
      script.remove()
    }
  }, [token])

  return null
}
