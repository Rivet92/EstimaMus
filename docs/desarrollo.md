# Guía de desarrollo de EstimaMus

Guía práctica para levantar el proyecto, cambiar el esquema, regenerar tipos y ejecutar todas las pruebas. El README principal describe la arquitectura, el modelo de datos y la publicación; esta guía es el «cómo se hace» del día a día.

## Requisitos

- **Node.js 22 o superior** y **npm** (el proyecto usa solo npm; no hay lockfile de pnpm/yarn).
- **Docker** en ejecución para Supabase local.
- La CLI de Supabase está como dependencia de desarrollo: usa `npx supabase …` (o una instalación global equivalente).
- Para el E2E: navegador Chromium de Playwright (`npx playwright install chromium`).
- Opcional, solo para regenerar cartas: Python 3 con `pip install -r scripts/cartas/requirements.txt` y `rsvg-convert` (`librsvg2-bin` en Debian/Ubuntu).

## Puesta en marcha rápida

```bash
npm ci
npm run setup      # crea supabase/config.toml, supabase/.env.local y .env.local si faltan (no sobrescribe)
npm run db:start
npm run db:reset   # aplica las 9 migraciones desde cero
npm run db:env     # muestra ANON_KEY/API_URL para copiarlos a .env.local
npm run dev
```

`.env.local` (o `.env`) está ignorado por git. Para desarrollo local necesitas como mínimo:

```dotenv
VITE_SUPABASE_URL=http://127.0.0.1:54321
VITE_SUPABASE_ANON_KEY=<ANON_KEY de `npx supabase status -o env`>
# Mínimo para que las páginas legales funcionen:
VITE_LEGAL_ENTITY_TYPE=individual
VITE_LEGAL_NAME=Nombre de ejemplo
VITE_LEGAL_EMAIL=privacidad@example.com
VITE_CONTACT_EMAIL=contacto@example.com
VITE_LEGAL_LAST_UPDATED=2026-12-29
VITE_LEGAL_TERMS_VERSION=2026-12-29.1
```

Opcionales: `VITE_SITE_URL` (canonical/OG/sitemap; en local `http://localhost:5173`), `VITE_CF_ANALYTICS_TOKEN`, `VITE_CONTACT_EMAIL` (email del pie; si falta usa `VITE_LEGAL_EMAIL`), `VITE_LEGAL_DEMO_MODE` (aviso de demo personal) y el resto de `VITE_LEGAL_*`.

Los secretos OAuth del Supabase local no van en `.env.local`: van en `supabase/.env.local` (ignorado por git; plantilla en `supabase/.env.example`). El CLI de Supabase los lee al resolver los `env(...)` de `supabase/config.toml`; nunca los escribas en archivos versionados.

### Servicios locales

| Servicio | URL / puerto |
|---|---|
| API REST / Auth | `http://127.0.0.1:54321` |
| PostgreSQL | `127.0.0.1:54322` (usuario `postgres`, contraseña `postgres`, base `postgres`) |
| Supabase Studio | `http://127.0.0.1:54323` |
| Mailpit | `http://127.0.0.1:54324` |
| App Vite | `http://localhost:5173` |
| Preview del build | `http://127.0.0.1:4173` (cuando se lanza `npm run preview`) |

`supabase/config.toml` está ignorado por git; la plantilla versionada es `supabase/config.example.toml`. En la plantilla el proveedor de email/contraseña está desactivado (la app solo admite Google/GitHub) y los OAuth sociales vienen deshabilitados para arrancar sin credenciales; si quieres probar OAuth en local, activa Google/GitHub en tu `config.toml` local y guarda sus credenciales en `supabase/.env.local` (plantilla `supabase/.env.example`; ver README §7.4). El E2E no necesita OAuth: crea usuarios con la API admin y canjea un enlace mágico con `verifyOtp`.

## Comandos habituales

