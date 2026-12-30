# AGENTS.md

EstimaMus: planning poker en español. SPA (Vite 8 + React 19 + TS estricto + React Router 8) que habla directamente con Supabase (Auth OAuth, PostgreSQL/RLS/RPC, Realtime). No hay backend propio, Edge Functions ni Storage. Detalle amplio en `README.md`; guía de día a día en `docs/desarrollo.md`; despliegue en `docs/publicacion.md`.

## Comandos

- Usa **solo npm** (Node >= 22). Docker es necesario para Supabase local.
- Setup inicial: `npm ci && npm run setup` (copia plantillas sin sobrescribir), luego `npm run db:start && npm run db:reset`, pega `ANON_KEY` de `npm run db:env` en `.env.local` y `npm run dev`.
- Verificación completa sin Supabase: `npm run verify` (= `lint` → `typecheck` → `test:coverage` → `build`). CI ejecuta ese orden.
- Un test: `npx vitest run src/lib/scoring.test.ts`. Cobertura con umbrales por glob en `vite.config.ts`; si tocas esos módulos, mantén los umbrales.
- BD: `npm run db:verify` (= `db:reset` → `db:test` pgTAP → `db:types -- --check`). CI falla si los tipos generados no coinciden.
- E2E: `npm run build` (con env apuntando a Supabase local) y `npm run test:e2e`. Playwright sirve `dist/` con `vite preview` en `127.0.0.1:4173`, no recompila: **recompila antes de repetir el E2E**. Requiere `npx playwright install chromium` y Supabase local con `db:reset`. Credenciales en `e2e/helpers/auth.ts` (crea usuarios por API admin + `generateLink`/`verifyOtp`; email/contraseña está desactivado a propósito).

## Reglas de arquitectura

- El cliente **lee** tablas con TanStack Query (RLS) pero **nunca escribe tablas directamente**: todas las escrituras van por RPC `security definer`. El cliente solo usa la clave anon/publishable; jamás `service_role` en `VITE_*`.
- Estado servidor = TanStack Query; Zustand (`roomStore.ts`) solo para estado efímero (borrador de voto, presencia, conexión).
- Realtime de sala: un único canal privado `room:<roomId>` en `useRoomRealtime.ts` con Broadcast (`room_event`, `vote_cast`) y Presence. No se usa `postgres_changes`.
- Errores de negocio: SQL lanza `errcode = 'P0001'` con un token; se traduce en `src/lib/rpcErrors.ts` (`translateRpcError`) y nunca se muestra el mensaje crudo. `rpcErrors.test.ts` exige la lista completa de tokens: al añadir uno, actualiza ambos.
- UI y textos en **español**. Errores no controlados con `reportError` (`src/lib/errorReporting.ts`), sin datos personales en el contexto.
- `src/lib/decks.ts` es la fuente de verdad de los 4 mazos; `scripts/cartas/generar_cartas.py` genera las 46 WebP base y sus variantes responsivas (138 archivos) en `public/cartas/webp/` (versionadas).
- Cabeceras de seguridad/CSP deben coincidir en `vercel.json` y `public/_headers`; `securityHeaders.test.ts` lo verifica y exige una CSP sin orígenes locales.
- El script de tema es inline en `index.html` (`<script data-theme-init>`); mantén su lógica y claves sincronizadas con `src/features/appearance/appearance.ts`. Si cambias su contenido, recalcula el hash con `node scripts/theme-hash.mjs` y actualízalo en `vercel.json` y `public/_headers`.

## Base de datos y tipos

- Migraciones en `supabase/migrations/` (9 capas ordenadas). No edites una migración ya aplicada; crea otra con `npm run db:migration -- nombre`.
- RPC/helpers nuevos: `security definer` con `search_path = ''`, `revoke all`/`grant execute` explícitos en la misma migración, helpers internos en esquema `private`, y política RLS/Realtime si aplica. Añade test pgTAP en `supabase/tests/*.test.sql` (archivos autocontenidos con `plan(n)`/`finish()`/`rollback`).
- Tras cambiar el esquema: `npm run db:reset && npm run db:test`, regenera `src/lib/database.types.ts` con `npm run db:types` (no editar a mano; requiere Supabase local) y actualiza `README.md` si cambian RPC/tokens.
- `supabase/config.toml`, `supabase/.env.local` y `.env.local` están ignorados por git; los secretos OAuth locales van solo en `supabase/.env.local` (plantilla `supabase/.env.example`). La plantilla `config.example.toml` desactiva OAuth y email/contraseña.

## Convenciones y trampas

- TypeScript con `strict`, `noUncheckedIndexedAccess`, `erasableSyntaxOnly`, `verbatimModuleSyntax`, `noUnusedLocals/Parameters`. ESLint prohíbe `any` y exige `import type` inline.
- Sin jsdom ni Testing Library: la estrategia es extraer lógica pura a módulos `.ts` y probarla con Vitest (`environment: 'node'`). Los componentes se cubren con E2E Playwright (smoke + axe WCAG 2 A/AA). `src/components/ui/**` (shadcn) queda excluido de cobertura.
- `VITE_LEGAL_*` obligatorias (`ENTITY_TYPE`, `NAME`, `EMAIL`, `LAST_UPDATED`, `TERMS_VERSION`) se validan al cargar (`src/config/legal.ts`): si faltan, la app no arranca. `VITE_SITE_URL` activa canonical/OG/sitemap; sin ella el build omite URLs absolutas.
- Service worker PWA solo existe en `npm run build` (`devOptions.enabled: false`) y usa actualización `prompt`; para probarlo usa `build` + `preview`. `postbuild` genera `robots.txt`/`sitemap.xml`.
- El build de E2E en CI define las `VITE_LEGAL_*` y apunta `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY` a Supabase local.
