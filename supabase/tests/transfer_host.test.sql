begin;

create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(14);

insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'ana@example.com', '{"full_name":"Ana"}'),
  ('22222222-2222-2222-2222-222222222222', 'bruno@example.com', '{"full_name":"Bruno"}'),
  ('33333333-3333-3333-3333-333333333333', 'carla@example.com', '{"full_name":"Carla"}');

insert into public.rooms (id, code, name, host_id)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'ABCDEFGH', 'Sala uno', '11111111-1111-1111-1111-111111111111');

insert into public.room_members (room_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'host'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'member');

-- Sin sesión.
set local role authenticated;
select set_config('request.jwt.claims', '', true);
select throws_ok(
  $$ select public.transfer_host('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222') $$,
  'P0001',
  'NOT_AUTHENTICATED',
  'Sin sesión devuelve NOT_AUTHENTICATED'
);
reset role;

-- Un miembro no anfitrión no puede transferir.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select throws_ok(
  $$ select public.transfer_host('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222') $$,
  'P0001',
  'NOT_HOST',
  'Un miembro no puede transferir el rol de anfitrión'
);
reset role;

-- El anfitrión no puede transferirse a sí mismo.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select throws_ok(
  $$ select public.transfer_host('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111') $$,
  'P0001',
  'CANNOT_TRANSFER_TO_SELF',
  'El anfitrión no puede transferirse el rol a sí mismo'
);
select throws_ok(
  $$ select public.transfer_host('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333333') $$,
  'P0001',
  'MEMBER_NOT_FOUND',
  'No se puede transferir a quien no es miembro'
);
select throws_ok(
  $$ select public.transfer_host('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', null) $$,
  'P0001',
  'CANNOT_TRANSFER_TO_SELF',
  'Un destino nulo se rechaza'
);
select lives_ok(
  $$ select public.transfer_host('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222') $$,
  'El anfitrión puede transferir el rol a otro miembro'
);
reset role;

select is(
  (select host_id from public.rooms where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  '22222222-2222-2222-2222-222222222222'::uuid,
  'rooms.host_id apunta al nuevo anfitrión'
);
select is(
  (select role from public.room_members where room_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' and user_id = '11111111-1111-1111-1111-111111111111'),
  'member',
  'El antiguo anfitrión queda como member'
);
select is(
  (select role from public.room_members where room_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' and user_id = '22222222-2222-2222-2222-222222222222'),
  'host',
  'El nuevo anfitrión queda como host'
);
select is(
  (select count(*)::int from public.room_members where room_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' and role = 'host'),
  1,
  'Solo hay un host por sala'
);

-- El antiguo anfitrión pierde poderes y puede salir; el nuevo los tiene.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select throws_ok(
  $$ select public.update_room('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Nueva', 'fibonacci') $$,
  'P0001',
  'NOT_HOST',
  'El antiguo anfitrión ya no puede editar la sala'
);
select lives_ok(
  $$ select public.leave_room('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') $$,
  'El antiguo anfitrión puede salir de la sala'
);
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select lives_ok(
  $$ select public.update_room('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Nueva', 'fibonacci') $$,
  'El nuevo anfitrión puede editar la sala'
);
reset role;

select ok(
  not has_function_privilege('anon', 'public.transfer_host(uuid, uuid)', 'execute'),
  'El rol anon no puede ejecutar transfer_host'
);

select * from finish();
rollback;
