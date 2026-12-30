import { Link } from 'react-router'
import { legalConfig } from '@/config/legal'
import { LegalPageLayout } from './LegalPageLayout'
import { LEGAL_LINK_CLASS, LegalList, LegalSection } from './LegalContent'

export function TermsPage() {
  return (
    <LegalPageLayout title="Términos de uso">
      <p>
        Estos términos regulan el uso de EstimaMus, una aplicación gratuita de planning poker.
        Al iniciar sesión y utilizar el servicio aceptas estas condiciones. Si no estás de
        acuerdo, no uses la aplicación. La versión vigente de estos términos es{' '}
        <strong className="text-ink">{legalConfig.termsVersion}</strong>.
      </p>

      <LegalSection title="Descripción del servicio">
        <p>
          EstimaMus permite crear salas de estimación, compartir un enlace para que otras personas
          se unan, votar el esfuerzo de cada elemento con las cartas del mazo elegido y guardar
          las estimaciones aceptadas. El servicio se ofrece de forma gratuita y sin ánimo de lucro
          para sus usuarios.
        </p>
        {legalConfig.demoMode ? (
          <p>
            Esta instancia concreta se ofrece como demostración personal; para un uso en producción
            se recomienda desplegar una instancia propia y asumir su configuración y cumplimiento
            legal. Consulta la sección «Naturaleza y alcance del servicio» del{' '}
            <Link to="/aviso-legal" className={LEGAL_LINK_CLASS}>
              Aviso legal
            </Link>
            .
          </p>
        ) : null}
      </LegalSection>

      <LegalSection title="Cuenta y edad mínima">
        <LegalList>
          <li>
            Para acceder necesitas una cuenta de Google o GitHub mediante la que inicias sesión con
            OAuth. No gestionamos contraseñas propias.
          </li>
          <li>
            Debes tener al menos 14 años para usar EstimaMus. Al aceptar estos términos declaras y
            garantizas que cumples ese requisito.
          </li>
          <li>
            Eres responsable de la actividad realizada desde tu cuenta y de mantener el acceso a
            tu proveedor de identidad en condiciones de seguridad.
          </li>
          <li>
            La aceptación de la versión vigente de estos términos queda registrada en tu perfil
            con su versión y fecha.
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection title="Uso aceptable">
        <p>Al usar EstimaMus te comprometes a no:</p>
        <LegalList>
          <li>Publicar o compartir contenidos ilícitos, ofensivos, amenazantes o que acosen a otras personas.</li>
          <li>Suplantar la identidad de otra persona o entidad.</li>
          <li>Enviar spam, publicidad no solicitada o enlaces maliciosos.</li>
          <li>Intentar acceder sin autorización a salas, cuentas, sistemas o datos de otras personas.</li>
          <li>Interferir en el funcionamiento del servicio, sobrecargarlo o eludir sus medidas de seguridad o límites de uso.</li>
        </LegalList>
      </LegalSection>

      <LegalSection title="Contenido que introduces">
        <LegalList>
          <li>
            Conservas la titularidad del contenido que creas en EstimaMus (nombres de salas,
            títulos, descripciones y votos).
          </li>
          <li>
            Concedes una licencia limitada al resto de miembros de la sala para ver y usar ese
            contenido dentro de la aplicación, con la única finalidad de prestar el servicio.
          </li>
          <li>
            Eres responsable del contenido que introduces y de no incluir datos personales
            sensibles ni información confidencial de terceros en los campos de texto libre.
          </li>
          <li>
            Las salas se comparten mediante un enlace de invitación: cualquier persona que lo
            reciba y tenga cuenta puede unirse a la sala mientras siga activa.
          </li>
        </LegalList>
      </LegalSection>

      <LegalSection title="Moderación y cancelación de cuentas">
        <p>
          El anfitrión de cada sala puede editar su nombre y su mazo, expulsar a miembros,
          administrar los elementos y eliminar la sala. El titular de EstimaMus puede suspender o
          retirar el acceso a cuentas que incumplan estos términos o la ley, así como retirar
          contenidos ilícitos. Puedes eliminar tu cuenta en cualquier momento. Si eres anfitrión de
          salas compartidas, deberás transferir el rol de anfitrión o eliminar esas salas antes de
          eliminar la cuenta; al hacerlo, tus votos en salas de otras personas se conservan
          anonimizados para mantener el resultado de las estimaciones.
        </p>
      </LegalSection>

      <LegalSection title="Disponibilidad y cambios del servicio">
        <p>
          EstimaMus es un servicio gratuito que se presta «tal cual» y «según disponibilidad». No
          garantizamos que esté disponible de forma ininterrumpida ni libre de errores, y no nos
          hacemos responsables de la pérdida de datos derivada de fallos técnicos, siempre dentro
          de los límites permitidos por la ley. Podemos cambiar, suspender o retirar funciones del
          servicio, avisando cuando sea razonablemente posible.
        </p>
      </LegalSection>

      <LegalSection title="Propiedad intelectual de EstimaMus">
        <p>
          El nombre, logotipo, diseño, código, ilustraciones y mazos de cartas de EstimaMus
          pertenecen a su titular o se usan con autorización. No puedes copiar, modificar,
          distribuir ni explotar comercialmente estos elementos sin permiso expreso.
        </p>
      </LegalSection>

      <LegalSection title="Limitación de responsabilidad">
        <p>
          En la medida permitida por la legislación aplicable, el titular no responde de daños
          indirectos, lucro cesante o pérdida de oportunidades derivados del uso del servicio. Nada
          en estos términos excluye o limita la responsabilidad que no pueda excluirse o limitarse
          legalmente, en particular frente a consumidores.
        </p>
      </LegalSection>

      <LegalSection title="Modificación de los términos">
        <p>
          Podemos actualizar estos términos para reflejar cambios legales o del servicio. La
          versión vigente y su fecha se muestran en esta página: la versión actual es{' '}
          <strong className="text-ink">{legalConfig.termsVersion}</strong>. Si los cambios son
          sustanciales, pediremos que aceptes la nueva versión la próxima vez que uses la
          aplicación.
        </p>
      </LegalSection>

      <LegalSection title="Ley aplicable y contacto">
        <p>
          Estos términos se rigen por la legislación española. Para cualquier consulta puedes
          escribir a{' '}
          <a href={`mailto:${legalConfig.email}`} className={LEGAL_LINK_CLASS}>
            {legalConfig.email}
          </a>
          . Consulta también la{' '}
          <Link to="/privacidad" className={LEGAL_LINK_CLASS}>
            Política de privacidad
          </Link>{' '}
          y la{' '}
          <Link to="/cookies" className={LEGAL_LINK_CLASS}>
            Política de cookies
          </Link>
          .
        </p>
      </LegalSection>
    </LegalPageLayout>
  )
}
