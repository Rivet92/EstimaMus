# EstimaMus — publicación en producción (Vercel + Supabase Cloud, sin Docker)

Esta guía explica qué es EstimaMus y cómo publicarlo en un hosting estático como **Vercel** usando **Supabase Cloud** como servicio gestionado. En producción **no se usa Docker** en ningún paso: Docker solo hace falta en desarrollo y en la CI para levantar Supabase local (`README.md`).

## Qué es EstimaMus

EstimaMus es una aplicación web de **planning poker en español** con cuatro mazos de estimación:

- **Fibonacci clásica** (Oros): 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233.
- **Fibonacci modificada** (Copas): 1, 2, 3, 5, 8, 13, 20, 40, 100.
- **Potencias de dos** (Espadas): 1, 2, 4, 8, 16, 32, 64, 128, 256.
- **Tallas de camiseta** (Bastos): XS, S, M, L, XL, XXL, XXXL.

Incluye salas por enlace de invitación, inicio de sesión con Google o GitHub, votos ocultos hasta revelar, estadísticas y sugerencia de estimación, historial de elementos estimados, tema claro/oscuro, cartas ilustradas o simplificadas, páginas legales configurables por variables de entorno y herramientas de privacidad (descarga de datos, edición de perfil y eliminación de cuenta con anonimización de votos en salas ajenas).

### Arquitectura

```text
Navegador
   │
   ├── Vercel (SPA estática + vercel.json: rewrites, CSP y caché)
   │
   └── Supabase Cloud (Auth OAuth, PostgreSQL con RLS y RPC, Realtime)
```

- **Frontend**: Vite + React + TypeScript; se compila a archivos estáticos en `dist/`.
- **Backend**: exclusivamente Supabase. No hay servidor propio, ni Edge Functions, ni Storage, ni contenedores en producción.
- La clave de Supabase que llega al navegador es la **anon/publishable**; la seguridad real está en RLS y en RPC `security definer`. **Nunca** pongas `service_role` ni la contraseña de la base de datos en Vercel ni en variables `VITE_*`.

## Requisitos previos

