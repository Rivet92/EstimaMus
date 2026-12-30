import { Link } from 'react-router'
import { isAnalyticsEnabled, legalConfig } from '@/config/legal'
import { LegalPageLayout } from './LegalPageLayout'
import { LEGAL_LINK_CLASS, LegalList, LegalSection, LegalTable } from './LegalContent'

const STORAGE_HEADERS = [
  'Nombre',
  'Tipo',
  'Titular',
  'Finalidad',
  'Duración',
] as const

const STORAGE_ROWS = [
  [
    'sb-<proyecto>-auth-token (puede aparecer fragmentado como .0, .1…)',
    'localStorage',
    'Propia (Supabase Auth)',
    'Mantener iniciada la sesión y renovarla automáticamente.',
    'Hasta cerrar sesión o invalidar el token',
  ],
  [
    'estimamus.theme',
    'localStorage',
    'Propia',
    'Recordar la preferencia de tema (claro, oscuro o sistema).',
    'Persistente hasta borrar los datos del navegador',
  ],
  [
    'estimamus.cardStyle',
    'localStorage',
    'Propia',
    'Recordar la preferencia de estilo de cartas (ilustradas o simplificadas).',
    'Persistente hasta borrar los datos del navegador',
  ],
  [
    'estimamus:auth-next',
    'sessionStorage',
    'Propia',
    'Recordar la página a la que volver después de iniciar sesión con OAuth.',
    'Hasta cerrar la pestaña o consumirse tras el acceso',
  ],
] as const

export function CookiePolicyPage() {
  const analyticsEnabled = isAnalyticsEnabled(legalConfig)

  return (
    <LegalPageLayout title="Política de cookies">
      <p>
        Esta política explica cómo EstimaMus utiliza cookies y tecnologías de almacenamiento en tu
        navegador (localStorage y sessionStorage). EstimaMus no utiliza cookies propias ni cookies
        publicitarias o de perfilado.
      </p>

      <LegalSection title="Almacenamiento local y de sesión">
        <p>
          Para que la aplicación funcione guardamos la siguiente información en tu navegador:
        </p>
        <LegalTable headers={STORAGE_HEADERS} rows={STORAGE_ROWS} />
        <p>
          El almacenamiento técnico necesario para mantener la sesión iniciada y recordar tus
          preferencias no requiere consentimiento previo, pero lo detallamos aquí para que sepas
          qué guardamos.
        </p>
      </LegalSection>

      <LegalSection title="Cookies y recursos de terceros">
        <p>
          No establecemos cookies de terceros. Cuando tu perfil muestra un avatar, la imagen se
          carga desde los servidores de Google o GitHub, lo que implica una conexión técnica con
          esos proveedores para entregar la imagen. No utilizamos herramientas de publicidad ni
          botones sociales que rastreen tu navegación.
        </p>
        {analyticsEnabled ? (
          <>
            <p>
              <strong className="text-ink">Cloudflare Web Analytics.</strong> Si la analítica está
              activada, cargamos el script de medición de visitas de Cloudflare (
              <code className="rounded bg-muted px-1 py-0.5 text-ink">
                static.cloudflareinsights.com
              </code>
              ). Esta herramienta no instala cookies ni utiliza localStorage o sessionStorage, no
              te identifica y solo nos ofrece estadísticas agregadas de visitas (páginas vistas,
              país aproximado, navegador y rendimiento de carga).
            </p>
          </>
        ) : (
          <p>Actualmente la analítica de visitas está desactivada.</p>
        )}
      </LegalSection>

      <LegalSection title="¿Necesito aceptar un banner de cookies?">
        <p>
          Con la configuración actual, no. Solo usamos almacenamiento técnico necesario para el
          inicio de sesión y tus preferencias visuales, y la analítica opcional de Cloudflare no
          utiliza cookies ni almacenamiento en tu dispositivo. Por eso no mostramos un banner de
          consentimiento. Si en el futuro incorporamos cookies no exentas, te pediremos tu
          consentimiento con opciones para aceptarlas o rechazarlas.
        </p>
      </LegalSection>

      <LegalSection title="Cómo gestionar el almacenamiento de tu navegador">
        <LegalList>
          <li>
            Puedes borrar o bloquear las cookies y el almacenamiento local desde la configuración
            de tu navegador (privacidad y seguridad).
          </li>
          <li>
            Si bloqueas el almacenamiento de sesión (claves que empiezan por{' '}
            <code className="rounded bg-muted px-1 py-0.5 text-ink">sb-</code>), no podrás iniciar
            sesión ni usar EstimaMus.
          </li>
          <li>
            Si borras las preferencias{' '}
            <code className="rounded bg-muted px-1 py-0.5 text-ink">estimamus.*</code>, la
            aplicación volverá a los valores por defecto (tema claro y cartas ilustradas).
          </li>
        </LegalList>
        <p>
          Para más información sobre el tratamiento de tus datos personales consulta la{' '}
          <Link to="/privacidad" className={LEGAL_LINK_CLASS}>
            Política de privacidad
          </Link>
          . Si tienes dudas, escríbenos a{' '}
          <a href={`mailto:${legalConfig.email}`} className={LEGAL_LINK_CLASS}>
            {legalConfig.email}
          </a>
          .
        </p>
      </LegalSection>
    </LegalPageLayout>
  )
}
