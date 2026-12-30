import {
  getEntityRoleLabel,
  getTaxIdLabel,
  isAnalyticsEnabled,
  legalConfig,
} from '@/config/legal'
import { LegalPageLayout } from './LegalPageLayout'
import { LEGAL_LINK_CLASS, LegalList, LegalSection } from './LegalContent'

export function PrivacyPolicyPage() {
  const analyticsEnabled = isAnalyticsEnabled(legalConfig)

  return (
    <LegalPageLayout title="Política de privacidad">
      <p>
        Esta política explica qué datos personales tratamos en EstimaMus, con qué finalidad, sobre
        qué base jurídica, durante cuánto tiempo y cómo puedes ejercer tus derechos. Se aplica al
        sitio web y a la aplicación de EstimaMus, un servicio gratuito de planning poker.
      </p>

      <LegalSection title="Responsable del tratamiento">
        <dl className="grid gap-x-4 gap-y-2 rounded-xl border border-gold-dark/20 bg-card/70 p-4 sm:grid-cols-[10rem_1fr]">
          <dt className="font-semibold text-ink">{getEntityRoleLabel(legalConfig)}</dt>
          <dd className="text-ink">{legalConfig.name}</dd>
          {legalConfig.taxId ? (
            <>
              <dt className="font-semibold text-ink">{getTaxIdLabel(legalConfig)}</dt>
              <dd className="text-ink">{legalConfig.taxId}</dd>
            </>
          ) : null}
          {legalConfig.address ? (
            <>
              <dt className="font-semibold text-ink">Domicilio</dt>
              <dd className="text-ink">{legalConfig.address}</dd>
            </>
          ) : null}
          <dt className="font-semibold text-ink">Correo electrónico</dt>
          <dd className="text-ink">
            <a href={`mailto:${legalConfig.email}`} className={LEGAL_LINK_CLASS}>
              {legalConfig.email}
            </a>
          </dd>
          {legalConfig.phone ? (
            <>
              <dt className="font-semibold text-ink">Teléfono</dt>
              <dd className="text-ink">{legalConfig.phone}</dd>
            </>
          ) : null}
          {legalConfig.entityType === 'company' && legalConfig.registryData ? (
            <>
              <dt className="font-semibold text-ink">Datos registrales</dt>
              <dd className="text-ink">{legalConfig.registryData}</dd>
            </>
          ) : null}
        </dl>
      </LegalSection>

      <LegalSection title="Datos personales que tratamos">
        <LegalList>
          <li>
            <strong className="text-ink">Datos de la cuenta:</strong> correo electrónico,
            identificador de usuario y metadatos que nos entrega el proveedor de inicio de sesión
            (Google o GitHub), como el nombre visible y la URL del avatar.
          </li>
          <li>
            <strong className="text-ink">Perfil:</strong> nombre visible, avatar (si lo hay),
            fechas de alta y última actualización, y la versión y fecha de aceptación de los
            términos.
          </li>
          <li>
            <strong className="text-ink">Datos de uso del servicio:</strong> salas que creas o a
            las que te unes, tu rol y fecha de unión, los títulos, descripciones y valores
            estimados de los elementos de cada sala, y tus votos.
          </li>
          <li>
            <strong className="text-ink">Datos técnicos:</strong> dirección IP, registros de acceso
            y datos de conexión que generan los proveedores de alojamiento, base de datos y
            autenticación para prestar el servicio y garantizar su seguridad.
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection title="Origen de los datos">
        <p>
          Los datos de la cuenta proceden de Google o GitHub cuando inicias sesión mediante OAuth;
          EstimaMus no te pide ni almacena contraseñas propias. Al primer acceso se crea
          automáticamente tu perfil. Los datos de salas, elementos y votos los facilitas tú al usar
          la aplicación, y los datos técnicos se generan automáticamente al conectarte.
        </p>
      </LegalSection>

      <LegalSection title="Finalidades y bases jurídicas">
        <LegalList>
          <li>
            <strong className="text-ink">Crear y gestionar tu cuenta y prestar el servicio</strong>{' '}
            (salas, membresías, elementos y votos): base jurídica de ejecución del contrato o
            aplicación de las condiciones del servicio (artículo 6.1.b del RGPD).
          </li>
          <li>
            <strong className="text-ink">Garantizar la seguridad y prevenir abusos</strong>{' '}
            (registros técnicos, control de accesos y límites de uso): interés legítimo del
            responsable en proteger el servicio (artículo 6.1.f del RGPD).
          </li>
          {analyticsEnabled ? (
            <li>
              <strong className="text-ink">Medir las visitas con Cloudflare Web Analytics</strong>{' '}
              mediante métricas agregadas y sin cookies ni almacenamiento en tu dispositivo:
              interés legítimo del responsable en conocer el uso del sitio y mejorarlo (artículo
              6.1.f del RGPD).
            </li>
          ) : null}
        </LegalList>
        <p>
          No elaboramos perfiles ni tomamos decisiones automatizadas que produzcan efectos
          jurídicos o te afecten significativamente.
        </p>
      </LegalSection>

      <LegalSection title="Plazos de conservación">
        <LegalList>
          <li>
            Los datos de tu cuenta y perfil se conservan mientras mantengas la cuenta y hasta que
            la elimines.
          </li>
          <li>
            Las salas, elementos, votos y membresías se conservan mientras exista la sala. El
            anfitrión puede eliminar la sala y sus elementos, y tú puedes eliminar tu cuenta.
          </li>
          <li>
            Cuando una cuenta se elimina, sus votos en salas de otras personas se conservan
            anonimizados (sin nombre ni identificador) mientras exista la sala, para mantener el
            resultado de las estimaciones.
          </li>
          <li>
            Las copias de seguridad y los registros técnicos se conservan según los plazos de
            retención de los proveedores de alojamiento y base de datos.
          </li>
          <li>
            Cuando dejas de necesitar un dato o lo eliminas, se suprime o anonimiza de forma segura
            en los plazos aplicables.
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection title="Destinatarios y encargados del tratamiento">
        <p>
          No vendemos ni cedemos tus datos a terceros con fines comerciales. Para prestar el
          servicio utilizamos los siguientes proveedores, que actúan como encargados del
          tratamiento:
        </p>
        <LegalList>
          <li>
            <strong className="text-ink">Supabase Inc.:</strong> alojamiento de la base de datos,
            autenticación y sincronización en tiempo real.
          </li>
          <li>
            <strong className="text-ink">Vercel Inc.:</strong> alojamiento estático de la
            aplicación web.
          </li>
          <li>
            <strong className="text-ink">Google y GitHub:</strong> proveedores de inicio de sesión y
            entrega de avatares cuando se muestran en la aplicación.
          </li>
          {analyticsEnabled ? (
            <li>
              <strong className="text-ink">Cloudflare Inc.:</strong> medición de visitas con
              Cloudflare Web Analytics, sin cookies.
            </li>
          ) : null}
        </LegalList>
      </LegalSection>

      <LegalSection title="Transferencias internacionales">
        <p>
          Algunos de estos proveedores están establecidos fuera del Espacio Económico Europeo o
          pueden tratar datos fuera de él. En esos casos las transferencias se amparan en las
          cláusulas contractuales tipo aprobadas por la Comisión Europea, en decisiones de
          adecuación o en el Marco de Privacidad de Datos UE-EE. UU. cuando resulte aplicable.
          Siempre que es posible, procuramos alojar la base de datos en la Unión Europea.
        </p>
      </LegalSection>

      <LegalSection title="Tus derechos">
        <p>Puedes ejercer en cualquier momento los siguientes derechos:</p>
        <LegalList>
          <li>Acceder a los datos personales que tengamos sobre ti.</li>
          <li>Rectificar los datos inexactos o incompletos.</li>
          <li>Solicitar la supresión de tus datos o la limitación de su tratamiento.</li>
          <li>Oponerte al tratamiento basado en el interés legítimo.</li>
          <li>Recibir tus datos en un formato estructurado y portarlos a otro servicio.</li>
          <li>Retirar el consentimiento cuando el tratamiento se base en él, sin afectar al uso previo.</li>
        </LegalList>
        <p>
          Puedes descargar una copia de tus datos en formato JSON desde «Descargar mis datos» en el
          menú de tu cuenta, donde también puedes cambiar tu nombre visible con «Editar perfil».
          También puedes eliminar tu cuenta desde «Eliminar mi cuenta» en ese mismo menú: se
          borrarán tu perfil y las salas que alojas en solitario. Si compartes alguna sala como
          anfitrión, antes deberás transferir el rol de anfitrión o eliminar esa sala desde «Mis
          salas». En las salas de otras personas se eliminará tu membresía, tus votos se
          conservarán anonimizados para mantener el resultado de las estimaciones y los elementos
          que creaste o estimaste se conservarán sin tu nombre. Las
          copias de seguridad pueden conservar datos durante el plazo de retención del proveedor
          antes de suprimirlos definitivamente. Para el resto de derechos, escribe a{' '}
          <a href={`mailto:${legalConfig.email}`} className={LEGAL_LINK_CLASS}>
            {legalConfig.email}
          </a>{' '}
          indicando qué derecho quieres ejercer y desde qué cuenta o correo te identificas. También
          puedes reclamar ante la Agencia Española de Protección de Datos (AEPD) en{' '}
          <a
            href="https://www.aepd.es"
            target="_blank"
            rel="noopener noreferrer"
            className={LEGAL_LINK_CLASS}
          >
            www.aepd.es
          </a>
          .
        </p>
      </LegalSection>

      <LegalSection title="Edad mínima">
        <p>
          EstimaMus se dirige a personas de al menos 14 años, edad mínima para prestar el
          consentimiento en servicios de la sociedad de la información en España (artículo 7 de la
          LOPDGDD). Si eres menor de 14 años, no debes usar el servicio ni facilitarnos datos
          personales.
        </p>
      </LegalSection>

      <LegalSection title="Carácter obligatorio de los datos y texto libre">
        <p>
          Los datos de la cuenta y del perfil son necesarios para usar EstimaMus: si no los
          facilitas a través de Google o GitHub no podemos crear tu cuenta ni prestarte el
          servicio. En las salas hay campos de texto libre (nombres de salas, títulos y
          descripciones de elementos) que ven los demás miembros de la sala; no introduzcas en
          ellos datos sensibles ni información confidencial que no quieras compartir con esas
          personas.
        </p>
      </LegalSection>

      <LegalSection title="Seguridad">
        <p>
          Aplicamos medidas técnicas y organizativas razonables para proteger los datos, como
          cifrado de las conexiones (HTTPS), reglas de acceso por fila en la base de datos y
          gestión restringida de accesos. Ningún sistema es completamente infalible, pero revisamos
          las medidas de forma periódica.
        </p>
      </LegalSection>

      <LegalSection title="Cambios en esta política">
        <p>
          Podemos actualizar esta política para adaptarla a cambios normativos o del servicio.
          Publicaremos la versión vigente en esta página con su fecha de última actualización. Los
          cambios sustanciales se comunicarán por los medios disponibles en la aplicación.
        </p>
      </LegalSection>
    </LegalPageLayout>
  )
}