- Repositorio del proyecto en GitHub, GitLab o Bitbucket.
- Cuenta en [Vercel](https://vercel.com) y cuenta en [Supabase](https://supabase.com).
- Node.js 22 y npm en tu máquina o en la CI para compilar (Vercel lo hace por ti).
- Credenciales de OAuth de Google y GitHub.
- Opcional: dominio propio.
- **No necesitas Docker** para publicar. Docker solo se usa para el Supabase local de desarrollo/pruebas.

---

## Paso 1 — Crear el proyecto Supabase Cloud

1. Crea un proyecto en el dashboard de Supabase.
2. Elige una **región de la Unión Europea** (Fráncfort, París, Estocolmo, etc.) para minimizar transferencias internacionales de datos.
3. Guarda la contraseña de la base de datos en un gestor de contraseñas.
4. En **Project Settings → API** copia:
   - **Project URL**: `https://<project-ref>.supabase.co`
   - **anon / publishable key** (la clave pública).

Para producción se recomienda un plan de pago con copias de seguridad (el plan Free no incluye backups restaurables) y valorar PITR. Más detalles en la sección [Publicación y cumplimiento (RGPD)](../README.md#14-publicación-y-cumplimiento-rgpd) del `README.md`.

---

## Paso 2 — Aplicar el esquema y las migraciones

Las migraciones están en `supabase/migrations/` y se aplican en orden de nombre. Elige una de estas dos opciones (ninguna requiere Docker):

### Opción A (recomendada): Supabase CLI contra el proyecto remoto

```bash
npm ci
npx supabase init      # solo si no existe supabase/config.toml (se crea local, ignorado por git)
npx supabase link --project-ref <TU_PROJECT_REF>
npx supabase db push
```

- `supabase link` vincula la carpeta con el proyecto remoto y te pedirá la contraseña de la base de datos.
- `supabase db push` sube y aplica las migraciones pendientes al proyecto Cloud; no levanta ningún contenedor ni toca tu Supabase local.
- Comprueba en **Database → Migrations** del dashboard que figuran todas las migraciones.

### Opción B: SQL Editor del dashboard

Abre **SQL Editor** en Supabase y ejecuta los 9 archivos de `supabase/migrations/` en orden alfabético, desde `20261229160000_extensiones_y_tablas.sql` hasta `20261229160008_realtime.sql`. Están pensados para aplicarse desde cero en un proyecto nuevo. No edites migraciones ya aplicadas: los cambios nuevos van en una migración nueva.

### Opcional: regenerar los tipos TypeScript

Si quieres actualizar `src/lib/database.types.ts` contra el proyecto Cloud (sin Docker):

```bash
npx supabase gen types typescript --project-id <TU_PROJECT_REF> --schema public > src/lib/database.types.ts
```

---

## Paso 3 — Configurar Auth y los proveedores OAuth

En el dashboard del proyecto: **Authentication → URL Configuration**:

- **Site URL**: `https://<tu-dominio>`
- **Redirect URLs**: `https://<tu-dominio>/auth/callback`
- Si vas a usar previews de Vercel o pruebas contra este proyecto desde local, añade también sus URLs `/auth/callback` (por ejemplo `http://localhost:5173/auth/callback`).

La aplicación usa el flujo PKCE y siempre vuelve a `/auth/callback`.

### Google

1. En Google Cloud Console crea un proyecto (o usa uno existente).
2. Configura la pantalla de consentimiento OAuth (tipo externo, datos básicos: nombre, correo y avatar).
3. Crea un **ID de cliente OAuth de aplicación web**:
   - **Authorized JavaScript origins**: `https://<tu-dominio>` (y `http://localhost:5173` si pruebas en local).
   - **Authorized redirect URIs**: `https://<project-ref>.supabase.co/auth/v1/callback`
4. Copia Client ID y Client Secret.

### GitHub

1. En GitHub: **Settings → Developer settings → OAuth Apps → New OAuth App**.
2. **Homepage URL**: `https://<tu-dominio>`
3. **Authorization callback URL**: `https://<project-ref>.supabase.co/auth/v1/callback`
4. Copia Client ID y genera/copia Client Secret.

### Activar proveedores en Supabase

En **Authentication → Providers** activa **Google** y **GitHub** y pega las credenciales correspondientes. Guarda los cambios.

---

## Paso 4 — Configurar y desplegar en Vercel

1. En Vercel importa el repositorio del proyecto.
2. Configura el build:
   - **Framework Preset**: Vite (lo detecta automáticamente).
   - **Install Command**: `npm ci`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
   - **Node.js Version**: 22.x
3. Añade las **Environment Variables** (para Production y, si quieres, Preview):

| Variable | Obligatoria | Valor |
|---|---|---|
| `VITE_SUPABASE_URL` | Sí | `https://<project-ref>.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Sí | anon/publishable key del proyecto Cloud |
| `VITE_LEGAL_ENTITY_TYPE` | Sí | `individual` o `company` |
| `VITE_LEGAL_NAME` | Sí | Nombre y apellidos o razón social del titular |
| `VITE_LEGAL_EMAIL` | Sí | Email de contacto y privacidad |
| `VITE_CONTACT_EMAIL` | No | Email público del pie; si se omite usa `VITE_LEGAL_EMAIL` |
| `VITE_LEGAL_LAST_UPDATED` | Sí | Fecha ISO `YYYY-MM-DD` de los textos legales |
| `VITE_LEGAL_TERMS_VERSION` | Sí | Versión vigente, por ejemplo `2026-12-29` |
| `VITE_LEGAL_DEMO_MODE` | No | `true` muestra el aviso de demo personal y la recomendación de autoalojar para producción (`false` por defecto) |
| `VITE_LEGAL_TAX_ID` | No | NIF/DNI/NIE o CIF; si se omite no se muestra |
| `VITE_LEGAL_ADDRESS` | No | Domicilio; si se omite no se muestra |
| `VITE_LEGAL_PHONE` | No | Teléfono de contacto |
| `VITE_LEGAL_REGISTRY_DATA` | No | Datos registrales (solo se muestran en `company`) |
| `VITE_CF_ANALYTICS_TOKEN` | No | Token de Cloudflare Web Analytics (sin cookies) |

- Todas las variables `VITE_*` se incrustan en el JavaScript público: no pongas secretos en ellas.
- No hace falta ningún `.env` de producción en el repo: Vercel aporta estas variables en el build. Los Client ID/Secret de OAuth de Google y GitHub se configuran en **Supabase Cloud → Authentication → Providers**, no en Vercel ni en `supabase/config.toml`.
- Los archivos locales de desarrollo (`supabase/config.toml`, `supabase/.env.local`, `.env.local`, etc.) están ignorados por Git y excluidos en `.vercelignore` para despliegues por CLI; nunca los subas a mano.
- Si faltan las variables legales obligatorias, la aplicación muestra un error al cargar y no arranca (no publica placeholders).
- Si más adelante cambias una variable, guarda y **redeplega** para que se recompile el bundle.

4. Pulsa **Deploy**. No se necesita Docker: Vercel ejecuta `npm ci` y `npm run build` con Node.
5. El repositorio ya incluye `vercel.json`, que aporta:
   - Rewrite SPA de todas las rutas a `/index.html` (necesario para `/sala/:code`, `/auth/callback` y páginas legales).
   - Cabeceras de seguridad (CSP, HSTS, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`).
   - Caché inmutable para `/assets/*` y caché con revalidación para `/cartas/webp/*`.

6. Opcional: añade tu dominio en **Vercel → Settings → Domains** y configura el DNS que indique Vercel (HTTPS es automático).

---

## Paso 5 — Comprobaciones tras el despliegue

- Abre `https://<tu-dominio>` y entra con Google y con GitHub.
- Crea una sala, copia el enlace de invitación, únete desde otra cuenta, añade un elemento, vota, revela, consulta estadísticas y acepta una estimación.
- Recarga directamente `/sala/<código>` y `/privacidad`: deben responder 200 (rewrite SPA).
- En la consola del navegador no debe haber errores de CSP ni 404 de cartas.
- Prueba las páginas legales: `/aviso-legal`, `/privacidad`, `/cookies` y `/terminos`.
- Prueba «Editar perfil», «Descargar mis datos» y «Eliminar mi cuenta» (con una cuenta de prueba).
- Si añadiste `VITE_CF_ANALYTICS_TOKEN`, comprueba en Network que se carga el beacon de Cloudflare y que las páginas legales mencionan la analítica.
- Si conectaste un dominio propio distinto del inicial, actualiza **Site URL** y **Redirect URLs** en Supabase y las URLs de callback en Google/GitHub.

---

## Operación, copias de seguridad y RGPD

- Mantén el proyecto Supabase en la **región UE**.
- Para producción, usa un plan con **backups automáticos** (Pro) y valora **PITR**; si no, programa un `pg_dump` cifrado fuera de Supabase y **prueba la restauración** periódicamente.
- Acepta y archiva el DPA de Supabase y Vercel; revisa sus subencargados.
- En Supabase Cloud revisa la configuración de API/Realtime: ninguna tabla pública debe estar publicada en Postgres Changes y conviene mantener desactivada la exposición automática de tablas nuevas (`auto_expose_new_tables`). Las migraciones conceden permisos explícitos y `supabase/tests/security_privileges.test.sql` verifica en local RLS, privilegios de `anon`/`authenticated` y funciones expuestas.
- La retención y los derechos de las personas usuarias están documentados en el `README.md` (sección 14). Al eliminar una cuenta se borran sus salas alojadas y, en salas ajenas, se elimina la membresía y los votos se conservan anonimizados.
- Cualquier cambio legal debe actualizar `VITE_LEGAL_LAST_UPDATED` y, si afecta a los términos, `VITE_LEGAL_TERMS_VERSION` (esto fuerza la reaceptación).

---

## Desarrollo local y CI (por qué ahí sí hay Docker)

- En desarrollo, `npm run dev` usa el Supabase local levantado con Docker (`npx supabase start`); las pruebas pgTAP (`npm run test:db`) también se ejecutan contra ese stack local. Consulta el `README.md` para el flujo completo.
- El workflow `.github/workflows/ci.yml` usa Supabase local con Docker únicamente para ejecutar las pruebas pgTAP en CI.
- **Producción no usa Docker**: Vercel compila la SPA con Node y Supabase Cloud presta base de datos, autenticación y Realtime.
- Para un cambio de esquema: crea una migración nueva en local (`npx supabase migration new <nombre>`), pruébala con `npm run test:db` y súbela a producción con `npx supabase db push`.

## Problemas frecuentes

- **La app no carga y muestra un error de configuración legal**: faltan variables `VITE_LEGAL_*` obligatorias en Vercel; añádelas y redeplega.
- **Error de redirección OAuth**: el callback del proveedor debe ser exactamente `https://<project-ref>.supabase.co/auth/v1/callback`, y Supabase debe tener `https://<tu-dominio>/auth/callback` en Redirect URLs.
- **404 al recargar rutas de la SPA**: confirma que estás usando `vercel.json` (o el rewrite equivalente) y que el despliegue es el último.
- **La CSP bloquea algún recurso**: las cabeceras están en `vercel.json` y `public/_headers`; mantén ambas sincronizadas si añades orígenes externos.