| Comando | Qué hace |
|---|---|
| `npm run setup` | Crea `supabase/config.toml`, `supabase/.env.local` y `.env.local` desde sus plantillas si faltan. |
| `npm run db:start` / `db:stop` / `db:purge` | Arranca / para / purga (`--no-backup`) Supabase local. |
| `npm run db:reset` | Recrea la base local y aplica todas las migraciones. |
| `npm run db:env` | Muestra las credenciales locales (`API_URL`, `ANON_KEY`, `SERVICE_ROLE_KEY`…). |
| `npm run db:migration -- nombre` | Crea una migración nueva con timestamp. |
| `npm run db:types` / `db:types -- --check` | Regenera `src/lib/database.types.ts` / comprueba que está al día. |
| `npm run db:test` | Ejecuta los tests pgTAP (`supabase test db`). |
| `npm run db:verify` | `db:reset` + `db:test` + `db:types -- --check` (comprueba el esquema desde cero). |
| `npm run verify` | `lint` + `typecheck` + `test:coverage` + `build`. |
| `npm run dev` | Servidor de desarrollo Vite. |
| `npm run build` | `tsc -b && vite build`; el `postbuild` genera `dist/robots.txt` y, si `VITE_SITE_URL` es válida, `dist/sitemap.xml`. |
| `npm run preview` | Sirve `dist/` (necesario para probar la PWA/service worker; en `dev` el service worker está desactivado). |
| `npm run lint` | ESLint. |
| `npm run typecheck` | `tsc -b`. |
| `npm run test` | Vitest (lógica pura y helpers). |
| `npm run test:coverage` | Vitest + cobertura V8 con umbrales por glob; lo usa el CI. |
| `npm run test:db` | Tests pgTAP contra Supabase local (`supabase test db`). |
| `npm run test:e2e` | Playwright (smoke de dos usuarios + accesibilidad axe); requiere `dist/` construido y Supabase local. |
| `npm run generate:icons` | Regenera los iconos PWA en `public/icons/` y las monedas de marca `public/brand-coin-64.webp` y `public/brand-coin-128.webp` con `sharp`. |
| `npm run generate:og` | Regenera `public/og-image.png` recreando el hero de la portada con Playwright/Chromium. |
| `npm run generate:cards` | Regenera las 46 cartas WebP base y sus variantes responsivas con `scripts/cartas/generar_cartas.py` (requiere Python + `rsvg-convert`). |
| `npm run docs:screenshots` | Regenera las capturas de `docs/capturas/` con Playwright y `sharp` (requiere Supabase local y build previo). |

### Parar y limpiar Supabase local

```bash
npm run db:stop                    # para conservar el volumen local
npm run db:purge                   # purga el stack y sus volúmenes
npm run db:start && npm run db:reset
npm run db:env                     # credenciales locales (API_URL, ANON_KEY, SERVICE_ROLE_KEY…)
```

Los scripts son envoltorios de `supabase …`; si prefieres la CLI directamente, `npx supabase <comando>` equivale a los comandos anteriores.

## Migraciones y tipos TypeScript

Las migraciones viven en `supabase/migrations/` como **9 capas**:

| Archivo | Contenido |
|---|---|
| `20261229160000_extensiones_y_tablas.sql` | Extensiones, tablas, restricciones, índices (incluidos los de claves foráneas) y FKs. |
| `20261229160001_funciones_auxiliares.sql` | Helpers internos en el esquema `private` (permisos, validación de mazos, código de sala…). |
| `20261229160002_rpc_salas.sql` | RPC de salas y membresías (`create_room` con límite, `join_room`, `transfer_host`…). |
| `20261229160003_rpc_items.sql` | RPC de elementos y ciclo de ronda (límite de 200 elementos; posponer en `voting` descarta votos). |
| `20261229160004_rpc_votos.sql` | `cast_vote`, `get_round_votes` (máscara por ronda) y `get_item_rounds`. |
| `20261229160005_rpc_cuenta.sql` | Perfil (`get_my_profile`), términos, exportación y baja de cuenta. |
| `20261229160006_triggers.sql` | Perfil automático, `updated_at` y broadcasts `vote_cast`/`room_event` por trigger. |
| `20261229160007_rls_y_privilegios.sql` | RLS, permisos por columna y `revoke`/`grant` de tablas, esquema `private` y funciones. |
| `20261229160008_realtime.sql` | Políticas de `realtime.messages` (lectura y `presence`) y publicación sin tablas. |

Para un cambio de esquema:

1. Crea una migración nueva con timestamp posterior (no edites una ya aplicada en producción):
   ```bash
   npm run db:migration -- descripcion_corta
   ```
2. Añade el SQL (funciones `security definer` con `search_path = ''`; si creas una RPC, añade `revoke all … / grant execute … to authenticated` en la misma migración y nunca dejes helpers internos ejecutables en `public`; actualiza también las políticas RLS/Realtime si hacen falta).
3. Aplícala desde cero y ejecuta los tests pgTAP:
   ```bash
   npm run db:reset
   npm run db:test
   ```
4. Añade o actualiza el test pgTAP en `supabase/tests/*.test.sql`.
5. **Regenera los tipos TypeScript** con Supabase local levantado:
   ```bash
   npm run db:types      # escribe src/lib/database.types.ts (equivale a npx supabase gen types … > …)
   npm run db:types -- --check
   npm run typecheck
   ```
   `scripts/generate-types.mjs` ejecuta `supabase gen types typescript --local --schema public` y escribe el archivo. El archivo generado no se edita a mano. El CI ejecuta `npm run db:types -- --check`; si no coincide, el job `database` falla.
