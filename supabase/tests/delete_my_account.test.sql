begin;

create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(23);

insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'ana@example.com', '{"full_name":"Ana"}'),
  ('22222222-2222-2222-2222-222222222222', 'bruno@example.com', '{"full_name":"Bruno"}');

insert into public.rooms (id, code, name, host_id) values
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    'ABCDEFGH',
    'Sala de Ana',
    '11111111-1111-1111-1111-111111111111'
  ),
  (
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    'JKMNPRST',
    'Sala de Bruno',
    '22222222-2222-2222-2222-222222222222'
  );

insert into public.room_members (room_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'host'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'member'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 'host'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '11111111-1111-1111-1111-111111111111', 'member');

insert into public.items (id, room_id, title, created_by, estimated_by, estimated_at) values
  (
    '10000000-0000-0000-0000-000000000001',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    'Elemento de Ana en su sala',
    '11111111-1111-1111-1111-111111111111',
    null,
    null
  ),
  (
    '10000000-0000-0000-0000-000000000002',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    'Elemento de Bruno en la sala de Ana',
    '22222222-2222-2222-2222-222222222222',
    null,
    null
  ),
  (
    '10000000-0000-0000-0000-000000000003',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    'Elemento creado por Ana en la sala de Bruno',
    '11111111-1111-1111-1111-111111111111',
    null,
    null
  ),
  (
    '10000000-0000-0000-0000-000000000004',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    'Elemento estimado por Ana en la sala de Bruno',
    '22222222-2222-2222-2222-222222222222',
    '11111111-1111-1111-1111-111111111111',
    '2026-12-29T10:00:00Z'
  ),
  (
    '10000000-0000-0000-0000-000000000005',
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    'Elemento de Bruno en su sala',
    '22222222-2222-2222-2222-222222222222',
    null,
    null
  );

insert into public.votes (item_id, room_id, user_id, round, value) values
  ('10000000-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 1, '5'),
  ('10000000-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 1, '8'),
  ('10000000-0000-0000-0000-000000000003', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '11111111-1111-1111-1111-111111111111', 1, '3'),
  ('10000000-0000-0000-0000-000000000005', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 1, '13');

-- Ana es anfitriona de una sala compartida: no puede eliminar su cuenta todavía.
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',
  true
);
select throws_ok(
  $$ select public.delete_my_account() $$,
  'P0001',
  'HOSTED_ROOMS_REMAIN',
  'El anfitrión con una sala compartida no puede eliminar su cuenta'
);
reset role;

select is(
  (select count(*) from auth.users where id = '11111111-1111-1111-1111-111111111111'),
  1::bigint,
  'La cuenta de Ana sigue existiendo tras el intento rechazado'
);

select is(
  (select count(*) from public.rooms where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  1::bigint,
  'La sala compartida de Ana no se borra tras el intento rechazado'
);

-- Ana elimina primero su sala alojada y después su cuenta.
delete from public.rooms where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',
  true
);
select lives_ok(
  $$ select public.delete_my_account() $$,
  'La persona autenticada puede eliminar su cuenta cuando no aloja salas compartidas'
);
reset role;

select is(
  (select count(*) from auth.users where id = '11111111-1111-1111-1111-111111111111'),
  0::bigint,
  'La cuenta de Ana desaparece de auth.users'
);

select is(
  (select count(*) from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  0::bigint,
  'El perfil de Ana desaparece'
);

select is(
  (select count(*) from public.rooms where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  0::bigint,
  'La sala alojada por Ana se elimina'
);

select is(
  (
    select count(*)
      from public.items
     where room_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
  ),
  0::bigint,
  'Los elementos de la sala de Ana se eliminan'
);

select is(
  (
    select count(*)
      from public.room_members
     where room_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
  ),
  0::bigint,
  'Las membresías de la sala de Ana se eliminan'
);

select is(
  (
    select count(*)
      from public.votes
     where room_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
  ),
  0::bigint,
  'Los votos de la sala de Ana se eliminan'
);

select is(
  (select count(*) from public.rooms where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),
  1::bigint,
  'La sala de Bruno se conserva'
);

select is(
  (select count(*) from public.profiles where id = '22222222-2222-2222-2222-222222222222'),
  1::bigint,
  'El perfil de Bruno se conserva'
);

select is(
  (
    select created_by
      from public.items
     where id = '10000000-0000-0000-0000-000000000003'
  ),
  null::uuid,
  'El elemento creado por Ana en la sala de Bruno se conserva sin autoría'
);

select is(
  (
    select estimated_by
      from public.items
     where id = '10000000-0000-0000-0000-000000000004'
  ),
  null::uuid,
  'El elemento estimado por Ana en la sala de Bruno se conserva sin estimador'
);

select is(
  (
    select created_by::text || '/' || coalesce(estimated_by::text, '')
      from public.items
     where id = '10000000-0000-0000-0000-000000000005'
  ),
  '22222222-2222-2222-2222-222222222222/',
  'La autoría y estimación de Bruno en su elemento no cambian'
);

select is(
  (select count(*) from public.room_members where user_id = '11111111-1111-1111-1111-111111111111'),
  0::bigint,
  'No quedan membresías de Ana en otras salas'
);

select is(
  (select count(*) from public.votes where user_id = '11111111-1111-1111-1111-111111111111'),
  0::bigint,
  'No quedan votos de Ana'
);

select is(
  (
    select count(*)
      from public.votes
     where user_id = '22222222-2222-2222-2222-222222222222'
       and item_id = '10000000-0000-0000-0000-000000000005'
  ),
  1::bigint,
  'El voto de Bruno en su sala se conserva'
);

select is(
  (
    select count(*)
      from public.votes
     where item_id = '10000000-0000-0000-0000-000000000003'
       and round = 1
       and user_id is null
       and value = '3'
  ),
  1::bigint,
  'El voto de Ana en la sala de Bruno se conserva anónimo'
);

select is(
  (select count(*) from public.votes where room_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),
  2::bigint,
  'La sala de Bruno conserva el voto anónimo de Ana y el de Bruno'
);

-- Al revelar el elemento, el voto anónimo se muestra en get_round_votes.
update public.items
   set status = 'revealed',
       round = 1
 where id = '10000000-0000-0000-0000-000000000003';

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}',
  true
);
select is(
  (
    select count(*)::int
      from public.get_round_votes('10000000-0000-0000-0000-000000000003', 1)
     where user_id is null
       and value = '3'
  ),
  1,
  'get_round_votes devuelve el voto anónimo tras revelar'
);
reset role;

-- Sin claims de sesión, la RPC rechaza la llamada y no borra nada.
set local role authenticated;
select set_config('request.jwt.claims', '', true);
select throws_ok(
  $$ select public.delete_my_account() $$,
  'P0001',
  'NOT_AUTHENTICATED',
  'Sin usuario autenticado devuelve NOT_AUTHENTICATED'
);
reset role;

select ok(
  not has_function_privilege('anon', 'public.delete_my_account()', 'execute'),
  'El rol anon no puede ejecutar delete_my_account'
);

select * from finish();
rollback;
