begin;

create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(27);

insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'ana@example.com', '{"full_name":"Ana"}'),
  ('22222222-2222-2222-2222-222222222222', 'bruno@example.com', '{"full_name":"Bruno"}'),
  ('33333333-3333-3333-3333-333333333333', 'carla@example.com', '{"full_name":"Carla"}');

update public.profiles
   set avatar_url = 'https://example.com/bruno.png'
 where id = '22222222-2222-2222-2222-222222222222';
update public.profiles
   set avatar_url = 'https://example.com/carla.png',
       terms_version = 'TERMS-SECRET-CARLA',
       terms_accepted_at = '2026-01-01T00:00:00Z'
 where id = '33333333-3333-3333-3333-333333333333';
update public.profiles
   set terms_version = '2026-12-29',
       terms_accepted_at = '2026-12-29T10:00:00Z'
 where id = '11111111-1111-1111-1111-111111111111';

insert into public.rooms (id, code, name, deck, deck_suit, host_id) values
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    'ABCDEFGH',
    'Sala de Ana',
    'fibonacci',
    'oros',
    '11111111-1111-1111-1111-111111111111'
  ),
  (
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    'JKMNPRST',
    'Sala de Bruno',
    'tshirt',
    'bastos',
    '22222222-2222-2222-2222-222222222222'
  ),
  (
    'cccccccc-cccc-cccc-cccc-cccccccccccc',
    'PQRS2345',
    'Sala excluida',
    'fibonacci',
    'oros',
    '22222222-2222-2222-2222-222222222222'
  );

