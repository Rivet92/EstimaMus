begin;

create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(4);

insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'ana@example.com', '{"full_name":"Ana"}'),
  ('22222222-2222-2222-2222-222222222222', 'bruno@example.com', '{"full_name":"Bruno"}');

insert into public.rooms (id, code, name, host_id) values (
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  'ABCDEFGH',
  'Sala activa',
  '11111111-1111-1111-1111-111111111111'
);

insert into public.room_members (room_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'host'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'member');

insert into public.items (id, room_id, title, status, round, created_by) values (
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  'Historia activa',
  'voting',
  1,
  '11111111-1111-1111-1111-111111111111'
);

update public.rooms
   set active_item_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
 where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

insert into public.votes (room_id, item_id, user_id, round, value) values (
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  '22222222-2222-2222-2222-222222222222',
  1,
  '5'
);

-- Un miembro no anfitrión no puede borrar un elemento activo.
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}',
  true
);
select throws_ok(
  $$ select public.delete_item('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb') $$,
  'P0001',
  'NOT_HOST',
  'Un miembro no anfitrión no puede borrar el elemento activo'
);

-- El anfitrión sí puede borrarlo.
reset role;
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',
  true
);
select lives_ok(
  $$ select public.delete_item('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb') $$,
  'El anfitrión puede borrar el elemento activo'
);
reset role;

select is(
  (
    select count(*)::int
      from public.items
     where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
  ),
  0,
  'El elemento activo desaparece'
);
select is(
  (
    select active_item_id
      from public.rooms
     where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
  ),
  null::uuid,
  'La sala queda sin elemento activo'
);

select * from finish();
rollback;
