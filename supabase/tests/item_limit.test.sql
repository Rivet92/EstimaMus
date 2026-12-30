begin;

create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(2);

insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'ana@example.com', '{"full_name":"Ana"}');

insert into public.rooms (id, code, name, host_id)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'ABCDEFGH', 'Sala llena', '11111111-1111-1111-1111-111111111111');

insert into public.room_members (room_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'host');

insert into public.items (room_id, title, created_by)
select 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Elemento ' || g, '11111111-1111-1111-1111-111111111111'
  from generate_series(1, 199) g;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

select lives_ok(
  $$ select public.create_item('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Elemento 200') $$,
  'Se puede crear el elemento número 200'
);
select throws_ok(
  $$ select public.create_item('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Elemento 201') $$,
  'P0001',
  'ROOM_ITEM_LIMIT',
  'El elemento 201 se rechaza con ROOM_ITEM_LIMIT'
);

select * from finish();
rollback;
