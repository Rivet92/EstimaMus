begin;

create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(12);

insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'ana@example.com', '{"full_name":"Ana"}'),
  ('22222222-2222-2222-2222-222222222222', 'bruno@example.com', '{"full_name":"Bruno"}'),
  ('33333333-3333-3333-3333-333333333333', 'carla@example.com', '{"full_name":"Carla"}');

insert into public.rooms (id, code, name, host_id)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'ABCDEFGH', 'Sala', '11111111-1111-1111-1111-111111111111');

insert into public.room_members (room_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'host'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'member');

insert into public.items (id, room_id, title, status, round, created_by)
values ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Historia', 'voting', 1, '11111111-1111-1111-1111-111111111111');

-- Sin sesión.
set local role authenticated;
select set_config('request.jwt.claims', '', true);
select throws_ok(
  $$ select * from public.get_item_rounds('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb') $$,
  'P0001',
  'NOT_AUTHENTICATED',
  'Sin sesión devuelve NOT_AUTHENTICATED'
);
reset role;

-- Elemento inexistente.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select throws_ok(
  $$ select * from public.get_item_rounds('cccccccc-cccc-cccc-cccc-cccccccccccc') $$,
  'P0001',
  'ITEM_NOT_FOUND',
  'Elemento inexistente devuelve ITEM_NOT_FOUND'
);
reset role;

-- Persona autenticada que no es miembro.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);
select throws_ok(
  $$ select * from public.get_item_rounds('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb') $$,
  'P0001',
  'NOT_MEMBER',
  'Quien no es miembro recibe NOT_MEMBER'
);
reset role;

-- El historial no está disponible mientras el elemento no está estimado.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select throws_ok(
  $$ select * from public.get_item_rounds('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb') $$,
  'P0001',
  'INVALID_STATE',
  'Un elemento en votación no expone su historial'
);
reset role;

insert into public.votes (room_id, item_id, user_id, round, value, created_at) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '11111111-1111-1111-1111-111111111111', 1, '5', '2026-01-01T10:00:00Z'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 1, '13', '2026-01-01T10:01:00Z'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '11111111-1111-1111-1111-111111111111', 2, '8', '2026-01-01T10:05:00Z'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', null, 2, '?', '2026-01-01T10:06:00Z');

update public.items
   set status = 'estimated', round = 2, final_value = '8'
 where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

select is(
  (
    select count(*)::int
      from public.get_item_rounds('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')
  ),
  4,
  'Un miembro obtiene todos los votos del elemento estimado'
);

select is(
  (
    select count(*)::int
      from public.get_item_rounds('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')
     where round = 1
       and value = '5'
  ),
  1,
  'La primera ronda incluye el voto de 5'
);

select is(
  (
    select array_agg(round || ':' || value order by round asc, value)
      from public.get_item_rounds('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')
  ),
  array['1:13', '1:5', '2:?', '2:8'],
  'Las rondas se agrupan y ordenan correctamente con especiales incluidos'
);

select is(
  (
    select count(*)::int
      from public.get_item_rounds('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')
     where round = 2
       and user_id is null
       and value = '?'
  ),
  1,
  'Los votos anonimizados de cuentas eliminadas se conservan con user_id nulo'
);

select is(
  (
    select string_agg(distinct round::text, ',' order by round::text)
      from public.get_item_rounds('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')
  ),
  '1,2',
  'Aparecen todas las rondas del elemento'
);

select is(
  (
    select value
      from public.get_item_rounds('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')
     where round = 2
       and user_id = '11111111-1111-1111-1111-111111111111'
  ),
  '8',
  'El valor de la última ronda se devuelve en claro al estar estimado'
);

select ok(
  not has_function_privilege('anon', 'public.get_item_rounds(uuid)', 'execute'),
  'El rol anon no puede ejecutar get_item_rounds'
);

select ok(
  has_function_privilege('authenticated', 'public.get_item_rounds(uuid)', 'execute'),
  'El rol authenticated puede ejecutar get_item_rounds'
);

select * from finish();
rollback;