6. Actualiza `README.md` (tabla de RPC, tokens de error, seguridad) y `src/lib/rpcErrors.ts` si añades tokens de error.

Para hosted (sin Docker):

```bash
npx supabase gen types typescript --project-id <tu-project-ref> --schema public > src/lib/database.types.ts
# o, si ya hiciste `npx supabase link`:
npx supabase gen types typescript --linked --schema public > src/lib/database.types.ts
```

Tokens de error: se lanzan en SQL con `raise exception using errcode = 'P0001', message = 'TOKEN';` y se traducen en `src/lib/rpcErrors.ts`; nunca muestres el mensaje crudo de Postgres. Los tests de `rpcErrors` comprueban que la lista de tokens está completa.

## Pruebas

### Unitarias (Vitest, entorno node)

```bash
npm run test
npm run test:coverage
```

No hay jsdom ni Testing Library: la estrategia es extraer lógica pura a módulos `.ts` (`scoring`, `roomRealtimePolicy`, `voteCache`, `roomTransitions`, `roundHistory`, `roomMappers`…) y probarla. `vite.config.ts` contiene los umbrales de cobertura por glob.

### Base de datos (pgTAP)

Requieren Supabase local arrancado y migraciones aplicadas (`npm run db:reset`):

```bash
npm run db:test
```

Cada archivo en `supabase/tests/` es autocontenido (`begin; … select * from finish(); rollback;`), crea sus usuarios/salas de prueba e incluye su `select plan(n)`.

### E2E y accesibilidad (Playwright)

Requisitos:

```bash
npx playwright install chromium     # una vez; en CI: npx playwright install --with-deps chromium
npm run db:start && npm run db:reset
```

El E2E sirve el **build** con `vite preview` en `127.0.0.1:4173`, así que hay que compilar antes con las variables apuntando a Supabase local (con `.env.local` de desarrollo ya suele bastar):

```bash
npm run build
npm run test:e2e
```

- `e2e/smoke.spec.ts`: dos contextos de navegador (Ana y Bruno) recorren crear sala → entrar por `/sala/<código>` → añadir/iniciar elemento → votar → revelar → aceptar → abrir historial de rondas. La sesión se inyecta en `localStorage`; los usuarios se crean con la API admin y un enlace mágico canjeado con `verifyOtp` (no requiere OAuth ni email).
- `e2e/a11y.spec.ts`: auditoría axe (WCAG 2 A/AA) de páginas públicas y de la sala en estados vacío, votando, revelado y con historial.
- Si cambias código de la app, **recompila (`npm run build`) antes de repetir el E2E**; si no, el preview sirve el build anterior.
- Informe: `playwright-report/` (HTML, en CI se sube como artefacto si falla) y trazas en `test-results/`.
- Credenciales: `e2e/helpers/auth.ts` ejecuta `npx supabase status -o env`; puedes sobrescribirlas con `E2E_SUPABASE_URL`, `E2E_SUPABASE_ANON_KEY` y `E2E_SUPABASE_SERVICE_ROLE_KEY`.

### CI

`.github/workflows/ci.yml` tiene tres jobs: `app` (lint, typecheck, `test:coverage`, build), `database` (`db:start`, `db:reset`, `db:test`, `db:types -- --check`) y `e2e` (`db:start`, `db:reset`, build con variables locales, `test:e2e` y artefacto de reporte en fallo).

## PWA y SEO en desarrollo

- El service worker solo se genera en `npm run build`; en `npm run dev` está deshabilitado. Para probar instalación, offline o el aviso de nueva versión usa `npm run build && npm run preview`.
- Las actualizaciones usan modo `prompt`: al desplegar un build nuevo aparece un toast con «Recargar» (no se recarga a mitad de una votación).
- `VITE_SITE_URL` activa canonical, `og:url`, `og:image`, JSON-LD y `sitemap.xml`; sin ella el build funciona pero omite esas URLs absolutas y el sitemap.
- Iconos e imagen OG se generan con `npm run generate:icons` (requiere `sharp`) y `npm run generate:og` (requiere Chromium de Playwright, `npx playwright install chromium`); se versionan en `public/`.
- La landing no tiene prerender estático (decisión documentada en README §15): el HTML incluye metas sociales y JSON-LD, y Google renderiza la SPA.

### Tema y CSP