insert into public.room_members (room_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'host'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'member'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333333', 'member'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 'host'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '11111111-1111-1111-1111-111111111111', 'member'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', '22222222-2222-2222-2222-222222222222', 'host'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', '11111111-1111-1111-1111-111111111111', 'member');

insert into public.items
  (id, room_id, title, description, status, round, final_value, estimated_by, estimated_at, created_by, created_at)
values
  (
    '10000000-0000-0000-0000-000000000001',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    'Creado por Ana',
    'Descripción de Ana',
    'estimated',
    2,
    '8',
    '11111111-1111-1111-1111-111111111111',
    '2026-12-29T11:00:00Z',
    '11111111-1111-1111-1111-111111111111',
    '2026-12-29T09:00:00Z'
  ),
  (
    '10000000-0000-0000-0000-000000000002',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    'Creado por Bruno',
    null,
    'pending',
    0,
    null,
    null,
    null,
    '22222222-2222-2222-2222-222222222222',
    '2026-12-29T09:10:00Z'
  ),
  (
    '10000000-0000-0000-0000-000000000003',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    'En votación',
    null,
    'voting',
    1,
    null,
    null,
    null,
    '11111111-1111-1111-1111-111111111111',
    '2026-12-29T09:20:00Z'
  ),
  (
    '10000000-0000-0000-0000-000000000004',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    'Revelado de Bruno',
    'Descripción de Bruno',
    'revealed',
    2,
    null,
    null,
    null,
    '22222222-2222-2222-2222-222222222222',
    '2026-12-29T09:30:00Z'
  ),
  (
    '10000000-0000-0000-0000-000000000005',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    'Estimado por Ana',
    null,
    'estimated',
    1,
    '5',
    '11111111-1111-1111-1111-111111111111',
    '2026-12-29T12:00:00Z',
    '22222222-2222-2222-2222-222222222222',
    '2026-12-29T09:40:00Z'
  ),
  (
    '10000000-0000-0000-0000-000000000006',
    'cccccccc-cccc-cccc-cccc-cccccccccccc',
    'Sala excluida item',
    null,
    'estimated',
    1,
    '21',
    '22222222-2222-2222-2222-222222222222',
    '2026-12-29T12:30:00Z',
    '22222222-2222-2222-2222-222222222222',
    '2026-12-29T09:50:00Z'
  );

insert into public.votes (item_id, room_id, user_id, round, value, created_at) values
  ('10000000-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 1, '5', '2026-12-29T10:00:00Z'),
  ('10000000-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 1, '8', '2026-12-29T10:01:00Z'),
  ('10000000-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 2, '8', '2026-12-29T10:05:00Z'),
  ('10000000-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 2, '13', '2026-12-29T10:06:00Z'),
  ('10000000-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333333', 2, '?', '2026-12-29T10:07:00Z'),
  ('10000000-0000-0000-0000-000000000002', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 1, '3', '2026-12-29T10:10:00Z'),
  ('10000000-0000-0000-0000-000000000002', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 1, '5', '2026-12-29T10:11:00Z'),
  ('10000000-0000-0000-0000-000000000003', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 1, '2', '2026-12-29T10:20:00Z'),
  ('10000000-0000-0000-0000-000000000003', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 1, '13', '2026-12-29T10:21:00Z'),
  ('10000000-0000-0000-0000-000000000004', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '11111111-1111-1111-1111-111111111111', 1, '3', '2026-12-29T10:30:00Z'),
  ('10000000-0000-0000-0000-000000000004', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 1, '5', '2026-12-29T10:31:00Z'),
  ('10000000-0000-0000-0000-000000000004', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '11111111-1111-1111-1111-111111111111', 2, '2', '2026-12-29T10:35:00Z'),
  ('10000000-0000-0000-0000-000000000004', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 2, '8', '2026-12-29T10:36:00Z'),
  ('10000000-0000-0000-0000-000000000005', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '11111111-1111-1111-1111-111111111111', 1, '5', '2026-12-29T10:40:00Z'),
  ('10000000-0000-0000-0000-000000000005', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 1, '13', '2026-12-29T10:41:00Z'),
  ('10000000-0000-0000-0000-000000000006', 'cccccccc-cccc-cccc-cccc-cccccccccccc', '11111111-1111-1111-1111-111111111111', 1, '21', '2026-12-29T10:50:00Z'),
  ('10000000-0000-0000-0000-000000000006', 'cccccccc-cccc-cccc-cccc-cccccccccccc', '22222222-2222-2222-2222-222222222222', 1, '3', '2026-12-29T10:51:00Z');

-- Ana deja de ser miembro de la tercera sala.
delete from public.room_members
 where room_id = 'cccccccc-cccc-cccc-cccc-cccccccccccc'
   and user_id = '11111111-1111-1111-1111-111111111111';

-- Exportación como Ana.
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',
  true
);
select set_config('test.export_a', public.export_my_data()::text, true);
reset role;

select is(
  current_setting('test.export_a')::jsonb #>> '{profile,display_name}',
  'Ana',
  'El perfil exportado es el de la persona autenticada'
);
select is(
  current_setting('test.export_a')::jsonb #>> '{profile,email}',
  'ana@example.com',
  'El perfil exportado incluye el email propio'
);
select is(
  jsonb_array_length(current_setting('test.export_a')::jsonb -> 'rooms'),
  2,
  'Solo se exportan las salas en las que Ana es miembro actualmente'
);
select is(
  (
    select room ->> 'role'
      from jsonb_array_elements(current_setting('test.export_a')::jsonb -> 'rooms') as room
     where room ->> 'name' = 'Sala de Ana'
  ),
  'host',
  'La sala propia aparece con rol host'
);
select is(
  (
    select room ->> 'role'
      from jsonb_array_elements(current_setting('test.export_a')::jsonb -> 'rooms') as room
     where room ->> 'name' = 'Sala de Bruno'
  ),
  'member',
  'La sala ajena aparece con rol member'
);
select is(
  (
    select count(*)::int
      from jsonb_array_elements(current_setting('test.export_a')::jsonb -> 'rooms') as room
     where room ->> 'name' = 'Sala excluida'
  ),
  0,
  'La sala de la que Ana salió no se exporta'
);
select is(
  (
    select count(*)::int
      from jsonb_array_elements(current_setting('test.export_a')::jsonb -> 'rooms') as room,
           jsonb_array_elements(room -> 'items') as item
  ),
  5,
  'Se exportan todos los elementos de las salas compartidas actuales'
);
select ok(
  position('Sala excluida item' in current_setting('test.export_a')) = 0,
  'Los elementos de salas ajenas no aparecen'
);
select ok(
  not exists (
    select 1
      from jsonb_array_elements(current_setting('test.export_a')::jsonb -> 'rooms') as room,
           jsonb_array_elements(room -> 'members') as member
     where member ? 'user_id'
        or member ? 'email'
        or member ? 'avatar_url'
        or member ? 'terms_version'
        or member ? 'joined_at'
  ),
  'Los miembros solo incluyen nombre y rol'
);
select ok(
  (
    select bool_and(
      (select array_agg(k order by k)
         from jsonb_object_keys(member) as k)
        = array['display_name', 'role']
    )
      from jsonb_array_elements(current_setting('test.export_a')::jsonb -> 'rooms') as room,
           jsonb_array_elements(room -> 'members') as member
  ),
  'Cada miembro tiene exactamente display_name y role'
);
select is(
  (
    select count(*)::int
      from jsonb_array_elements(current_setting('test.export_a')::jsonb -> 'rooms') as room
     where room ->> 'name' = 'Sala de Ana'
  ),
  1,
  'La sala de Ana aparece una sola vez'
);
select ok(
  (
    select count(*) = 3
      from jsonb_array_elements(current_setting('test.export_a')::jsonb -> 'rooms') as room,
           jsonb_array_elements(room -> 'members') as member
     where room ->> 'name' = 'Sala de Ana'
  ),
  'La sala de Ana lista a sus tres miembros actuales'
);
select ok(
  not ((current_setting('test.export_a')::jsonb #> '{rooms,0,items,0,votes,0}') ? 'user_id')
    and position('"user_id"' in current_setting('test.export_a')) = 0
    and position('"item_id"' in current_setting('test.export_a')) = 0
    and position('"room_id"' in current_setting('test.export_a')) = 0,
  'La exportación no contiene identificadores internos en los votos'
);
select ok(
  current_setting('test.export_a') !~ '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}',
  'La exportación no contiene UUIDs'
);
select ok(
  position('ABCDEFGH' in current_setting('test.export_a')) = 0
    and position('JKMNPRST' in current_setting('test.export_a')) = 0
    and position('PQRS2345' in current_setting('test.export_a')) = 0,
  'La exportación no contiene códigos de invitación'
);
select ok(
  position('bruno@example.com' in current_setting('test.export_a')) = 0
    and position('carla@example.com' in current_setting('test.export_a')) = 0
    and position('TERMS-SECRET-CARLA' in current_setting('test.export_a')) = 0
    and position('https://example.com/bruno.png' in current_setting('test.export_a')) = 0
    and position('https://example.com/carla.png' in current_setting('test.export_a')) = 0,
  'La exportación no contiene emails, términos ni avatares ajenos'
);
select is(
  (
    select item ->> 'created_by_me'
      from jsonb_array_elements(current_setting('test.export_a')::jsonb -> 'rooms') as room,
           jsonb_array_elements(room -> 'items') as item
     where room ->> 'name' = 'Sala de Ana'
       and item ->> 'title' = 'Creado por Ana'
  ),
  'true',
  'Un elemento creado por Ana se marca como creado por ella'
);
select is(
  (
    select item ->> 'created_by_me'
      from jsonb_array_elements(current_setting('test.export_a')::jsonb -> 'rooms') as room,
           jsonb_array_elements(room -> 'items') as item
     where room ->> 'name' = 'Sala de Ana'
       and item ->> 'title' = 'Creado por Bruno'
  ),
  'false',
  'Un elemento creado por otra persona no se marca como propio'
);
select is(
  (
    select item ->> 'estimated_by_me'
      from jsonb_array_elements(current_setting('test.export_a')::jsonb -> 'rooms') as room,
           jsonb_array_elements(room -> 'items') as item
     where room ->> 'name' = 'Sala de Bruno'
       and item ->> 'title' = 'Estimado por Ana'
  ),
  'true',
  'Un elemento estimado por Ana se marca como estimado por ella'
);
select is(
  (
    select jsonb_array_length(item -> 'votes')
      from jsonb_array_elements(current_setting('test.export_a')::jsonb -> 'rooms') as room,
           jsonb_array_elements(room -> 'items') as item
     where room ->> 'name' = 'Sala de Ana'
       and item ->> 'title' = 'Creado por Ana'
  ),
  5,
  'Un elemento estimado exporta todos los votos de todas sus rondas con nombre'
);
select is(
  (
    select jsonb_agg(vote ->> 'display_name' || ':' || (vote ->> 'value') order by vote ->> 'display_name')
      from jsonb_array_elements(current_setting('test.export_a')::jsonb -> 'rooms') as room,
           jsonb_array_elements(room -> 'items') as item,
           jsonb_array_elements(item -> 'votes') as vote
     where room ->> 'name' = 'Sala de Ana'
       and item ->> 'title' = 'Creado por Bruno'
  ),
  '["Ana:3"]'::jsonb,
  'En un elemento pendiente solo se exporta el voto propio, no el ajeno'
);
select is(
  (
    select jsonb_agg(vote ->> 'display_name' || ':' || (vote ->> 'value') order by vote ->> 'display_name', vote ->> 'value')
      from jsonb_array_elements(current_setting('test.export_a')::jsonb -> 'rooms') as room,
           jsonb_array_elements(room -> 'items') as item,
           jsonb_array_elements(item -> 'votes') as vote
     where room ->> 'name' = 'Sala de Bruno'
       and item ->> 'title' = 'Revelado de Bruno'
  ),
  '["Ana:2","Ana:3","Bruno:8"]'::jsonb,
  'En un elemento revelado se exporta la ronda actual y el voto propio antiguo, no el ajeno antiguo'
);
select is(
  (
    select jsonb_array_length(item -> 'votes')
      from jsonb_array_elements(current_setting('test.export_a')::jsonb -> 'rooms') as room,
           jsonb_array_elements(room -> 'items') as item
     where room ->> 'name' = 'Sala de Bruno'
       and item ->> 'title' = 'Estimado por Ana'
  ),
  2,
  'Un elemento estimado exporta también los votos ajenos'
);
select is(
  (
    select string_agg(vote ->> 'display_name' || ':' || (vote ->> 'value'), ',' order by vote ->> 'display_name')
      from jsonb_array_elements(current_setting('test.export_a')::jsonb -> 'rooms') as room,
           jsonb_array_elements(room -> 'items') as item,
           jsonb_array_elements(item -> 'votes') as vote
     where room ->> 'name' = 'Sala de Bruno'
       and item ->> 'title' = 'Estimado por Ana'
  ),
  'Ana:5,Bruno:13',
  'Los votos ajenos visibles llevan solo el nombre visible y el valor'
);
select ok(
  not exists (
    select 1
      from jsonb_array_elements(current_setting('test.export_a')::jsonb -> 'rooms') as room,
           jsonb_array_elements(room -> 'items') as item,
           jsonb_array_elements(item -> 'votes') as vote
     where vote ? 'user_id' or vote ? 'item_id' or vote ? 'room_id'
  ),
  'Los votos no incluyen identificadores internos'
);

-- Sin claims de sesión, la RPC rechaza la llamada.
set local role authenticated;
select set_config('request.jwt.claims', '', true);
select throws_ok(
  $$ select public.export_my_data() $$,
  'P0001',
  'NOT_AUTHENTICATED',
  'Sin usuario autenticado devuelve NOT_AUTHENTICATED'
);
reset role;

select ok(
  not has_function_privilege('anon', 'public.export_my_data()', 'execute'),
  'El rol anon no puede ejecutar export_my_data'
);

select * from finish();
rollback;
