# EstimaMus

![EstimaMus: portada con baraja española y planning poker en español](docs/capturas/landing-claro.webp)

**EstimaMus** es un planning poker en español con **cuatro mazos de estimación** (uno por sala): **Fibonacci clásica**, **Fibonacci modificada**, **Potencias de dos** y **Tallas de camiseta**. Permite iniciar sesión con Google o GitHub, crear salas eligiendo mazo, invitar al equipo con un enlace, añadir **elementos**, votar a cartas ocultas, revelar las manos, consultar estadísticas y una sugerencia, aceptar una estimación final y conservar el historial de estimaciones en la sala.

La fuente de arte del proyecto es `scripts/cartas/generar_cartas.py`: genera las **45 cartas** de los cuatro mazos completos y el dorso común directamente como **46 WebP base de 480×720** y variantes responsivas de 384×576 (`-384.webp`) y 256×384 (`-256.webp`) en `public/cartas/webp/` (138 archivos en total).

Para publicar en producción sin Docker (Vercel + Supabase Cloud), consulta la guía [docs/publicacion.md](docs/publicacion.md).

Para el día a día (arrancar Supabase local, variables de entorno, migraciones, **regenerar los tipos TypeScript**, pruebas unitarias/pgTAP/E2E y problemas frecuentes), consulta la [guía de desarrollo](docs/desarrollo.md).

La interfaz incluye **tema claro, oscuro o sistema** y **cartas ilustradas o simplificadas** (número grande o icono en el centro), preferencias locales por dispositivo desde el menú de usuario con sesión o el botón «Apariencia» en páginas públicas.

