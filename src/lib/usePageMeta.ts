import { useEffect } from 'react'

export interface PageMetaOptions {
  title: string
  description?: string
  noindex?: boolean
}

const DEFAULT_ROBOTS = 'index,follow'

/**
 * Aplica título, descripción y robots de la página actual y restaura los
 * valores previos al desmontar. Pensado para rutas de la SPA; los rastreadores
 * sociales leen las metas estáticas de `index.html`.
 */
export function usePageMeta({ title, description, noindex = false }: PageMetaOptions): void {
  useEffect(() => {
    const previousTitle = document.title
    document.title = title

    const descriptionMeta = document.querySelector<HTMLMetaElement>('meta[name="description"]')
    const previousDescription = descriptionMeta?.getAttribute('content') ?? null
    if (description && descriptionMeta) {
      descriptionMeta.setAttribute('content', description)
    }

    const robotsMeta = document.querySelector<HTMLMetaElement>('meta[name="robots"]')
    const previousRobots = robotsMeta?.getAttribute('content') ?? null
    let createdRobots = false
    if (noindex) {
      if (robotsMeta) {
        robotsMeta.setAttribute('content', 'noindex,nofollow')
      } else {
        const created = document.createElement('meta')
        created.setAttribute('name', 'robots')
        created.setAttribute('content', 'noindex,nofollow')
        document.head.appendChild(created)
        createdRobots = true
      }
    }

    return () => {
      document.title = previousTitle
      if (descriptionMeta && previousDescription !== null) {
        descriptionMeta.setAttribute('content', previousDescription)
      }
      if (noindex) {
        if (createdRobots) {
          document.querySelector('meta[name="robots"]')?.remove()
        } else if (robotsMeta) {
          robotsMeta.setAttribute('content', previousRobots ?? DEFAULT_ROBOTS)
        }
      }
    }
  }, [title, description, noindex])
}
