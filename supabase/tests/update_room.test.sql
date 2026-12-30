begin;

create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(9);

insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'ana@example.com', '{"full_name":"Ana"}'),
  ('22222222-2222-2222-2222-222222222222', 'bruno@example.com', '{"full_name":"Bruno"}');

insert into public.rooms (id, code, name, host_id) values
  (
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    'ABCDEFGH',
    'Sala original',
    '11111111-1111-1111-1111-111111111111'
  ),
  (
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    'JKMNPRST',
    'Sala con elementos',
    '11111111-1111-1111-1111-111111111111'
  );

insert into public.room_members (room_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'host'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'member'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '11111111-1111-1111-1111-111111111111', 'host');

insert into public.items (room_id, title, status, round, created_by) values (
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  'Pendiente',
  'pending',
  0,
  '11111111-1111-1111-1111-111111111111'
);

-- Un miembro no anfitrión no puede editar la sala.
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}',
  true
);

select throws_ok(
  $$ select public.update_room('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Nueva', 'fibonacci') $$,
  'P0001',
  'NOT_HOST',
  'Un miembro no anfitrión no puede editar la sala'
);

reset role;

-- El anfitrión edita nombre y mazo de una sala sin elementos.
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',
  true
);

select lives_ok(
  $$ select public.update_room('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '  Sala editada  ', 'tshirt') $$,
  'El anfitrión puede editar nombre y mazo sin elementos'
);

reset role;

select is(
  (
    select name || '/' || deck || '/' || deck_suit
      from public.rooms
     where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
  ),
  'Sala editada/tshirt/bastos',
  'El nombre se recorta y el mazo actualiza deck y deck_suit'
);

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',
  true
);

select throws_ok(
  $$ select public.update_room('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '   ', 'tshirt') $$,
  'P0001',
  'INVALID_NAME',
  'Un nombre vacío devuelve INVALID_NAME'
);
select throws_ok(
  $$ select public.update_room('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Sala editada', 'otro') $$,
  'P0001',
  'INVALID_DECK',
  'Un mazo inválido devuelve INVALID_DECK'
);
select throws_ok(
  $$ select public.update_room('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Sala con elementos', 'tshirt') $$,
  'P0001',
  'ROOM_HAS_ITEMS',
  'No se puede cambiar el mazo si la sala ya tiene elementos'
);
select lives_ok(
  $$ select public.update_room('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Sala renombrada', 'fibonacci') $$,
  'El anfitrión puede renombrar una sala con elementos manteniendo su mazo'
);

reset role;

select is(
  (
    select name || '/' || deck
      from public.rooms
     where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
  ),
  'Sala renombrada/fibonacci',
  'El nombre se actualiza aunque la sala tenga elementos'
);
select is(
  (
    select name
      from public.rooms
     where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
  ),
  'Sala editada',
  'Los intentos inválidos no modifican la sala'
);

select * from finish();
rollback;