**Publicado en:** [estimamus.jlerga.dev](https://estimamus.jlerga.dev)

## Capturas

| Tema claro | Tema oscuro |
|---|---|
| ![Portada en tema claro](docs/capturas/landing-claro.webp) | ![Portada en tema oscuro](docs/capturas/landing-oscuro.webp) |
| ![Sala votando en tema claro](docs/capturas/sala-votando-claro.webp) | ![Sala votando en tema oscuro](docs/capturas/sala-votando-oscuro.webp) |
| ![Sala revelada en tema claro](docs/capturas/sala-revelada-claro.webp) | ![Sala revelada en tema oscuro](docs/capturas/sala-revelada-oscuro.webp) |
| <img src="docs/capturas/sala-movil-claro.webp" width="260" alt="Sala en móvil, tema claro" /> | <img src="docs/capturas/sala-movil-oscuro.webp" width="260" alt="Sala en móvil, tema oscuro" /> |

Las capturas se regeneran con `npm run docs:screenshots` (requiere Supabase local y `npm run build` previo); se guardan en `docs/capturas/`.

---

## 1. Stack

- **Frontend**: Vite 8, React 19, TypeScript estricto (~6.0), React Router 8 en modo librería.
- **Estilos y UI**: Tailwind CSS 4 con `@tailwindcss/vite`, componentes reales de shadcn/ui (Radix UI), `lucide-react`, `sonner`.
- **Datos y formularios**: TanStack Query v5, Zustand v5, `react-hook-form` + `zod` + `@hookform/resolvers`.
- **Backend**: exclusivamente **Supabase** (Auth con OAuth social y PKCE, PostgreSQL 17, RLS, RPC `security definer`, Realtime con Broadcast y Presence en canal privado). No hay servidor Node/Express.
- **Cliente**: `@supabase/supabase-js` v2.
- **Utilidades y pruebas**: Vitest para lógica pura, pgTAP para RLS/RPC con Supabase local, GitHub Actions CI, ESLint plano, Supabase CLI como dependencia de desarrollo.
- **Tipografía**: Plus Jakarta Sans Variable vía Fontsource para toda la interfaz, solo subconjunto `latin`.
- **Apariencia**: tema claro/oscuro/sistema y cartas ilustradas/simplificadas con `localStorage` (`estimamus.theme`, `estimamus.cardStyle`); un script inline en `index.html` (autorizado por hash en la CSP) aplica el tema antes del primer render para evitar parpadeos.

---

## 2. Arquitectura y estructura

La aplicación es una **SPA** que habla directamente con Supabase usando la clave pública anon/publishable. Todo el estado del servidor se gestiona con **TanStack Query**; **Zustand** solo guarda estado efímero de cliente: borrador de carta (`voteDraft`), IDs de presencia en línea (`onlineUserIds`) y estado de conexión (`connectionStatus`).

```text
.
├── .github/workflows/ci.yml       # CI: lint, typecheck, test/coverage, build, pgTAP y E2E
├── docs/
│   ├── desarrollo.md              # Guía de desarrollo (comandos, migraciones, tipos, pruebas)
│   ├── publicacion.md             # Guía de publicación en Vercel + Supabase Cloud sin Docker
│   └── capturas/                  # Capturas del README (claro/oscuro, escritorio y móvil)
├── scripts/
│   ├── cartas/                    # generar_cartas.py y requirements.txt (arte de las cartas)
│   └── *.mjs                      # Iconos, OG, SEO, tipos, setup local y capturas
├── public/
│   ├── _headers                   # Cabeceras y caché para Netlify y compatibles
│   ├── favicon.png                # Favicon PNG 128×128 con la moneda de oros
│   ├── brand-coin-64.webp         # Moneda de oros 64×64 (WebP) para la marca en cabeceras
│   ├── brand-coin-128.webp        # Moneda de oros 128×128 (WebP) para pantallas de alta densidad
│   ├── favicon.ico                # Favicon ICO multirresolución (16, 32, 48 y 64 px)
│   └── cartas/webp/               # 138 WebP versionados: 46 base 480×720 + variantes 384 y 256
├── supabase/
│   ├── config.example.toml        # Plantilla versionada sin credenciales (OAuth desactivado por defecto)
│   ├── config.toml                # Configuración local (ignorada por git; copiar de la plantilla)
│   ├── .env.example               # Plantilla versionada de secretos OAuth locales para Supabase CLI
│   ├── .env.local                 # Secretos OAuth locales (ignorado por git; nunca versionar)
│   ├── migrations/                # 9 migraciones por capas (incluyen índices, Realtime, anfitrión, límites e historial)
│   └── tests/                     # Pruebas pgTAP (privacidad, Realtime, salas, helpers, mazos)
├── src/
│   ├── App.tsx                    # Rutas lazy con Suspense: /, /login, /auth/callback, /sala/:code, *
│   ├── main.tsx                   # StrictMode → AppearanceProvider → QueryClientProvider → AuthProvider → BrowserRouter → ErrorBoundary
│   ├── index.css                  # Tokens claro/oscuro, textura, palos --suit-*, cartas simples y fuentes latin
│   ├── components/
│   │   ├── AppHeader.tsx          # Cabecera común (marca + menú de usuario)
│   │   ├── Brand.tsx
│   │   ├── ErrorBoundary.tsx      # Fallback de errores de render en español
│   │   ├── ErrorState.tsx         # Panel de error reutilizable con reintento y vuelta
│   │   ├── GameCard.tsx           # Cara de carta: WebP ilustrado o vista simplificada
│   │   ├── LoadingScreen.tsx
│   │   └── ui/                    # Componentes shadcn/ui
│   ├── features/
│   │   ├── appearance/            # AppearanceProvider, AppearanceMenu, preferencias localStorage y helper de resolución
│   │   ├── auth/                  # AuthProvider, ProtectedRoute, LoginPage, AuthCallbackPage, UserMenu
│   │   ├── home/                  # LandingPage pública y HomePage
│   │   ├── rooms/                 # «Mis salas», crear sala, RoomCard, roomKeys
│   │   └── room/                  # Sala: unión, Realtime, presencia, panel, mesa y mano
│   │       ├── RoomPage.tsx       # join_room idempotente y estados de acceso
│   │       ├── RoomView.tsx       # Carga/error de sala, miembros y elementos
│   │       ├── components/        # RoomLive, RoomHeader, RoomItemsPanel, ItemForm, RoomTable,
│   │       │                      # MemberVoteCard, VoteStatsPanel, RevealedControls, VoteHand
│   │       │   ├── items/         # Secciones del panel: activo, pendientes, estimados
│   │       │   └── table/         # Mesa: estados vacíos, miembros, votación, revelado, tabla activa
│   │       ├── queries.ts         # useJoinRoom, useRoom, useRoomMembers (embed), useRoomItems, useActiveVotes
│   │       ├── mutations.ts       # Hooks RPC de elementos, voto optimista y ciclo de vida de sala
│   │       ├── useRoomRealtime.ts # Único canal privado room:<roomId> con cambios, broadcast y presencia
│   │       ├── roomBroadcast.ts   # Validación del payload del broadcast vote_cast
│   │       ├── roomPresence.ts    # Extracción pura de usuarios en línea
│   │       ├── roomStore.ts       # Zustand: borrador, presencia y conexión
│   │       ├── roomSync.ts        # getRoomSyncState: syncing | idle | active
│   │       ├── roomKeys.ts        # Query keys e invalidaciones de sala
│   │       ├── statsPresentation.ts # Helpers puros de presentación de estadísticas
│   │       └── types.ts           # RoomMember, RoundVote, VotesStatus
│   ├── lib/
│   │   ├── cards.ts               # Palos, valores, rutas, alt, temas y variables CSS
│   │   ├── decks.ts               # Fuente única de los 4 mazos, cartas, figuras, helpers y validación
│   │   ├── scoring.ts             # Estadísticas numéricas/ordinales, consenso y sugerencia (puras)
│   │   ├── roomCode.ts            # Alfabeto, longitud y normalización de códigos
│   │   ├── authRedirect.ts        # Destino interno seguro en sessionStorage
│   │   ├── rpcErrors.ts           # Tokens de error → mensajes en español
│   │   ├── rpc.ts                 # expectRpcData: desempaqueta respuestas RPC
│   │   ├── invite.ts              # URL de invitación y portapapeles
│   │   ├── format.ts              # Fecha/hora, decimal es-ES e iniciales
│   │   ├── simpleCard.ts          # Contenido puro de la carta simplificada (etiqueta o icono)
│   │   ├── queryClient.ts         # Opciones de TanStack Query y reintentos de red
│   │   ├── supabase.ts            # Cliente Supabase (PKCE, detectSessionInUrl: false)
│   │   ├── database.types.ts      # Tipos generados con Supabase CLI
│   │   └── types.ts               # Alias de filas, uniones de dominio y normalizeRole
│   └── pages/NotFoundPage.tsx     # 404 temática con cartas reales
├── .env.example                   # Plantilla pública de variables VITE_*
├── .env.local                     # Configuración local de Vite (ignorada por git)
├── .gitignore                     # Ignora .env*, supabase/config.toml, supabase/.env* y artefactos locales
├── .vercelignore                  # Excluye archivos locales y secretos en despliegues por CLI
├── index.html                     # Título «EstimaMus — Planning poker con baraja española» y favicon
├── package.json
├── vercel.json                    # Rewrites SPA, cabeceras de seguridad y caché para Vercel
└── vite.config.ts
```

Flujo de datos de la sala:

- `RoomLive` llama **una sola vez** a `useRoomRealtime` (canal privado `room:<roomId>` autorizado por RLS sobre `realtime.messages`) y **una sola vez** a `useActiveVotes`.
- El canal escucha los broadcasts `room_event` (cambios de sala, miembros y elementos con payload mínimo `roomId`, `scope` y `refreshVotes`), `vote_cast` y la presencia; agrupa invalidaciones con un debounce corto y al entrar en `SUBSCRIBED` invalida la sala completa. Ninguna tabla pública se publica en Postgres Changes: sus triggers emiten estos avisos con `realtime.send` al topic privado `room:<roomId>` y el cliente nunca envía broadcasts (la política `INSERT` de `realtime.messages` solo permite `presence`). El payload de `vote_cast` valida `roomId`, `itemId`, `round` y `userId`, nunca el valor del voto. Además, mientras el elemento activo está en `voting`, `useActiveVotes` refresca cada 10 s como respaldo por si se pierde un evento.
- `useActiveVotes` obtiene los votos con la RPC `get_round_votes`: devuelve el valor propio siempre, el de los demás solo en la ronda actual cuando el elemento está `revealed` y todo el historial cuando está `estimated`. La tabla `votes` no tiene `SELECT` para `authenticated`. Al revelar o cambiar de ronda, el evento `room_event` de `items` con `refreshVotes` invalida también los votos.
- `useCastVote` es la única mutación optimista: actualiza solo la fila propia, restaura y refresca si falla y confirma con la fila devuelta por la RPC; el resto de la sala se entera por el trigger de `votes` y, como respaldo, por el polling de la ronda. El resto de mutaciones invalida la sala y «Mis salas».

---

## 3. Modelo de datos y reglas

### Tablas

| Tabla | Resumen |
|---|---|
| `profiles` | Perfil (`id`, `display_name`, `avatar_url`, `created_at`, `updated_at`, `terms_version`, `terms_accepted_at`). Se crea por trigger al nacer un usuario en `auth.users`. Sin email. Otros miembros solo pueden leer `id`, `display_name` y `avatar_url`; los términos y fechas propios se obtienen con `get_my_profile()`. |
| `rooms` | Sala (`id`, `code` único de 8 caracteres, `name`, `deck_suit`, `deck` (`fibonacci`, `fibonacci_modified`, `powers_of_two`, `tshirt`), `host_id`, `active_item_id`, fechas). |
| `room_members` | Membresía (`room_id`, `user_id`, `role` `host`/`member`, `joined_at`; PK compuesta). |
| `items` | Elemento (`title`, `description`, `status`, `round`, `final_value text`, `estimated_by`, `estimated_at`, `created_by`…). `created_by` y `estimated_by` quedan `NULL` si la persona que los creó o estimó elimina su cuenta. |
| `votes` | Voto (`room_id`, `item_id`, `user_id`, `round`, `value`; único por `item_id`, `user_id`, `round`). `user_id` es `NULL` en votos anonimizados de cuentas eliminadas. `value` admite la unión de valores de los 4 mazos y los especiales `?`/`coffee`. |

- **Estados del elemento**: `pending` → `voting` → `revealed` → `estimated`, con vuelta a `pending` mediante `postpone_item` y nueva ronda desde `revealed`.
- **Un solo elemento activo por sala**: índice único parcial sobre `items(room_id)` para estados `voting`/`revealed`, reforzado por `rooms.active_item_id`.
- **Flujo de RPC**: `start_item` → `reveal_item` → `new_round` / `accept_estimate` / `postpone_item`.
- **Códigos de sala**: 8 caracteres del alfabeto `23456789ABCDEFGHJKMNPQRSTVWXYZ` (sin `0`, `1`, `I`, `L`, `O` ni `U`), generados en servidor.
- **Votos**: un voto por elemento, persona y ronda; se puede cambiar mientras el elemento está en `voting`. Los votos de rondas reveladas se conservan para el historial; si se pospone un elemento desde `voting`, los votos de esa ronda se descartan. No hay `SELECT` directo sobre `votes` para `authenticated`.
- **Votos ocultos**: la privacidad se impone en servidor en `get_round_votes`: el voto propio siempre es visible, el de los demás solo en la ronda actual cuando el elemento está `revealed` y todo el historial cuando está `estimated`. La UI sigue sin renderizar valores ajenos hasta revelar.
- **Mazos**: cada sala tiene un `deck` y su `deck_suit` visual. Para salas nuevas, `create_room` deriva el palo del mazo (`fibonacci`→`oros`, `fibonacci_modified`→`copas`, `powers_of_two`→`espadas`, `tshirt`→`bastos`). La base de datos exige que cada `deck` use su `deck_suit` correspondiente (`rooms_deck_suit_mapping_check`). Las tallas se guardan como claves minúsculas (`xs`…`xxxl`) y se muestran en mayúsculas (`XS`…`XXXL`).

| `deck` | Palo | Nombre | Valores de estimación | Especiales | Estadística |
|---|---|---|---|---|---|
| `fibonacci` | `oros` | Fibonacci clásica | `1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233` | `?`, `coffee` | numérica |
| `fibonacci_modified` | `copas` | Fibonacci modificada | `1, 2, 3, 5, 8, 13, 20, 40, 100` | `?`, `coffee` | numérica |
| `powers_of_two` | `espadas` | Potencias de dos | `1, 2, 4, 8, 16, 32, 64, 128, 256` | `?`, `coffee` | numérica |
| `tshirt` | `bastos` | Tallas de camiseta | `xs, s, m, l, xl, xxl, xxxl` | `?`, `coffee` | ordinal |

- **Estadísticas al revelar**: los especiales `?` («No lo sé») y `coffee` («Pausa para el café») se cuentan aparte y nunca entran en las métricas ni en el consenso.
  - **Mazos numéricos**: votos numéricos, media y mediana con un decimal en es-ES, mínimo, máximo y sugerencia con la carta más cercana a la mediana (en empate gana el valor menor). «Consenso unánime» solo si hay al menos un voto y todos los emitidos son cartas del mazo e iguales.
  - **Tallas (`tshirt`)**: votos de talla, distribución por talla (incluye ceros), moda (si hay empate se muestran las tallas), mediana ordinal (`medianRank` 1–7 y etiqueta como `S–M`), mínimo, máximo y sugerencia con la talla de rango más cercano a la mediana (en empate gana la talla menor). Sin media; el consenso exige al menos un voto y que todos sean la misma talla.

### RPC

Las RPC públicas son `security definer`, fijan `search_path = ''`, validan sesión, membresía/rol y estado, y revocan su ejecución a `public`, `anon` y `service_role`; solo `authenticated` puede ejecutarlas. Los helpers internos viven en el esquema `private`, no expuesto por la API, y solo los tres que usan las políticas RLS/Realtime tienen `EXECUTE` para `authenticated`.

| RPC | Quién | Qué hace |
|---|---|---|
| `create_room(p_name, p_deck)` | Autenticado | Crea la sala y la membresía `host`; valida el mazo (`INVALID_DECK` por defecto `fibonacci`), deriva su `deck_suit` y devuelve la sala. Máximo 10 salas por anfitrión en la última hora (`TOO_MANY_ROOMS`). |
| `join_room(p_code)` | Autenticado | Valida formato del código, une como `member` de forma idempotente, nunca degrada a `host`; `ROOM_NOT_FOUND` si no existe y `ROOM_FULL` si la sala ya tiene 50 miembros y la persona es nueva. |
| `create_item(p_room_id, p_title, p_description)` | Cualquier miembro | Crea un elemento `pending` con `round = 0`; máximo 200 elementos por sala (`ROOM_ITEM_LIMIT`). |
| `update_item(p_item_id, p_title, p_description)` | Anfitrión | Edita elementos `pending`, `voting` o `revealed` (no estimados), sin cambiar estado ni ronda. |
| `delete_item(p_item_id)` | Anfitrión | Borra elementos `pending`, `voting` o `revealed` (no estimados); si era el activo, libera la sala y elimina sus votos en cascada. |
| `start_item(p_item_id)` | Anfitrión | Pasa `pending` a `voting`, incrementa `round` y marca activo; `ROOM_BUSY` si ya hay activo. |
| `reveal_item(p_item_id)` | Anfitrión | Pasa `voting` a `revealed`; exige al menos un voto en la ronda (`NO_VOTES`). |
| `new_round(p_item_id)` | Anfitrión | Desde `revealed`, incrementa `round` y vuelve a `voting` con el mismo activo. |
| `postpone_item(p_item_id)` | Anfitrión | Desde `voting` o `revealed`, vuelve a `pending` y libera el activo. Si venía de `voting`, descarta los votos de esa ronda para que nunca se revelen después. |
| `accept_estimate(p_item_id, p_value)` | Anfitrión | Desde `revealed`, valida que `p_value` sea una carta de estimación del mazo de la sala (`INVALID_SCORE` si no), guarda `final_value text`, autor y fecha; pasa a `estimated` y libera el activo. |
| `cast_vote(p_item_id, p_value)` | Cualquier miembro | Upsert del voto propio en la ronda del elemento activo en `voting`; valida que `p_value` sea una carta o especial admitido por el mazo de la sala (`INVALID_VALUE`). |
| `get_round_votes(p_item_id, p_round)` | Cualquier miembro | Devuelve `(vote_id, user_id, value)` de la ronda; `value` es `NULL` para votos ajenos salvo en la ronda actual si el elemento está `revealed` o en cualquier ronda si está `estimated`; `user_id` es `NULL` en votos anonimizados. |
| `get_item_rounds(p_item_id)` | Cualquier miembro | Historial de todas las rondas de un elemento **estimado** (`INVALID_STATE` si no lo está): `(round, vote_id, user_id, value)` ordenado por ronda y fecha; `user_id` es `NULL` en votos anonimizados. |
| `get_my_rooms()` | Autenticado | Agregado de «Mis salas»: sala, `deck`, `deck_suit`, rol, fechas, `item_count`, `estimated_count` y última actividad, ordenado por actividad. |
| `get_my_profile()` | Autenticado | Devuelve el perfil propio completo (incluidos `terms_version` y `terms_accepted_at`); es la única vía para leer esos campos. |
| `leave_room(p_room_id)` | Miembro no anfitrión | Elimina su membresía y sus votos del elemento activo; el anfitrión recibe `HOST_CANNOT_LEAVE`. |
| `delete_room(p_room_id)` | Anfitrión | Borra la sala y en cascada miembros, elementos y votos. |
| `update_room(p_room_id, p_name, p_deck)` | Anfitrión | Edita nombre y mazo de la sala; el mazo solo puede cambiar si la sala aún no tiene elementos (`ROOM_HAS_ITEMS`). |
| `remove_member(p_room_id, p_user_id)` | Anfitrión | Expulsa a otro miembro y borra sus votos del elemento activo; no permite expulsarse a sí mismo. |
| `transfer_host(p_room_id, p_new_host_id)` | Anfitrión | Cede el rol de anfitrión a otro miembro: actualiza `rooms.host_id` y los roles de `room_members`; errores `CANNOT_TRANSFER_TO_SELF` y `MEMBER_NOT_FOUND`. |
| `export_my_data()` | Autenticado | JSON con el perfil propio (incluido email propio), las salas donde es miembro actualmente, sus miembros (solo `display_name` y rol), todos los elementos de esas salas y los votos visibles (propios siempre; ajenos solo cuando la RLS los mostraría), sin UUIDs, códigos de invitación, emails/avatares/términos de terceros ni votos ajenos no visibles. |
| `delete_my_account()` | Autenticado | Si es anfitrión de alguna sala con más miembros devuelve `HOSTED_ROOMS_REMAIN`; si no, elimina sus salas alojadas en solitario y su cuenta. En salas ajenas borra membresías, anonimiza sus votos (`user_id = NULL`) y deja `created_by`/`estimated_by` a `NULL`. |
| `update_my_profile(p_display_name)` | Autenticado | Actualiza el nombre visible propio (1–80 caracteres, sin caracteres de control); `INVALID_DISPLAY_NAME`. |
| `accept_terms(p_version)` | Autenticado | Guarda la versión aceptada de los términos y su fecha en el perfil; `INVALID_TERMS_VERSION`. |

### Tokens de error

Los errores de negocio usan tokens estables como mensaje (`ERRCODE P0001`) que el frontend traduce en `src/lib/rpcErrors.ts`; nunca se muestran mensajes crudos de Postgres/Supabase.

`NOT_AUTHENTICATED`, `INVALID_NAME`, `INVALID_SUIT`, `INVALID_DECK`, `CODE_GENERATION_FAILED`, `ROOM_NOT_FOUND`, `NOT_MEMBER`, `NOT_HOST`, `ITEM_NOT_FOUND`, `ITEM_NOT_PENDING`, `INVALID_TITLE`, `INVALID_DESCRIPTION`, `ROOM_BUSY`, `INVALID_STATE`, `NO_VOTES`, `INVALID_SCORE`, `INVALID_VALUE`, `ROOM_FULL`, `HOST_CANNOT_LEAVE`, `CANNOT_TRANSFER_TO_SELF`, `HOSTED_ROOMS_REMAIN`, `TOO_MANY_ROOMS`, `MEMBER_NOT_FOUND`, `CANNOT_REMOVE_SELF`, `ROOM_HAS_ITEMS`, `ROOM_ITEM_LIMIT`, `INVALID_DISPLAY_NAME`, `INVALID_TERMS_VERSION`, `PROFILE_NOT_FOUND`, `USER_NOT_FOUND`.

---

## 4. Seguridad

- RLS activado en todas las tablas públicas. Para `authenticated` solo existen políticas de `SELECT` y permisos de lectura restringidos por columna:
  - `profiles`: el propio perfil o perfiles de personas con las que se comparte alguna sala (`private.shares_room_with`); `authenticated` solo puede leer `id`, `display_name` y `avatar_url`. `terms_version`, `terms_accepted_at` y las fechas solo se obtienen mediante `get_my_profile()`.
  - `rooms`, `room_members`, `items`: miembros de la sala mediante `private.is_room_member(room_id)`.
  - `votes`: sin `SELECT` directo para `authenticated`; sus valores solo salen por `get_round_votes`/`get_item_rounds` (enmascarados por ronda) y por `export_my_data`.
- `realtime.messages` tiene RLS con políticas por topic `room:<uuid>` validadas con `private.is_room_topic_member`; `SELECT` solo cubre `broadcast`/`presence` e `INSERT` solo permite `presence`. El canal es privado (`private: true`), la presencia solo transporta `user_id` y el cliente no puede emitir broadcasts.
- Ninguna tabla pública está en la publicación `supabase_realtime` (Postgres Changes no aplica RLS a `DELETE`). Los cambios se notifican con broadcasts mínimos `room_event`/`vote_cast` emitidos por triggers del servidor con `realtime.send`; los datos se recargan siempre bajo RLS.
- Sin DML directo para `anon` ni `authenticated`: se revocan permisos de escritura y solo se concede `SELECT` a `authenticated` (columnas públicas de `profiles` y tablas permitidas). Todas las escrituras pasan por RPC `security definer` con `search_path = ''` y objetos cualificados. Los helpers internos viven en el esquema `private`, no expuesto por la API; solo `is_room_member`, `shares_room_with` e `is_room_topic_member` tienen `EXECUTE` para `authenticated` porque las políticas los invocan.
- `rooms.active_item_id` solo se modifica dentro de las RPC; el cliente nunca escribe tablas.
- Las transiciones de estado bloquean la fila de la sala (`FOR UPDATE`) y `cast_vote` usa `FOR SHARE` para serializar votos frente a revelado.
- `auto_expose_new_tables` se fija a `false` en la configuración local/plantilla; las migraciones conceden permisos explícitos y un test pgTAP global comprueba RLS, ausencia de privilegios de `anon`, escritura denegada y funciones internas no expuestas.
- El cliente usa únicamente `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`. La clave anon/publishable es **pública por diseño**; nunca se usa `service_role` ni claves secretas en el navegador.
- OAuth social únicamente (Google y GitHub), sin email/contraseña ni registro propio. El flujo usa PKCE y `detectSessionInUrl: false`; el callback canjea el código una sola vez, valida destinos internos contra open redirects y limpia la caché de TanStack Query al cerrar sesión.
- `supabase/config.toml` está ignorado por git; la plantilla `supabase/config.example.toml` no contiene credenciales y deja Google/GitHub desactivados con referencias `env(...)`. Los secretos OAuth locales van en `supabase/.env.local` (ignorado por git; plantilla en `supabase/.env.example`), nunca en el repositorio.
- El frontend incluye cabeceras de seguridad (CSP, HSTS, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, `frame-ancestors 'none'`) en `public/_headers` y `vercel.json`, y caché inmutable para assets con hash.

---

## 5. Requisitos previos

- **Node.js** actual con **npm** (proyecto con `package-lock.json`).
- **Docker** en ejecución y **Supabase CLI** para el entorno local (el proyecto la incluye como dependencia de desarrollo; también puedes usar una instalación global).
- Para probar el login social: una app OAuth de **Google Cloud** y otra de **GitHub** (ver sección 7).
- Opcional: navegador con dos perfiles/ventanas privadas para el checklist de dos usuarios.

---

## 6. Puesta en marcha

### 6.1. Con Supabase local

1. Instala dependencias:

   ```bash
   npm install
   ```

2. Crea la configuración local de Supabase a partir de la plantilla (sin credenciales) y arranca Supabase local aplicando la migración desde cero:

   ```bash
   cp supabase/config.example.toml supabase/config.toml
   npx supabase start
   npx supabase db reset
   ```

   `supabase/config.toml` está ignorado por `.gitignore`: es tu configuración local. Puedes copiar además `supabase/.env.example` a `supabase/.env.local` si vas a probar OAuth local.

   Las 9 migraciones de `supabase/migrations/` (de `20261229160000_extensiones_y_tablas.sql` a `20261229160008_realtime.sql`) se aplican en orden de nombre y cubren: extensiones y tablas con sus restricciones e índices (incluidos los índices de claves foráneas de borrados), helpers internos en `private`, RPC de salas (con límite de creación y traspaso de anfitrión), items (límite de 200 por sala y descarte de votos al posponer en votación), votos, cuenta (con `get_my_profile`, exportación y protección de salas compartidas), triggers (perfil automático, `updated_at` y broadcasts `vote_cast`/`room_event`), RLS con permisos por columna y Realtime (políticas y publicación vacía). El seed está desactivado. Si tienes la CLI de Supabase instalada globalmente, puedes escribir `supabase` en lugar de `npx supabase`. Si ya tenías una base local con las migraciones antiguas, `db reset` la recrea desde cero.

3. Obtén la URL y la clave anon/publishable:

   ```bash
   npx supabase status
   ```

   Puertos locales habituales:

   | Servicio | Puerto |
   |---|---|
   | API REST / Auth | `54321` |
   | PostgreSQL | `54322` |
   | Supabase Studio | `54323` |
   | Mailpit (correo local) | `54324` |
   | Shadow DB de migraciones | `54320` |

4. Copia la plantilla de entorno y rellena los valores públicos:

   ```bash
   cp .env.example .env.local
   ```

   ```dotenv
   VITE_SUPABASE_URL=http://127.0.0.1:54321
   VITE_SUPABASE_ANON_KEY=<anon o publishable key de supabase status>
   ```

   `.env.local` (o `.env`) está ignorado por `.gitignore`: **nunca lo versiones**.

5. Arranca Vite y abre `http://localhost:5173`:

   ```bash
   npm run dev
   ```

6. **OAuth en local**: el callback de Supabase local es `http://127.0.0.1:54321/auth/v1/callback`. Los proveedores están deshabilitados por defecto en la plantilla para que el entorno arranque sin credenciales; para probar el login social, activa Google y GitHub y guarda sus credenciales en `supabase/.env.local` siguiendo la sección 7.4.

### 6.2. Con un proyecto Supabase hosted

1. Crea un proyecto en Supabase y vincula el repositorio:

   ```bash
   npx supabase link --project-ref <tu-project-ref>
   npx supabase db push
   ```

   También puedes aplicar manualmente las migraciones desde el SQL Editor, ejecutando los archivos de `supabase/migrations/` en orden alfabético (`20261229160000_extensiones_y_tablas.sql` primero y `20261229160008_realtime.sql` al final). Están pensadas para aplicarse desde cero en un proyecto nuevo (no las apliques sobre una base que ya tenga las tablas antiguas).

2. Define en tu proveedor de despliegue o en `.env.local`:

   ```dotenv
   VITE_SUPABASE_URL=https://<tu-project-ref>.supabase.co
   VITE_SUPABASE_ANON_KEY=<tu anon/publishable key>
   ```

3. Tipos TypeScript (opcional si cambias el esquema). Desde local:

   ```bash
   npx supabase gen types typescript --local --schema public > src/lib/database.types.ts
   ```

   Desde un proyecto hosted vinculado:

   ```bash
   npx supabase gen types typescript --project-id <tu-project-ref> --schema public > src/lib/database.types.ts
   # o, si ya hiciste `supabase link`:
   npx supabase gen types typescript --linked --schema public > src/lib/database.types.ts
   ```

   El archivo generado no se edita a mano. El CI comprueba que `src/lib/database.types.ts` coincide con el esquema local; si cambias el esquema, regenera los tipos con el comando anterior y ejecuta `npm run typecheck`.

---

## 7. Configuración externa de OAuth (Google y GitHub)

Hay **dos callbacks distintos** que deben quedar bien configurados:

- **Callback de Supabase Auth** (lo usan los proveedores):  
  local `http://127.0.0.1:54321/auth/v1/callback`  
  hosted `https://<tu-project-ref>.supabase.co/auth/v1/callback`
- **Callback de la aplicación** (lo usa la SPA siempre, sin query string):  
  local `http://localhost:5173/auth/callback`  
  hosted `https://<tu-dominio>/auth/callback`

### 7.1. Google Cloud

1. En Google Cloud Console crea o selecciona un proyecto y configura la pantalla de consentimiento OAuth.
2. Crea un **ID de cliente OAuth** de tipo **Aplicación web**.
3. En **URI de redireccionamiento autorizados** añade:
   - local: `http://127.0.0.1:54321/auth/v1/callback`
   - hosted: `https://<tu-project-ref>.supabase.co/auth/v1/callback`
4. Guarda el **Client ID** y el **Client Secret**.

### 7.2. GitHub

1. En GitHub: **Settings → Developer settings → OAuth Apps → New OAuth App**.
2. **Homepage URL**: `http://localhost:5173` en local (o la URL de producción).
3. **Authorization callback URL**:
   - local: `http://127.0.0.1:54321/auth/v1/callback`
   - hosted: `https://<tu-project-ref>.supabase.co/auth/v1/callback`
4. Registra la app y guarda el **Client ID** y el **Client Secret** (genera un secret nuevo si es necesario).

### 7.3. Supabase Dashboard (hosted o Studio local)

1. **Authentication → Sign In / Providers**: activa **Google** y **GitHub** e introduce su Client ID y Client Secret.
2. **Authentication → URL Configuration**:
   - **Site URL**: `http://localhost:5173` en local; la URL de producción en hosted.
   - **Redirect URLs** permitidas: incluye **`http://localhost:5173/auth/callback`** y, en producción, **`https://<tu-dominio>/auth/callback`**. Si accedes en local por `127.0.0.1:5173`, añade también `http://127.0.0.1:5173/auth/callback`.
3. La aplicación siempre redirige a `${window.location.origin}/auth/callback` exactamente, sin query string.

### 7.4. Supabase local con proveedores sociales

Los proveedores están deshabilitados por defecto en `supabase/config.example.toml` para que el entorno local arranque sin credenciales. Para probarlos en local:

1. Usa las credenciales de tus apps OAuth cuyo callback autorizado es `http://127.0.0.1:54321/auth/v1/callback`.
2. Crea `supabase/.env.local` a partir de `supabase/.env.example` (está ignorado por git) y rellena:
   ```dotenv
   SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID=...
   SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET=...
   SUPABASE_AUTH_EXTERNAL_GITHUB_CLIENT_ID=...
   SUPABASE_AUTH_EXTERNAL_GITHUB_SECRET=...
   ```
   Supabase CLI 3.8 lee `supabase/.env.local` automáticamente y resuelve las referencias `env(...)` de `supabase/config.toml`.
3. En tu `supabase/config.toml` local (ignorado por git), activa los proveedores y deja las referencias a esas variables:
   - `[auth.external.google]`: `enabled = true`, `client_id = "env(SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID)"`, `secret = "env(SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET)"` y, para desarrollo local, `skip_nonce_check = true`.
   - `[auth.external.github]`: `enabled = true`, `client_id = "env(SUPABASE_AUTH_EXTERNAL_GITHUB_CLIENT_ID)"`, `secret = "env(SUPABASE_AUTH_EXTERNAL_GITHUB_SECRET)"`.
   - Mantén `redirect_uri = "http://127.0.0.1:54321/auth/v1/callback"`.
4. Reinicia el stack local (`npx supabase stop && npx supabase start`) si cambias la configuración.
5. No guardes Client Secret ni valores reales en archivos versionados: solo en `supabase/.env.local` (o variables de entorno de tu shell), y nunca en `.env.example` ni en `supabase/config.example.toml`.

> Recuerda: si pruebas en local con `http://localhost:5173`, la URL de callback de la app que debes permitir en Supabase es `http://localhost:5173/auth/callback` (y la equivalente si usas `127.0.0.1`).

---

## 8. Variables de entorno

| Variable | Dónde se obtiene | Notas |
|---|---|---|
| `VITE_SUPABASE_URL` | `supabase status` en local; Supabase Dashboard → Project Settings → API en hosted. | Pública; solo variables con prefijo `VITE_` llegan al cliente. |
| `VITE_SUPABASE_ANON_KEY` | `supabase status` (anon/publishable key) o Dashboard → API. | Pública por diseño; **nunca** uses `service_role` en el cliente. |
| `VITE_LEGAL_ENTITY_TYPE` | Fijo: `individual` o `company`. | Titular de las páginas legales: persona física o empresa. |
| `VITE_LEGAL_NAME` | Datos del titular. | Nombre y apellidos o razón social. |
| `VITE_LEGAL_TAX_ID` | Opcional. | NIF/DNI/NIE (persona física) o CIF (empresa); si falta no se muestra. |
| `VITE_LEGAL_ADDRESS` | Opcional. | Domicilio completo; si falta no se muestra. |
| `VITE_LEGAL_EMAIL` | Datos del titular. | Email de contacto y para ejercer derechos. |
| `VITE_CONTACT_EMAIL` | Opcional. | Email público de contacto del pie; si falta se usa `VITE_LEGAL_EMAIL`. |
| `VITE_LEGAL_PHONE` | Opcional. | Teléfono de contacto; si falta no se muestra. |
| `VITE_LEGAL_REGISTRY_DATA` | Opcional. | Datos de inscripción registral (solo se muestran en `company`). |
| `VITE_LEGAL_LAST_UPDATED` | Fecha ISO `YYYY-MM-DD`. | Última revisión de los textos legales. |
| `VITE_LEGAL_TERMS_VERSION` | Versión (`^[A-Za-z0-9][A-Za-z0-9._-]{0,39}$`). | Versión vigente de los términos; cambiarla fuerza la reaceptación. |
| `VITE_LEGAL_DEMO_MODE` | Opcional (`true`/`false`, por defecto `false`). | Si es `true`, el aviso legal y los términos advierten de que la instancia es una demo personal y recomiendan autoalojarla para producción. |
| `VITE_CF_ANALYTICS_TOKEN` | Opcional (Cloudflare Web Analytics). | Vacío desactiva la analítica; si se define, carga el beacon sin cookies y las páginas legales lo mencionan. |
| `VITE_SITE_URL` | URL pública canónica (sin barra final), p. ej. `https://estimamus.app`. | Opcional en local; recomendada en producción. Se usa en el build para `canonical`, Open Graph/Twitter absolutos, JSON-LD, `robots.txt` y `sitemap.xml`. Si falta, no se genera sitemap ni URLs absolutas. |

`.env.example` contiene únicamente valores públicos de ejemplo y no incluye secretos. `.env`, `.env.local` y variantes están ignorados por `.gitignore`.

### 8.1. Secretos locales de Supabase CLI (solo desarrollo)

Los secretos OAuth de Google/GitHub para el Supabase **local** no van en `.env.local` de Vite ni en Vercel: van en `supabase/.env.local` (ignorado por git, plantilla en `supabase/.env.example`). Supabase CLI los lee y sustituye los `env(...)` de `supabase/config.toml`.

En **producción** no se usa `supabase/config.toml` ni `supabase/.env.local`: los Client ID/Secret OAuth se configuran en el dashboard de Supabase Cloud (Authentication → Providers) y el build de Vercel solo necesita las variables públicas `VITE_*` de la tabla superior. No hace falta crear un `.env` de producción en el repo; si quieres compilar en local con valores de producción, usa `.env.production.local` (ignorado por git) o pasa las variables por el entorno. `.vercelignore` excluye además archivos locales y secretos en despliegues por CLI.

---

## 9. Scripts de npm

| Script | Qué hace |
|---|---|
| `npm run dev` | Inicia el servidor de desarrollo de Vite. |
| `npm run build` | Ejecuta `tsc -b` y genera la compilación de producción en `dist/`. |
| `npm run preview` | Sirve `dist/` en local para previsualizar la compilación. |
| `npm run lint` | Ejecuta ESLint sobre el repositorio. |
| `npm run typecheck` | Comprueba TypeScript en modo estricto (`tsc -b`). |
| `npm run test` | Ejecuta las pruebas unitarias con Vitest (`vitest run`). |
| `npm run test:coverage` | Ejecuta Vitest con cobertura V8 y umbrales sobre los módulos puros (`src/lib`, política Realtime, caché de votos, mapeos, filtros de «Mis salas»). Es lo que usa el CI. |
| `npm run setup` | Crea `supabase/config.toml`, `supabase/.env.local` y `.env.local` desde sus plantillas si no existen. |
| `npm run db:start` / `npm run db:stop` / `npm run db:purge` | Arranca, para o purga (`--no-backup`) Supabase local. |
| `npm run db:reset` | Recrea la base local y aplica todas las migraciones. |
| `npm run db:env` | Muestra las credenciales locales (`API_URL`, `ANON_KEY`, `SERVICE_ROLE_KEY`…). |
| `npm run db:migration -- <nombre>` | Crea una migración nueva con timestamp. |
| `npm run db:types` | Regenera `src/lib/database.types.ts` desde Supabase local; `-- --check` comprueba sin escribir. |
| `npm run db:test` | Ejecuta los tests pgTAP contra Supabase local (alias de `test:db`). |
| `npm run test:db` | Ejecuta las pruebas pgTAP contra Supabase local (`supabase test db`); requiere el stack local iniciado. |
| `npm run db:verify` | `db:reset` + `db:test` + `db:types -- --check`. |
| `npm run verify` | `lint` + `typecheck` + `test:coverage` + `build`. |
| `npm run generate:icons` / `npm run generate:og` | Regeneran los iconos de la PWA en `public/icons/` y la moneda de marca (`brand-coin-64.webp`/`brand-coin-128.webp`) con `sharp`, y la imagen Open Graph `public/og-image.png` recreando el hero de la portada (con Playwright/Chromium); ya versionados, solo si cambia la marca o la portada. |
| `npm run postbuild` | Lo ejecuta `npm run build`: genera `dist/robots.txt` y, si `VITE_SITE_URL` está definida, `dist/sitemap.xml`. |
| `npm run generate:cards` | Regenera las 46 cartas WebP base y sus variantes responsivas con `scripts/cartas/generar_cartas.py` (requiere Python, `scripts/cartas/requirements.txt` y `rsvg-convert`). |
| `npm run docs:screenshots` | Regenera las capturas de `docs/capturas/` con Playwright y `sharp` (requiere Supabase local y `npm run build` previo). |
| `npm run test:e2e` | Ejecuta el smoke E2E con Playwright (`playwright test`). Requiere Supabase local arrancado y un `npm run build` previo con `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY` apuntando a local; el test crea usuarios de prueba, inyecta su sesión y recorre crear sala → invitar → votar → revelar → aceptar con dos contextos. |

---

## 10. Baraja, mazos y regeneración de cartas

- La única fuente de arte es `scripts/cartas/generar_cartas.py`. Genera las **45 cartas** de los cuatro mazos y el **dorso común**:
  - Oros · Fibonacci clásica: 1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233.
  - Copas · Fibonacci modificada: 1, 2, 3, 5, 8, 13, 20, 40, 100.
  - Espadas · Potencias de dos: 1, 2, 4, 8, 16, 32, 64, 128, 256.
  - Bastos · Tallas de camiseta: XS, S, M, L, XL, XXL, XXXL.
  - Las 8 cartas especiales (`?` y pausa para el café) de los cuatro palos.
  - El dorso común `dorso_comun.webp`, verde, simétrico (180°), sin palo ni texto.
- Todas las cartas tienen un **único índice arriba a la izquierda** (emblema del palo + valor ampliado), sin índice inferior derecho ni invertido. Las tallas de Bastos son **figuras de corte** (`XS` Sota, `S` Caballo, `M` Reina, `L` Rey, `XL` Emperador, `XXL` Emperatriz, `XXXL` Gran Monarca), no camisetas.
- Se regenera con `npm run generate:cards` (o `python3 scripts/cartas/generar_cartas.py`; requiere Python 3 con las versiones de `scripts/cartas/requirements.txt`: `pip install -r scripts/cartas/requirements.txt`, y `rsvg-convert` de librsvg, paquete `librsvg2-bin` en Debian/Ubuntu). Renderiza cada carta a 900×1350 en memoria, aplica el efecto de papel envejecido y escribe directamente los 46 WebP base de 480×720 y sus variantes de 384×576 y 256×384 en `public/cartas/webp/`; no deja PNG, temporales ni hojas de contacto.
- `public/cartas/webp/` es la única salida del generador: contiene los 138 WebP en RGBA con alfa (46 archivos base + 92 variantes responsivas usadas por `srcset`). Cualquier cambio en las cartas se hace editando `generar_cartas.py` y volviendo a ejecutarlo.
- Nombres de archivo: numéricas `<palo>_<valor con 3 dígitos>.webp` (`copas_020.webp`, `espadas_256.webp`); tallas `<palo>_<clave minúscula>.webp` (`bastos_xs.webp`…`bastos_xxxl.webp`); especiales `<palo>_interrogante.webp` y `<palo>_pausa_cafe.webp`; dorso `dorso_comun.webp`. Las variantes añaden el sufijo de ancho antes de la extensión (`oros_013-384.webp`, `oros_013-256.webp`).
- Pesos medidos de la versión base 480×720 (todas las cartas del mazo + dorso), muy por debajo del presupuesto de ~1,5 MB por mano:

  | Mazo | Cartas + dorso | Peso |
  |---|---|---|
  | Oros | 14 + dorso | 524 328 bytes (~512,0 KiB) |
  | Copas | 11 + dorso | 368 306 bytes (~359,7 KiB) |
  | Espadas | 11 + dorso | 383 306 bytes (~374,3 KiB) |
  | Bastos | 9 + dorso | 364 686 bytes (~356,1 KiB) |

- Las cartas se renderizan con proporción 2:3, `width=480`, `height=720` y texto alternativo descriptivo (por ejemplo «Carta 20 de copas: Caballo», «Carta 256 de espadas: Emperador», «Carta XS de bastos: camiseta talla XS», «Carta ? de copas», «Dorso de carta»).

---

## 11. Despliegue

> Para una guía paso a paso de publicación en Vercel con Supabase Cloud **sin Docker**, consulta [docs/publicacion.md](docs/publicacion.md).

1. Genera la build:

   ```bash
   npm run build
   ```

   El resultado queda en `dist/`. Define las variables públicas `VITE_*` (como mínimo `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` y las legales obligatorias) en el proveedor de despliegue antes de compilar; los secretos OAuth van en Supabase Cloud, no en Vercel. No hace falta un `.env` de producción versionado.

2. **Fallback SPA obligatorio**: la aplicación usa rutas como `/sala/:code` y `/auth/callback`. El servidor debe servir `index.html` para cualquier ruta que no sea un archivo estático; si no, al recargar esas rutas obtendrás 404. Ejemplos:

   **Netlify** — `public/_redirects`:

   ```text
   /*  /index.html  200
   ```

   **Vercel**: ya está incluido `vercel.json` con el rewrite SPA, las cabeceras de seguridad y la caché de `/assets` y `/cartas/webp`.

   **Nginx**:

   ```nginx
   location / {
     try_files $uri $uri/ /index.html;
   }

   location /assets/ {
     add_header Cache-Control "public, max-age=31536000, immutable";
     try_files $uri =404;
   }

   location /cartas/webp/ {
     add_header Cache-Control "public, max-age=31536000, immutable";
     try_files $uri =404;
   }
   ```

3. **Cabeceras de seguridad y CSP**:
   - `public/_headers` (Netlify y compatibles, se copia a `dist/_headers`) y `vercel.json` aplican `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `X-Frame-Options: DENY`, `Permissions-Policy` restrictiva, HSTS y una `Content-Security-Policy` que permite la SPA (`default-src 'self'`, `style-src 'self' 'unsafe-inline'` por los atributos `style` de Radix/Tailwind, `img-src 'self' data: https:` para avatares OAuth, `font-src 'self'`, `script-src 'self' 'sha256-…' https://static.cloudflareinsights.com` —el hash autoriza el script inline del tema— y `connect-src ... https://cloudflareinsights.com` para la analítica opcional de Cloudflare). Si cambias el script del tema, recalcula el hash con `node scripts/theme-hash.mjs` y actualízalo en ambos archivos (ver `docs/desarrollo.md`, «Tema y CSP»).
   - La CSP de ejemplo incluye en `connect-src` los orígenes locales de Supabase (`127.0.0.1`/`localhost`); en producción conviene restringirla al dominio real `https://<proyecto>.supabase.co` y `wss://<proyecto>.supabase.co`, y ajustar `img-src` si se quiere limitar los avatares a proveedores concretos.
   - `vercel.json` y `public/_headers` son específicos de cada proveedor: solo se aplica el del hosting elegido. Para Nginx, replica las cabeceras anteriores en el bloque `server`/`location` correspondiente.
   - Los assets de Vite en `/assets/*` llevan hash y caché de un año (`immutable`); las cartas de `/cartas/webp/*` también usan caché de un año `immutable` (si alguna vez se regenera una carta con el mismo nombre, habrá que versionarla o renombrarla).

4. Añade la URL de producción a:
   - Supabase Dashboard → Authentication → URL Configuration: Site URL `https://<tu-dominio>` y Redirect URL `https://<tu-dominio>/auth/callback`.
   - Apps OAuth de Google y GitHub: callback de Supabase `https://<tu-project-ref>.supabase.co/auth/v1/callback` y, si la consola lo solicita, la homepage/URL de producción.
5. Los assets de las cartas se sirven desde `/cartas/webp/...` dentro de `dist/`.

---

## 12. Pruebas y checklist manual con dos usuarios

### 12.1. Comprobaciones automáticas

```bash
npm run lint
npm run typecheck
npm run test
npm run build
npx supabase db reset && npm run test:db   # con Supabase local iniciado
npm run build && npm run test:e2e          # smoke E2E con Playwright y Supabase local
```

- **Vitest** cubre lógica pura y helpers: definiciones de los 4 mazos y validación de valores, baraja/rutas/alt, estadísticas numéricas y ordinales con sugerencia y consenso, presentación de estadísticas, códigos de sala, redirecciones seguras, traducción de errores RPC, formato e iniciales, preferencias de tema/cartas y contenido de la carta simplificada, query client, `expectRpcData`, estado de sincronización de sala, presencia, broadcast, política de invalidaciones de Realtime, caché optimista de votos, mapeos de miembros/elementos, filtros (nombre, mazo y fechas) y paginación de «Mis salas», roles, tipos y reporte de errores.
- **Playwright E2E** (`e2e/`): `smoke.spec.ts` recorre con dos usuarios crear sala, invitar por código, votar, revelar, aceptar y consultar el historial de rondas; `a11y.spec.ts` audita con axe (WCAG 2 A/AA) las páginas públicas y la sala en estados vacío, votando, revelado y con historial abierto.
- **Cabeceras de seguridad**: un test compara `public/_headers` y `vercel.json` para evitar que la CSP y las cabeceras comunes diverjan, y comprueba que producción no incluye orígenes locales.
- **Errores no controlados**: `src/lib/errorReporting.ts` centraliza el reporte (usado por `ErrorBoundary` y los listeners globales de `error` y `unhandledrejection`), sin datos personales y con receptor sustituible.
- **pgTAP** (`supabase/tests/*.sql`) cubre RLS y RPC sobre Supabase local: privacidad de votos por ronda (incluido posponer en `voting`), negación de `SELECT` directo sobre `votes`, privacidad de perfiles por columna y `get_my_profile`, validaciones de alta, autorización de topics Realtime y políticos de `presence`, ausencia de tablas en Postgres Changes, broadcasts `room_event`, agregados de `get_my_rooms`, límite de elementos, baja de cuenta, exportación, helpers internos en `private`, privilegios globales (`security_privileges.test.sql`), ciclo de vida de salas y mazos.
- **CI** (`.github/workflows/ci.yml`) ejecuta en cada push/PR un job de aplicación (`lint`, `typecheck`, `test:coverage`, `build`), otro de base de datos que copia `supabase/config.example.toml` a `supabase/config.toml`, arranca Supabase local, aplica las migraciones desde cero, ejecuta `supabase test db` y verifica que `src/lib/database.types.ts` coincide con los tipos generados, y un job `e2e` que levanta Supabase local, compila con las variables locales y ejecuta el smoke de Playwright (subiendo el reporte como artefacto si falla).

**Apariencia (manual):** con sesión, las opciones de Tema (Claro, Oscuro y Sistema) y Cartas (Ilustradas y Simplificadas) están dentro del menú de usuario; sin sesión se abren desde el botón «Apariencia» de las páginas públicas. Comprueba que persisten al recargar y sin destello inicial, revisa ambos temas en portada, login, «Mis salas» y sala (mano, revelado, sugerencia, miniaturas y diálogos), y que la vista simplificada muestra números/tallas grandes o los iconos de «?» y café sin perder selección, volteo ni accesibilidad. Las miniaturas de «Mis salas» permanecen siempre ilustradas.

### 12.2. Checklist manual completo (dos cuentas)

Prepara dos cuentas: una con **Google** y otra con **GitHub**, en dos perfiles de navegador o ventanas privadas distintas. Antes de empezar, aplica la migración (local o hosted), arranca la app y verifica que puedes iniciar sesión con ambos proveedores.

1. **Usuario A (Google) crea la sala.** Inicia sesión con Google, pulsa «Crear sala», elige un nombre y el mazo «Fibonacci clásica», y confirma.  
   **Esperado:** navega a `/sala/:code`, la sala aplica el color del palo del mazo elegido y el panel muestra «Añadir elemento», «Pendientes» vacío y «Estimados» vacío. Pulsa «Copiar invitación» y comprueba el toast «Enlace de invitación copiado.».
2. **Usuario B (GitHub) entra por el enlace.** Abre en el perfil B una ventana privada con `http://localhost:5173/sala/<código>` sin sesión.  
   **Esperado:** redirige a `/login?next=%2Fsala%2F<Código>`; al pulsar «Entrar con GitHub» y completar el consentimiento, vuelve automáticamente a `/sala/:code` y se une a la sala sin introducir nada. Comprueba también que abrir `/sala/ZZZZ2345` con sesión muestra «Sala no encontrada» con enlace a Mis salas.
3. **Realtime y presencia.** Con A y B en la sala, observa la cabecera y las tarjetas de miembro.  
   **Esperado:** A ve aparecer a B en tiempo real y ambos ven «En vivo», el punto y el texto «En línea» en las dos tarjetas; si B cierra la pestaña, A lo ve como «Sin conexión» manteniendo su membresía.
4. **Añadir elementos y permisos por rol.** Añade un elemento como A (por ejemplo «Historia uno» con descripción) y otro como B desde el Sheet «Elementos» en móvil (por ejemplo «Historia dos»).  
   **Esperado:** ambos aparecen en el panel de los dos usuarios. A (anfitrión) ve «Iniciar votación», el lápiz «Editar …» y la papelera «Borrar …» en cada pendiente; B **no ve ninguno** de esos botones, solo el formulario «Añadir elemento». Editar y borrar un pendiente como A actualiza a ambos; el borrado pide confirmación.
5. **Iniciar votación y votar a ciegas.** A inicia la votación de «Historia uno».  
   **Esperado:** en ambos clientes la mesa muestra título, descripción, las tarjetas de miembros con «Pensando…» y el contador «0 de 2 han votado». El botón «Revelar cartas» de A está deshabilitado con el motivo «Aún no hay votos en esta ronda.»; B no ve ese botón y lee «Cuando todos hayáis votado, el anfitrión podrá revelar las cartas.». La bandeja «Tu mano» muestra las cartas del mazo en orden (9–14 según el mazo, con los especiales al final).
6. **Selección, envío y cambio de voto.** B selecciona una carta (por ejemplo 13), pulsa «Enviar voto» y después cambia su voto a otra carta (por ejemplo 21) con «Cambiar voto». A vota (por ejemplo 8).  
   **Esperado:** la carta seleccionada se eleva, muestra anillo dorado y una insignia de verificación; el botón cambia de «Enviar voto» a «Cambiar voto»; se muestran toasts breves. Durante toda la votación las tarjetas de miembro muestran «Pensando…» o el dorso real con «Voto emitido», el contador avanza «1 de 2» → «2 de 2» y **en ningún momento aparecen valores de voto ajenos**. Tras seleccionar de nuevo la misma carta ya votada, el botón queda deshabilitado.
7. **Revelar cartas.** A pulsa «Revelar cartas» con al menos un voto.  
   **Esperado:** ambos ven las cartas reveladas. Cada miembro aparece como una tarjeta compacta con la imagen de su carta elegida (o un indicador «Sin voto») y una píldora con su nombre debajo; la animación sobria de volteo se desactiva con `prefers-reduced-motion`. El panel «Resultados de la ronda» muestra votos numéricos, media y mediana con un decimal, mínimo, máximo, «No lo sé (?)» y «Pausa para el café»; la sugerencia aparece con la carta real y la nota «Carta de la baraja más cercana a la mediana.». Si todos los votos son iguales y numéricos aparece «Consenso unánime». B no ve controles de cierre y lee «Esperando a que el anfitrión cierre la ronda.»; su mano queda deshabilitada, con su carta marcada y «Tu voto: …» (o «No votaste en esta ronda.»).
8. **Nueva ronda.** A pulsa «Nueva ronda».  
   **Esperado:** ambos vuelven a la votación con «0 de 2 han votado»; las tarjetas vuelven a «Pensando…», la mano se habilita sin ninguna carta seleccionada y el botón vuelve a «Enviar voto» deshabilitado. La mano de ambos queda sincronizada con la nueva ronda.
9. **Posponer y reiniciar.** Tras votar y revelar de nuevo, A pulsa «Posponer»; primero cancela en el diálogo «¿Posponer este elemento?» y comprueba que nada cambia; después confirma «Posponer».  
   **Esperado:** toast «Elemento pospuesto.»; el elemento vuelve a «Pendientes», la mesa queda sin activo y la mano desaparece. Al pulsar «Iniciar votación» otra vez, empieza en la ronda siguiente a la anterior, vacía de votos visibles y con la mano reiniciada.
10. **Aceptar estimación e historial.** A vota si hace falta, revela y pulsa «Aceptar estimación» con la sugerencia o eligiendo otro valor numérico en «Estimación final».  
    **Esperado:** toast «Estimación guardada: <valor>. El elemento ha pasado al historial.»; el elemento desaparece de «Pendientes» y aparece en «Estimados» con la nota final destacada, título y la línea «Estimado por <nombre> · <fecha>». Los estimados no tienen botones de editar ni borrar. Comprueba también una ronda sin votos numéricos (solo `?` y `coffee`): las estadísticas muestran «—», el mensaje «Sin votos numéricos en esta ronda», «Sin sugerencia» y el selector queda vacío con «Elige un valor»; el anfitrión puede elegir igualmente un número y aceptar.
11. **Persistencia y recarga.** Recarga ambos navegadores y vuelve a entrar en la sala si hace falta.  
    **Esperado:** la sala, los elementos, el estado activo, los votos de la ronda vigente y el historial de estimaciones persisten igual. Prueba también «Cerrar sesión» en el menú de usuario: navega a `/` sin sesión y no quedan datos de salas en la interfaz; una ruta desconocida muestra la página 404 temática.
12. **Móvil a 375 px.** Repite las acciones principales en una ventana de 375 px de ancho (o vista responsive).  
    **Esperado:** sin scroll horizontal de página; la cabecera envuelve sus acciones sin ocultar «Copiar invitación» ni «Elementos»; el panel se abre en un Sheet lateral con scroll interno; la mano fluye debajo de la mesa con scroll horizontal propio y `snap`; estadísticas y tarjetas se reorganizan en una o dos columnas legibles; diálogos y selector caben en el viewport.

### 12.3. Checklist manual de los cuatro mazos y assets

Con Supabase local (`npx supabase db reset`) y `npm run dev`:

1. **Crear una sala de cada mazo** (Fibonacci clásica, Fibonacci modificada, Potencias de dos y Tallas de camiseta). Comprueba en el diálogo las 4 opciones con su color, nombre, descripción y carta de muestra; y que «Mis salas» muestra el nombre del mazo y su miniatura correcta.
2. **Mano y cartas por mazo** (sin 404 en Network): Fibonacci clásica 14 cartas (`1…233`, `?`, `☕`); Fibonacci modificada 11 (`1…13, 20, 40, 100`, `?`, `☕`); Potencias de dos 11 (`1…8, 16, 32, 64, 128, 256`, `?`, `☕`); Tallas de camiseta 9 (`XS, S, M, L, XL, XXL, XXXL`, `?`, `☕`). En Bastos las tallas deben verse como figuras de corte con etiqueta `XS`…`XXXL` y sin índice inferior derecho.
3. **Votar y revelar** con un valor característico de cada mazo (`13`, `20`, `256`, `XL`). Comprueba que la mano solo ofrece valores del mazo activo; al revelar, los tres mazos numéricos muestran panel numérico con la carta de sugerencia correcta y Tallas muestra el panel ordinal con distribución por talla, moda, mediana (`S` + `M` debe mostrar mediana `S–M`), mínimo, máximo, especiales, consenso y sugerencia con la carta real.
4. **Aceptar estimación e historial** en un mazo numérico y en Tallas. Comprueba el toast con la etiqueta visible (`Estimación guardada: M.` / `20.`), que «Estimados» muestra la nota final con el valor formateado y que persiste al recargar.
5. **Assets generados**: comprueba que `/cartas/webp/<archivo>` responde 200 para los 46 WebP base (45 cartas + dorso; por ejemplo `oros_013.webp`, `copas_020.webp`, `espadas_256.webp`, `bastos_xxxl.webp`, `bastos_interrogante.webp`, `dorso_comun.webp`), sus variantes `-384.webp`/`-256.webp`, las monedas `brand-coin-64.webp`/`brand-coin-128.webp` y que no hay errores en consola.

---

## 13. Seguridad, revisión y fuera de alcance

Resumen de la auditoría aplicada al código:

- Sin DML directo desde el cliente: solo `select` mediante RLS y escrituras por `supabase.rpc(...)`; `supabase.auth.*` para sesión.
- Sin `any` injustificados, sin `@ts-ignore`/`@ts-expect-error`, sin `console.log` de depuración (solo `console.error` en `ErrorBoundary`), sin claves de administración ni secretos versionados.
- Errores de Supabase/Postgres traducidos por tokens o sustituidos por mensajes propios en español; no se muestran `error.message` ni `error_description`.
- Un único `useRoomRealtime` por sala con limpieza en unmount y protección frente a StrictMode; una única query de votos activos en `RoomLive`; `cast_vote` como única mutación optimista con rollback y refetch.
- Votos ocultos en servidor y UI durante `voting`: `get_round_votes` enmascara el valor ajeno y la tabla `votes` no es legible por `authenticated`; la lista de miembros solo recibe el booleano `hasVoted` y las caras ajenas solo se renderizan en `revealed`.
- Reglas de juego en UI: acciones de anfitrión solo visibles para el anfitrión, «Iniciar votación» deshabilitado con motivo si hay activo o la mesa está sincronizando, «Revelar cartas» deshabilitado sin votos/cargando, «Posponer» solo tras revelar y con confirmación, selector inicializado con la sugerencia o vacío, sin métricas inventadas sin votos numéricos.
- Accesibilidad y responsive: foco visible, `aria-label`/`aria-pressed` en cartas, textos accesibles en presencia y estados, contraste con tinta sobre pergamino y crema sobre la mesa del palo, `prefers-reduced-motion` desactiva animaciones, imágenes decorativas con `alt=""`, Sheet con título y descripción, botones de icono con nombre accesible.
- Identidad visual: tokens pergamino/tinta/oro, variables `--suit-main`, `--suit-light`, `--suit-bg` y `--suit-bg-dark` por sala, cartas WebP reales de los cuatro mazos; sin modo oscuro ni colores por defecto ajenos a la paleta.

**Fuera de alcance** (no implementado a propósito): chat, cronómetro, revelado automático, espectadores, invitados anónimos, email/contraseña, equipos u organizaciones, notificaciones, i18n, modo oscuro, reordenar elementos, cambiar el mazo de una sala creada, editar o borrar estimados, transferir anfitrión, múltiples elementos activos, puntuaciones fuera del mazo, analítica e integraciones externas.


---

## 14. Publicación y cumplimiento (RGPD)

Esta sección resume lo necesario para publicar EstimaMus cumpliendo con la normativa de protección de datos (RGPD y LOPDGDD) y la LSSI-CE. Los textos legales son plantillas técnicas: **conviene que los revise un profesional legal** antes de publicar.

### 14.1 Configuración del titular

Las páginas `/aviso-legal`, `/privacidad`, `/cookies` y `/terminos` se generan a partir de las variables `VITE_LEGAL_*` de `src/config/legal.ts`. Si falta un dato obligatorio (o un formato no es válido), la aplicación muestra un error al cargar y no arranca: no se publica con placeholders silenciosos.

- **Persona física**: `VITE_LEGAL_ENTITY_TYPE=individual` y rellena al menos `VITE_LEGAL_NAME` (nombre y apellidos) y `VITE_LEGAL_EMAIL` (obligatorios). `VITE_LEGAL_TAX_ID` (NIF/DNI/NIE), `VITE_LEGAL_ADDRESS` y `VITE_LEGAL_PHONE` son opcionales: si se dejan vacíos, no se muestran en las páginas legales. Las páginas muestran «Titular» y, si hay NIF, «NIF».
- **Empresa**: `VITE_LEGAL_ENTITY_TYPE=company` y razón social en `VITE_LEGAL_NAME` (obligatorios junto con `VITE_LEGAL_EMAIL`). `VITE_LEGAL_TAX_ID`, `VITE_LEGAL_ADDRESS`, `VITE_LEGAL_PHONE` y `VITE_LEGAL_REGISTRY_DATA` son opcionales: solo se muestran si se informan. Las páginas muestran «Razón social» y, si hay datos, «CIF» y los datos registrales.
- `VITE_LEGAL_LAST_UPDATED` (fecha ISO) se muestra como «Última actualización». `VITE_LEGAL_TERMS_VERSION` es la versión de los términos que se guarda en `profiles.terms_version` al aceptar; si cambias los términos de forma sustancial, incrementa la versión para que todas las cuentas deban reaceptarla.
- `VITE_CONTACT_EMAIL` define el email público del pie de página; si se deja vacío se usa `VITE_LEGAL_EMAIL`.
- `VITE_LEGAL_DEMO_MODE=true` añade en el aviso legal la sección «Naturaleza y alcance del servicio» y una nota en los términos indicando que la instancia es una demostración personal y que para producción se recomienda desplegar una instancia propia. Por defecto está desactivado (`false`).
- Las variables `VITE_*` son públicas (viajan al bundle): no pongas datos que no quieras publicar en el aviso legal.

### 14.2 Cloudflare Web Analytics (opcional, sin cookies)

1. Crea el sitio en Cloudflare → Web Analytics y copia el token del beacon.
2. Define `VITE_CF_ANALYTICS_TOKEN` en el entorno de compilación (el token es público, va en el HTML).
3. Al compilar con el token, la app inyecta `https://static.cloudflareinsights.com/beacon.min.js`; sin token no se carga nada. La CSP de `public/_headers` y `vercel.json` ya permite `https://static.cloudflareinsights.com` en `script-src` y `https://cloudflareinsights.com` en `connect-src` (son orígenes permitidos inocuos si no hay token).
4. Cloudflare Web Analytics no usa cookies ni almacenamiento local; las páginas de privacidad y cookies lo mencionan automáticamente cuando el token está presente. No se muestra banner de cookies con esta configuración (solo hay almacenamiento técnico y preferencias, más una analítica sin cookies). Si añades cualquier otra analítica, publicidad o contenido incrustado que use cookies, hará falta un banner con «Aceptar» y «Rechazar» al mismo nivel.

### 14.3 Supabase en producción, copias de seguridad y seguridad

- Crea el proyecto Supabase en **región UE** (Fráncfort, París, Estocolmo…) para minimizar transferencias internacionales. Documenta Google/GitHub/Cloudflare/Vercel/Supabase como encargados o terceros en la política de privacidad.
- **Copias de seguridad**: el plan Free de Supabase no ofrece backups automáticos restaurables. Para producción se recomienda plan Pro (backups diarios incluidos, retención por defecto de 7 días) y valorar **PITR** como complemento. Si no hay PITR, programa un `pg_dump` cifrado fuera de Supabase (S3/R2) y **prueba la restauración** periódicamente.
- Acepta y archiva el DPA (encargo del tratamiento) de Supabase y Vercel; revisa sus subencargados.
- Nunca uses `service_role` en el cliente. Las RPC de exportación, baja de cuenta, edición de perfil y aceptación de términos son `security definer` y solo las ejecuta `authenticated`.
- Aplica las migraciones en producción con `supabase db push` (o el flujo equivalente); no ejecutes `db reset` sobre datos reales.
- Configura en Supabase Auth la Site URL y la Redirect URL de producción (`https://<tu-dominio>/auth/callback`) y las apps OAuth.

### 14.4 Derechos de las personas usuarias

| Derecho | Cómo se ejerce en EstimaMus |
|---|---|
| Acceso y portabilidad | Botón «Descargar mis datos» en el menú de usuario: JSON con el perfil propio (incluido email), las salas actuales, sus miembros (nombre y rol), todos los elementos y los votos visibles; sin UUIDs, códigos de invitación ni emails, avatares, términos o votos ajenos no visibles. También por email. |
| Supresión | Botón «Eliminar mi cuenta» en el menú de usuario: si eres anfitrión de salas compartidas, primero hay que transferir el rol o eliminarlas; después borra perfil y salas alojadas en solitario. En salas ajenas elimina la membresía, anonimiza los votos (sin identificador) y deja sin autoría los elementos creados/estimados. También por email. |
| Rectificación | Botón «Editar perfil» para cambiar el nombre visible. El avatar proviene del proveedor OAuth. |
| Oposición, limitación y resto | Por email al contacto de la política de privacidad. |
| Reclamación | Agencia Española de Protección de Datos (`https://www.aepd.es`). |

### 14.5 Retención

- Cuenta y perfil: hasta que la persona elimina su cuenta.
- Salas, elementos y votos: hasta que el anfitrión elimina la sala o el titular elimina su cuenta. Los votos anonimizados de cuentas eliminadas se conservan mientras exista la sala (sin nombre ni identificador).
- Copias de seguridad y logs técnicos: según la retención del proveedor (Supabase, Vercel, Cloudflare). Los datos pueden permanecer en backups hasta que caduquen y se restituyan/sobrescriban según el procedimiento del proveedor.
- Cualquier cambio en los textos legales debe actualizar `VITE_LEGAL_LAST_UPDATED` y, si afecta a los términos, `VITE_LEGAL_TERMS_VERSION`.

## 15. SEO y PWA

- **SEO**: `index.html` incluye descripción, Open Graph y Twitter Cards básicas. El prerender estático se evaluó y se descartó: la app depende de APIs de navegador en sus providers y del precache de Workbox generado en el build; las metas sociales, canonical y JSON-LD están en el HTML y Google renderiza la SPA. Si `VITE_SITE_URL` es una URL `http(s)` válida, el build inyecta además `canonical`, `og:url`, `og:image` (`/og-image.png`, 1200×630), `twitter:image` y JSON-LD (`WebSite` + `SoftwareApplication`). El postbuild genera `dist/robots.txt` (bloquea `/sala/`, `/auth/` y `/login`) y `dist/sitemap.xml` (solo portada y páginas legales). Las rutas privadas y el login aplican `noindex` en cliente con `usePageMeta`; las páginas legales usan el mismo helper. La landing y las páginas legales son SPA renderizadas en cliente (no hay prerender estático): los rastreadores que ejecutan JS ven el contenido y los que no, solo las metas estáticas de `index.html`.
- **PWA**: `vite-plugin-pwa` genera `manifest.webmanifest` y un service worker Workbox (`sw.js`). El manifest declara `display: standalone`, iconos en `public/icons/` (192, 512, maskable 512 y apple-touch-icon 180), `handle_links: 'preferred'` y colores de la paleta. Se precachea el app shell (HTML, JS/CSS con hash, fuente, iconos) y **no** las cartas WebP ni `og-image.png`, que quedan fuera del precache; las cartas se cachean en runtime con `CacheFirst` (máximo 60 entradas, 30 días). El registro del service worker se pospone a `load` + `requestIdleCallback` (`scheduleServiceWorkerRegistration` en `src/pwa.ts`) para no competir con el LCP. No se cachean llamadas a Supabase (API, RPC, Auth, Realtime). Las actualizaciones usan `registerType: 'prompt'`: `src/pwa.ts` muestra un toast con «Recargar» en vez de recargar a mitad de una votación. `OfflineBanner` avisa cuando el navegador pierde conexión; la app sigue necesitando servidor para votar.
- **Compartir invitación**: `shareInviteLink` (`src/lib/invite.ts`) usa `navigator.share` si está disponible y cae al portapapeles; el diálogo nativo cancelado no copia nada.
- **Enlaces con la PWA instalada**: en Android/Chrome un enlace `/sala/<CÓDIGO>` dentro del scope puede abrir la PWA instalada (y comparte sesión con Chrome). En iOS la app instalada no captura enlaces externos: el enlace se abre en Safari, que además tiene un almacén de sesión separado del de la app instalada. El flujo por enlace funciona siempre en navegador. No hay botón de instalación invasivo ni notificaciones push; no se ha verificado en dispositivos reales dentro de este repositorio.
- **CSP**: se añadieron `worker-src 'self'` y `manifest-src 'self'` en `public/_headers` y `vercel.json`; el test de cabeceras garantiza que ambos sigan sincronizados.

## 16. Historial de rondas, transiciones y accesibilidad

- **Historial de rondas**: los elementos en `estimated` muestran un botón «Ver historial de rondas» en `EstimatedItemsSection`. Al desplegarlo, `ItemRoundsHistory` llama a `get_item_rounds` y agrupa los votos por ronda (`roundHistory.ts`), indicando nombre del votante (o «Cuenta eliminada») y etiqueta del valor según el mazo. Solo miembros de la sala y solo tras estimar (la RPC devuelve `INVALID_STATE` en cualquier otro estado).
- **Transiciones del anfitrión**: `start_item`, `reveal_item`, `new_round`, `postpone_item` y `accept_estimate` actualizan la caché al recibir la fila de la RPC (`roomTransitions.ts`): sustituyen el elemento en `roomKeys.items`, ajustan `rooms.active_item_id`, invalidan solo los votos y «Mis salas», y ante error invalidan la sala para converger. Los eventos Realtime siguen refrescando al resto de clientes.
- **Accesibilidad**: el E2E con axe comprueba WCAG 2 A/AA en landing, legales, login y sala (vacía, votando, revelada y con historial). Corrección aplicada: el botón de cuenta (`UserMenu`) incluye las iniciales visibles en su nombre accesible para cumplir `label-content-name-mismatch`.
- **Limitación de `join_room`**: descartada de momento en base de datos. Registrar intentos fallidos y lanzar el error de negocio en la misma RPC no es viable sin transacciones autónomas (el `RAISE` revierte el registro); la mitigación adecuada es rate limiting en el proxy (Cloudflare/Vercel) o una Edge Function si se detecta abuso.

## Licencia

Este proyecto se distribuye bajo la licencia **Beerware** (Revision 42). Consulta el archivo [`LICENSE`](LICENSE). Si te resulta útil y algún día nos encontramos, puedes invitarme a una cerveza.
