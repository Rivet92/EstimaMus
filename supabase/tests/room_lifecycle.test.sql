begin;

create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(17);

insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'ana@example.com', '{"full_name":"Ana"}'),
  ('22222222-2222-2222-2222-222222222222', 'bruno@example.com', '{"full_name":"Bruno"}'),
  ('33333333-3333-3333-3333-333333333333', 'carla@example.com', '{"full_name":"Carla"}'),
  ('44444444-4444-4444-4444-444444444444', 'diego@example.com', '{"full_name":"Diego"}');

insert into public.rooms (id, code, name, host_id)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'ABCDEFGH', 'Sala uno', '11111111-1111-1111-1111-111111111111');

insert into public.room_members (room_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'host'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'member'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333333', 'member');

insert into public.items (id, room_id, title, status, round, created_by)
values (
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  'Historia activa',
  'voting',
  1,
  '11111111-1111-1111-1111-111111111111'
);
update public.rooms set active_item_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
 where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

insert into public.votes (room_id, item_id, user_id, round, value) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 1, '5'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '33333333-3333-3333-3333-333333333333', 1, '8');

-- Sala llena: Ana + 49 miembros generados
insert into auth.users (id, email)
select gen_random_uuid(), 'miembro' || g || '@example.com'
  from generate_series(1, 49) g;

insert into public.rooms (id, code, name, host_id)
values ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'JKMNPRST', 'Sala llena', '11111111-1111-1111-1111-111111111111');

insert into public.room_members (room_id, user_id, role)
select
  'cccccccc-cccc-cccc-cccc-cccccccccccc',
  u.id,
  case when u.id = '11111111-1111-1111-1111-111111111111' then 'host' else 'member' end
  from auth.users u
 where u.id = '11111111-1111-1111-1111-111111111111'
    or u.email like 'miembro%@example.com';

-- Bruno no puede borrar la sala
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);

select throws_ok(
  $$ select public.delete_room('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') $$,
  'P0001',
  'NOT_HOST',
  'Un miembro no host no puede borrar la sala'
);

select lives_ok(
  $$ select public.leave_room('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') $$,
  'Un miembro puede salir de la sala'
);

reset role;

select is(
  (
    select count(*)::int
      from public.room_members
     where room_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
       and user_id = '22222222-2222-2222-2222-222222222222'
  ),
  0,
  'Al salir se elimina la membresía'
);
select is(
  (
    select count(*)::int
      from public.votes
     where item_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
       and user_id = '22222222-2222-2222-2222-222222222222'
  ),
  0,
  'Al salir se eliminan los votos del elemento activo'
);

-- Host no puede salir
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

select throws_ok(
  $$ select public.leave_room('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') $$,
  'P0001',
  'HOST_CANNOT_LEAVE',
  'El anfitrión no puede salir de la sala'
);
select throws_ok(
  $$ select public.leave_room('dddddddd-dddd-dddd-dddd-dddddddddddd') $$,
  'P0001',
  'ROOM_NOT_FOUND',
  'Salir de una sala inexistente devuelve ROOM_NOT_FOUND'
);

reset role;

-- No miembro no puede salir
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);

select throws_ok(
  $$ select public.leave_room('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') $$,
  'P0001',
  'NOT_MEMBER',
  'Un no miembro no puede salir'
);

reset role;

-- Host expulsa a Carla
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

select lives_ok(
  $$ select public.remove_member('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333333') $$,
  'El anfitrión puede expulsar a un miembro'
);
select throws_ok(
  $$ select public.remove_member('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111') $$,
  'P0001',
  'CANNOT_REMOVE_SELF',
  'El anfitrión no puede expulsarse a sí mismo'
);
select throws_ok(
  $$ select public.remove_member('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333333') $$,
  'P0001',
  'MEMBER_NOT_FOUND',
  'Expulsar a alguien que ya no está devuelve MEMBER_NOT_FOUND'
);

select lives_ok(
  $$ select public.delete_room('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') $$,
  'El anfitrión puede borrar la sala'
);

reset role;

select is(
  (
    select count(*)::int
      from public.room_members
     where room_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
  ),
  0,
  'Expulsar y borrar limpian las membresías'
);
select is(
  (
    select count(*)::int
      from public.items
     where room_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
  ),
  0,
  'Borrar la sala elimina sus elementos en cascada'
);
select is(
  (
    select count(*)::int
      from public.votes
     where room_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
  ),
  0,
  'Borrar la sala elimina sus votos en cascada'
);

-- join_room: formato inválido y aforo
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}', true);

select throws_ok(
  $$ select public.join_room('bad') $$,
  'P0001',
  'ROOM_NOT_FOUND',
  'Un código mal formado devuelve ROOM_NOT_FOUND'
);
select throws_ok(
  $$ select public.join_room('JKMNPRST') $$,
  'P0001',
  'ROOM_FULL',
  'Un miembro nuevo en una sala con 50 miembros recibe ROOM_FULL'
);

reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

select lives_ok(
  $$ select public.join_room('JKMNPRST') $$,
  'Un miembro existente puede volver a llamar a join_room aunque la sala esté llena'
);

reset role;

select * from finish();
rollback;
