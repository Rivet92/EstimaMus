begin;

create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(23);

-- Semilla como superusuario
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
  'Historia de prueba',
  'voting',
  1,
  '11111111-1111-1111-1111-111111111111'
);
update public.rooms
   set active_item_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
 where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

insert into public.votes (room_id, item_id, user_id, round, value) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '11111111-1111-1111-1111-111111111111', 1, '3'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '22222222-2222-2222-2222-222222222222', 1, '5');

-- Miembro A durante voting
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

select throws_ok(
  $$ select * from public.votes $$,
  '42501',
  null,
  'authenticated no puede leer la tabla votes directamente'
);
select is(
  (select count(*)::int from public.get_round_votes('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 1)),
  2,
  'get_round_votes devuelve a todos los votantes'
);
select is(
  (select value from public.get_round_votes('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 1) where user_id = '11111111-1111-1111-1111-111111111111'),
  '3',
  'get_round_votes devuelve el valor propio'
);
select is(
  (select value from public.get_round_votes('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 1) where user_id = '22222222-2222-2222-2222-222222222222'),
  null::text,
  'get_round_votes enmascara el valor ajeno durante voting'
);
select throws_ok(
  $$ select * from public.get_round_votes('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 0) $$,
  'P0001',
  'INVALID_STATE',
  'get_round_votes rechaza round inválido'
);

reset role;

-- No miembro C durante voting
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);

select throws_ok(
  $$ select * from public.get_round_votes('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 1) $$,
  'P0001',
  'NOT_MEMBER',
  'Un no miembro no puede usar get_round_votes'
);

reset role;

-- Host revela la ronda 1
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select lives_ok(
  $$ select public.reveal_item('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb') $$,
  'El host revela la ronda 1'
);
select is(
  (select value from public.get_round_votes('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 1) where user_id = '22222222-2222-2222-2222-222222222222'),
  '5',
  'Tras revelar, get_round_votes devuelve el valor ajeno de la ronda actual'
);

-- Nueva ronda 2: ambos votan y el host pospone mientras está en voting.
select lives_ok(
  $$ select public.new_round('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb') $$,
  'El host abre la ronda 2'
);
select lives_ok(
  $$ select public.cast_vote('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '8') $$,
  'Ana vota en la ronda 2'
);

reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select lives_ok(
  $$ select public.cast_vote('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '13') $$,
  'Bruno vota en la ronda 2'
);
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select lives_ok(
  $$ select public.postpone_item('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb') $$,
  'El host pospone la ronda 2 sin revelarla'
);
reset role;

select is(
  (
    select count(*)::int
      from public.votes
     where item_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
       and round = 2
  ),
  0,
  'Posponer desde voting descarta los votos de esa ronda'
);

-- Reiniciar (ronda 3), votar y revelar: la ronda 1 antigua no debe reaparecer.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select lives_ok(
  $$ select public.start_item('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb') $$,
  'El host inicia la ronda 3'
);
select lives_ok(
  $$ select public.cast_vote('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '2') $$,
  'Ana vota en la ronda 3'
);
reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select lives_ok(
  $$ select public.cast_vote('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '?') $$,
  'Bruno vota en la ronda 3'
);
reset role;

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select lives_ok(
  $$ select public.reveal_item('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb') $$,
  'El host revela la ronda 3'
);
select is(
  (select value from public.get_round_votes('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 1) where user_id = '22222222-2222-2222-2222-222222222222'),
  null::text,
  'Al revelar la ronda 3, una ronda anterior no se desenmascara'
);
select is(
  (select value from public.get_round_votes('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 3) where user_id = '22222222-2222-2222-2222-222222222222'),
  '?',
  'La ronda actual revelada sí se desenmascara'
);
select throws_ok(
  $$ select * from public.get_item_rounds('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb') $$,
  'P0001',
  'INVALID_STATE',
  'El historial completo sigue bloqueado hasta estimar'
);
select lives_ok(
  $$ select public.accept_estimate('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '8') $$,
  'El host acepta la estimación'
);
select is(
  (select value from public.get_round_votes('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 1) where user_id = '22222222-2222-2222-2222-222222222222'),
  '5',
  'Con el elemento estimado se revela el historial de la ronda 1'
);
select is(
  (
    select count(*)::int
      from public.get_item_rounds('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb')
  ),
  4,
  'El historial estimado contiene solo las rondas 1 y 3'
);

select * from finish();
rollback;