- El tema claro/oscuro se aplica antes del primer render con un script inline en `index.html` bajo `<script data-theme-init>`; ya no existe `public/theme-init.js`. Va dentro de `index.html`, que sí está en el precache de la PWA.
- Mantén sincronizados `THEME_STORAGE_KEY`, `LIGHT_THEME_COLOR` y `DARK_THEME_COLOR` del script inline con `src/features/appearance/appearance.ts`.
- La CSP autoriza ese script con un hash SHA-256 en `script-src`; el mismo hash debe figurar en `vercel.json` y `public/_headers`.
- Si cambias el contenido del script inline (aunque sea un espacio o un comentario), recalcula el hash y actualiza ambos archivos:

  ```bash
  node scripts/theme-hash.mjs
  ```

- Verifica con `npx vitest run src/config/securityHeaders.test.ts` (o `npm run verify`). El test extrae el script de `index.html`, calcula su SHA-256 y comprueba que coincide con la CSP de los dos archivos y que no se referencia `/theme-init.js`.

## Atajos de verificación

```bash
npm run verify      # lint + typecheck + test:coverage + build (sin Supabase)
npm run db:verify   # db:reset + db:test + db:types -- --check (purga la base local)
npm run test:e2e    # tras `npm run build`; requiere Supabase local
```

## Convenciones del proyecto

- Gestor de paquetes: **npm** exclusivamente.
- TypeScript estricto; ESLint prohíbe `any`. Imports de tipo con `import type`.
- La UI y los textos van en **español**.
- El cliente nunca escribe tablas directamente: todas las escrituras pasan por RPC `security definer`; `supabase.ts` solo usa la clave anon/publishable.
- Los errores de negocio se traducen con `translateRpcError`; no se muestran mensajes de Postgres/Supabase.
- No se añaden dependencias de UI/estado sin necesidad; el estado del servidor es TanStack Query y el efímero Zustand.
- Errores no controlados: usar `reportError` de `src/lib/errorReporting.ts` (sin datos personales en el contexto).

## Problemas frecuentes

| Síntoma | Causa / solución |
|---|---|
| `Falta la configuración de Supabase…` al abrir la app | Faltan `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY` en `.env.local`; reinicia `npm run dev`. |
| `supabase/config.toml` no existe | `npm run setup` (o `cp supabase/config.example.toml supabase/config.toml`). |
| `supabase start` falla al resolver `env(...)` de OAuth | Copia `supabase/.env.example` a `supabase/.env.local` y rellena las credenciales, o desactiva el proveedor en tu `supabase/config.toml` local. |
| Error de Docker al hacer `npm run db:start` | Arranca Docker y reintenta; si el stack quedó corrupto: `npm run db:purge && npm run db:start`. |
| El E2E falla con páginas vacías o variables mal apuntadas | El build se hizo con otras variables; `npm run build` de nuevo antes de `npm run test:e2e`. |
| El E2E falla con «No se pudo iniciar sesión… Email logins are disabled» | No debe ocurrir: el helper usa `generateLink` + `verifyOtp`. Si has cambiado el helper y usas contraseña, vuelve al enlace mágico (email está desactivado a propósito). |
| `playwright install` no encuentra navegador | Ejecuta `npx playwright install chromium`; en Linux CI usa `--with-deps`. |
| El CI falla en «Check generated database types» | Cambiaste el esquema sin regenerar: `npm run db:reset && npm run db:types`. |
| El service worker sirve una versión antigua | `npm run build` nuevo y acepta el toast «Recargar»; en local borra datos del sitio si estás probando el preview. |
| `npm run db:test` falla tras cambiar migraciones | Ejecuta `npm run db:reset` antes (o directamente `npm run db:verify`); los tests pgTAP asumen el esquema recién aplicado. |

## Dónde está cada cosa

- `src/features/room/`: sala (Realtime, mutaciones, queries, componentes de mesa y panel). Lógica pura extraída junto a los componentes: `roomRealtimePolicy.ts`, `voteCache.ts`, `roomTransitions.ts`, `roundHistory.ts`, `roomMappers.ts`.
- `src/lib/`: utilidades puras (mazos, puntuación, cartas, errores, formato, invitación, SEO meta, reporte de errores).
- `src/components/ui/`: componentes shadcn/ui (no se testean con cobertura).
- `supabase/migrations/` y `supabase/tests/`: esquema por capas y pgTAP.
- `e2e/`: Playwright (`smoke.spec.ts`, `a11y.spec.ts`, `helpers/auth.ts`).
- `scripts/`: generación de iconos PWA, imagen OG, `robots.txt`/`sitemap.xml`, tipos de BD, setup local y capturas para la documentación.
- `scripts/cartas/`: `generar_cartas.py` (arte de las cartas) y su `requirements.txt`.
- `docs/`: guías de desarrollo y publicación, y capturas en `docs/capturas/` (se regeneran con `npm run docs:screenshots` tras `npm run build` y con Supabase local).
