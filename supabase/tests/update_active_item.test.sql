begin;

create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(3);

insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'ana@example.com', '{"full_name":"Ana"}');

insert into public.rooms (id, code, name, host_id) values (
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  'ABCDEFGH',
  'Sala activa',
  '11111111-1111-1111-1111-111111111111'
);

insert into public.room_members (room_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'host');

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

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',
  true
);

select lives_ok(
  $$ select public.update_item('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Historia editada', 'Descripción nueva') $$,
  'El anfitrión puede editar un elemento en votación'
);

reset role;

select is(
  (
    select title || ' / ' || description
      from public.items
     where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
  ),
  'Historia editada / Descripción nueva',
  'Los cambios de título y descripción se guardan'
);
select is(
  (
    select status || ':' || round::text
      from public.items
     where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
  ),
  'voting:1',
  'Editar no cambia el estado ni la ronda'
);

select * from finish();
rollback;
