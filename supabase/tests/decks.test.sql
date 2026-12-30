begin;

create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(28);

-- Helpers internos: no ejecutables por roles de API.
select ok(
  not has_function_privilege('authenticated', 'private.is_deck_estimate_value(text, text)', 'execute'),
  'authenticated no puede ejecutar is_deck_estimate_value'
);
select ok(
  not has_function_privilege('authenticated', 'private.is_deck_vote_value(text, text)', 'execute'),
  'authenticated no puede ejecutar is_deck_vote_value'
);
select ok(
  private.is_deck_estimate_value('tshirt', 'xl')
    and not private.is_deck_estimate_value('tshirt', '?')
    and not private.is_deck_vote_value('fibonacci_modified', '21')
    and private.is_deck_vote_value('fibonacci_modified', 'coffee'),
  'Los helpers distinguen valores de estimación, especiales y valores de otro mazo'
);

insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'ana@example.com', '{"full_name":"Ana"}'),
  ('22222222-2222-2222-2222-222222222222', 'bruno@example.com', '{"full_name":"Bruno"}');

-- La base de datos rechaza combinaciones deck/deck_suit que no se corresponden.
select throws_ok(
  $$ insert into public.rooms (code, name, deck, deck_suit, host_id)
     values (
       'WXYZ2345',
       'Sala inválida',
       'fibonacci',
       'bastos',
       '11111111-1111-1111-1111-111111111111'
     ) $$,
  '23514',
  'new row for relation "rooms" violates check constraint "rooms_deck_suit_mapping_check"',
  'No se puede crear una sala con un palo que no corresponde a su mazo'
);

-- Crear salas con cada mazo y comprobar deck + deck_suit derivado.
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',
  true
);

select is(
  (
    with created as (
      select public.create_room('Sala Fibonacci', 'fibonacci') as room
    )
    select (room).deck || '/' || (room).deck_suit from created
  ),
  'fibonacci/oros',
  'create_room con fibonacci crea sala de oros'
);
select is(
  (
    with created as (
      select public.create_room('Sala Modificada', 'fibonacci_modified') as room
    )
    select (room).deck || '/' || (room).deck_suit from created
  ),
  'fibonacci_modified/copas',
  'create_room con fibonacci_modified crea sala de copas'
);
select is(
  (
    with created as (
      select public.create_room('Sala Espadas', 'powers_of_two') as room
    )
    select (room).deck || '/' || (room).deck_suit from created
  ),
  'powers_of_two/espadas',
  'create_room con powers_of_two crea sala de espadas'
);
select is(
  (
    with created as (
      select public.create_room('Sala Tallas', 'tshirt') as room
    )
    select (room).deck || '/' || (room).deck_suit from created
  ),
  'tshirt/bastos',
  'create_room con tshirt crea sala de bastos'
);
select is(
  (
    with created as (
      select public.create_room('Sala Por Defecto') as room
    )
    select (room).deck || '/' || (room).deck_suit from created
  ),
  'fibonacci/oros',
  'create_room sin mazo usa fibonacci/oros por defecto'
);
select throws_ok(
  $$ select public.create_room('Sala Inválida', 'inventado') $$,
  'P0001',
  'INVALID_DECK',
  'create_room rechaza un mazo inválido con INVALID_DECK'
);

reset role;

-- Ítems de prueba en las salas de modificada, tallas y potencias.
insert into public.items (id, room_id, title, status, round, created_by)
select
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1',
  r.id,
  'Historia modificada',
  'voting',
  1,
  '11111111-1111-1111-1111-111111111111'
from public.rooms r
where r.name = 'Sala Modificada';

insert into public.items (id, room_id, title, status, round, created_by)
select
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2',
  r.id,
  'Historia tallas',
  'voting',
  1,
  '11111111-1111-1111-1111-111111111111'
from public.rooms r
where r.name = 'Sala Tallas';

insert into public.items (id, room_id, title, status, round, created_by)
select
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb3',
  r.id,
  'Historia potencias',
  'voting',
  1,
  '11111111-1111-1111-1111-111111111111'
from public.rooms r
where r.name = 'Sala Espadas';

