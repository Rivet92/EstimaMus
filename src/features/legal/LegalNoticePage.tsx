import { getEntityRoleLabel, getTaxIdLabel, legalConfig } from '@/config/legal'
import { LegalPageLayout } from './LegalPageLayout'
import { LEGAL_LINK_CLASS, LegalList, LegalSection } from './LegalContent'

export function LegalNoticePage() {
  return (
    <LegalPageLayout title="Aviso legal">
      <LegalSection title="Identificación del titular">
        <p>
          En cumplimiento del artículo 10 de la Ley 34/2002, de 11 de julio, de servicios de la
          sociedad de la información y de comercio electrónico (LSSI-CE), se informa de los datos
          identificativos del titular de este sitio web:
        </p>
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

      <LegalSection title="Objeto del sitio">
        <p>
          EstimaMus es una aplicación gratuita de planning poker en español para estimar tareas en
          equipo con distintos mazos de estimación y cartas inspiradas en la baraja española. El
          acceso requiere una cuenta creada mediante Google o GitHub y el uso del servicio se rige
          por los Términos de uso publicados en este sitio.
        </p>
      </LegalSection>

      {legalConfig.demoMode ? (
        <LegalSection title="Naturaleza y alcance del servicio">
          <p>
            EstimaMus es un proyecto personal desarrollado con fines demostrativos y sin ánimo
            comercial. Esta instancia se ofrece «tal cual» y «según disponibilidad», sin garantías de
            nivel de servicio ni compromiso de continuidad. Si deseas utilizarlo en un entorno de
            producción, se recomienda desplegar tu propia instancia y asumir la responsabilidad de
            su configuración, alojamiento, seguridad y cumplimiento legal. El uso de esta demo no
            exime de las obligaciones aplicables en materia de protección de datos ni de las
            condiciones de los Términos de uso y la Política de privacidad.
          </p>
        </LegalSection>
      ) : null}

      <LegalSection title="Condiciones de acceso y uso">
        <LegalList>
          <li>El acceso a EstimaMus es gratuito y no requiere el pago de ninguna contraprestación.</li>
          <li>
            La persona usuaria se compromete a hacer un uso lícito del sitio y a no utilizarlo para
            fines ilícitos o contrarios a los Términos de uso.
          </li>
          <li>
            El titular puede modificar, suspender o retirar el servicio o cualquiera de sus
            contenidos sin previo aviso, sin que ello genere derecho a indemnización.
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection title="Propiedad intelectual e industrial">
        <p>
          La marca, el nombre, el logotipo, el código fuente, el diseño, las ilustraciones y los
          mazos de cartas de EstimaMus pertenecen al titular o se utilizan con autorización. Queda
          prohibida su reproducción, distribución, transformación o comunicación pública sin
          autorización expresa, salvo los usos permitidos por la ley. Los contenidos que las
          personas usuarias introducen en las salas (nombres, elementos y descripciones) pertenecen
          a quien los crea.
        </p>
      </LegalSection>

      <LegalSection title="Responsabilidad y enlaces a terceros">
        <p>
          El titular adopta medidas razonables para mantener el servicio disponible y libre de
          errores, pero no garantiza la ausencia de interrupciones ni de fallos técnicos, incluidos
          los derivados de los proveedores de alojamiento, base de datos o autenticación. Tampoco
          se responsabiliza del contenido de sitios externos enlazados desde esta web.
        </p>
      </LegalSection>

      <LegalSection title="Legislación aplicable y jurisdicción">
        <p>
          La relación entre el titular y las personas usuarias se rige por la legislación española.
          Para cualquier controversia serán competentes los juzgados y tribunales que resulten
          competentes conforme a la normativa aplicable.
        </p>
      </LegalSection>

      <LegalSection title="Contacto">
        <p>
          Para cualquier consulta sobre este aviso legal puedes escribir a{' '}
          <a href={`mailto:${legalConfig.email}`} className={LEGAL_LINK_CLASS}>
            {legalConfig.email}
          </a>
          .
        </p>
      </LegalSection>
    </LegalPageLayout>
  )
}
