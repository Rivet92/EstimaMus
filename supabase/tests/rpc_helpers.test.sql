begin;

create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(13);

select ok(
  not has_function_privilege('authenticated', 'private.require_uid()', 'execute'),
  'authenticated no puede ejecutar require_uid'
);
select ok(
  not has_function_privilege('authenticated', 'private.assert_room_member(uuid, uuid)', 'execute'),
  'authenticated no puede ejecutar assert_room_member'
);
select ok(
  not has_function_privilege('authenticated', 'private.assert_room_host(uuid, uuid, uuid)', 'execute'),
  'authenticated no puede ejecutar assert_room_host'
);
select ok(
  not has_function_privilege('authenticated', 'private.normalize_item_fields(text, text)', 'execute'),
  'authenticated no puede ejecutar normalize_item_fields'
);

insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'ana@example.com', '{"full_name":"Ana"}'),
  ('22222222-2222-2222-2222-222222222222', 'bruno@example.com', '{"full_name":"Bruno"}'),
  ('33333333-3333-3333-3333-333333333333', 'carla@example.com', '{"full_name":"Carla"}');

insert into public.rooms (id, code, name, host_id)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'ABCDEFGH', 'Sala test', '11111111-1111-1111-1111-111111111111');

insert into public.room_members (room_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'host'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'member');

insert into public.items (id, room_id, title, status, round, created_by)
values (
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  'Historia',
  'pending',
  0,
  '22222222-2222-2222-2222-222222222222'
);

-- Miembro B no puede editar
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);

select throws_ok(
  $$ select public.update_item('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Otro título') $$,
  'P0001',
  'NOT_HOST',
  'Un miembro no host recibe NOT_HOST al editar'
);
select throws_ok(
  $$ select public.create_item('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '   ') $$,
  'P0001',
  'INVALID_TITLE',
  'normalize_item_fields mantiene INVALID_TITLE'
);
select lives_ok(
  $$ select public.create_item('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '  Válido  ', '') $$,
  'Un miembro puede crear un elemento válido'
);

reset role;

-- Host A edita el elemento existente
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

select lives_ok(
  $$ select public.update_item('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Editado', 'Desc') $$,
  'El host puede editar un pendiente'
);

reset role;

-- No miembro C
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);

select throws_ok(
  $$ select public.create_item('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Título') $$,
  'P0001',
  'NOT_MEMBER',
  'Un no miembro recibe NOT_MEMBER'
);

reset role;

-- Sin JWT
set local role authenticated;
select set_config('request.jwt.claims', '', true);

select throws_ok(
  $$ select public.get_my_rooms() $$,
  'P0001',
  'NOT_AUTHENTICATED',
  'require_uid mantiene NOT_AUTHENTICATED'
);

reset role;

select is(
  (select description from public.items where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),
  'Desc',
  'update_item conserva la descripción normalizada'
);
select is(
  (
    select count(*)::int
      from public.room_members rm
     where rm.room_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
  ),
  2,
  'Las membresías no cambian con las llamadas fallidas'
);
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select is(
  (select value from public.get_round_votes('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 1) limit 1),
  null::text,
  'get_round_votes sigue respondiendo sin votos'
);

select * from finish();
rollback;