update public.rooms r
   set active_item_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1'
 where r.name = 'Sala Modificada';
update public.rooms r
   set active_item_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2'
 where r.name = 'Sala Tallas';
update public.rooms r
   set active_item_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb3'
 where r.name = 'Sala Espadas';

-- Votos en sala fibonacci_modified.
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',
  true
);

select lives_ok(
  $$ select public.cast_vote('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', '20') $$,
  'En fibonacci_modified se puede votar 20'
);
select lives_ok(
  $$ select public.cast_vote('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', '?') $$,
  'En fibonacci_modified se puede votar ?'
);
select is(
  (
    select value
      from public.get_round_votes('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', 1)
     where user_id = '11111111-1111-1111-1111-111111111111'
  ),
  '?',
  'El voto especial se guarda correctamente'
);
select throws_ok(
  $$ select public.cast_vote('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', '21') $$,
  'P0001',
  'INVALID_VALUE',
  'En fibonacci_modified se rechaza 21 por ser de otro mazo'
);

-- Votos en sala tshirt.
select lives_ok(
  $$ select public.cast_vote('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'xl') $$,
  'En tshirt se puede votar xl'
);
select lives_ok(
  $$ select public.cast_vote('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'xxl') $$,
  'En tshirt se puede votar xxl'
);
select lives_ok(
  $$ select public.cast_vote('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', '?') $$,
  'En tshirt se puede votar ?'
);
select lives_ok(
  $$ select public.cast_vote('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'coffee') $$,
  'En tshirt se puede votar coffee'
);
select throws_ok(
  $$ select public.cast_vote('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', '5') $$,
  'P0001',
  'INVALID_VALUE',
  'En tshirt se rechaza un valor numérico con INVALID_VALUE'
);

-- Votos en sala powers_of_two.
select lives_ok(
  $$ select public.cast_vote('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb3', '256') $$,
  'En powers_of_two se puede votar 256'
);
select throws_ok(
  $$ select public.cast_vote('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb3', '3') $$,
  'P0001',
  'INVALID_VALUE',
  'En powers_of_two se rechaza 3 con INVALID_VALUE'
);

reset role;

-- Revelar los ítems para probar accept_estimate.
update public.items
   set status = 'revealed'
 where id in (
   'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1',
   'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2',
   'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb3'
 );

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',
  true
);

-- Estimación final en fibonacci_modified.
select throws_ok(
  $$ select public.accept_estimate('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', '34') $$,
  'P0001',
  'INVALID_SCORE',
  'accept_estimate rechaza 34 en fibonacci_modified'
);
select throws_ok(
  $$ select public.accept_estimate('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', '?') $$,
  'P0001',
  'INVALID_SCORE',
  'accept_estimate rechaza ? como estimación final'
);
select is(
  (
    select (public.accept_estimate('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb1', '40')).final_value
  ),
  '40',
  'accept_estimate guarda final_value textual 40'
);

-- Estimación final en tshirt.
select throws_ok(
  $$ select public.accept_estimate('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', '?') $$,
  'P0001',
  'INVALID_SCORE',
  'accept_estimate rechaza ? en tshirt'
);
select is(
  (
    select (public.accept_estimate('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb2', 'm')).final_value
  ),
  'm',
  'accept_estimate guarda la talla m como final_value'
);

-- Estimación final en powers_of_two.
select is(
  (
    select (public.accept_estimate('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbb3', '128')).final_value
  ),
  '128',
  'accept_estimate guarda 128 en powers_of_two'
);

-- get_my_rooms devuelve el deck de cada sala.
select is(
  (
    select string_agg(name || ':' || deck, ',' order by name)
      from public.get_my_rooms()
     where name in (
       'Sala Fibonacci',
       'Sala Modificada',
       'Sala Espadas',
       'Sala Tallas',
       'Sala Por Defecto'
     )
  ),
  'Sala Espadas:powers_of_two,Sala Fibonacci:fibonacci,Sala Modificada:fibonacci_modified,Sala Por Defecto:fibonacci,Sala Tallas:tshirt',
  'get_my_rooms devuelve el deck correcto para cada sala'
);

reset role;

select * from finish();
rollback;
