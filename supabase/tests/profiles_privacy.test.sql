begin;

create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(15);

-- Usuarios y sala compartida
insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'ana@example.com', '{"full_name":"Ana"}'),
  ('22222222-2222-2222-2222-222222222222', 'bruno@example.com', '{"name":"Bruno"}'),
  ('33333333-3333-3333-3333-333333333333', 'carla@example.com', '{"preferred_username":"Carla"}');

insert into public.rooms (id, code, name, host_id)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'ABCDEFGH', 'Sala test', '11111111-1111-1111-1111-111111111111');

insert into public.room_members (room_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'host'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'member');

select ok(
  has_column_privilege('authenticated', 'public.profiles', 'display_name', 'SELECT')
    and has_column_privilege('authenticated', 'public.profiles', 'avatar_url', 'SELECT'),
  'authenticated puede leer las columnas públicas del perfil'
);
select ok(
  not has_column_privilege('authenticated', 'public.profiles', 'terms_version', 'SELECT')
    and not has_column_privilege('authenticated', 'public.profiles', 'terms_accepted_at', 'SELECT'),
  'authenticated no puede leer términos ni fechas del perfil por columna'
);

-- A ve su perfil y el de su compañero de sala, no el de C
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

select is(
  (select count(*)::int from public.profiles where id in (
    '11111111-1111-1111-1111-111111111111',
    '22222222-2222-2222-2222-222222222222'
  )),
  2,
  'Un miembro ve su perfil y el de alguien con quien comparte sala'
);
select is(
  (select count(*)::int from public.profiles where id = '33333333-3333-3333-3333-333333333333'),
  0,
  'Un miembro no ve perfiles ajenos a sus salas'
);
select throws_ok(
  $$ select terms_version from public.profiles where id = '22222222-2222-2222-2222-222222222222' $$,
  '42501',
  null,
  'Un miembro no puede leer terms_version de su compañero'
);

reset role;

-- C no comparte sala: no ve perfiles de A/B, sí el suyo
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}', true);

select is(
  (select count(*)::int from public.profiles where id in (
    '11111111-1111-1111-1111-111111111111',
    '22222222-2222-2222-2222-222222222222'
  )),
  0,
  'Un usuario sin salas compartidas no ve perfiles ajenos'
);
select is(
  (select count(*)::int from public.profiles where id = '33333333-3333-3333-3333-333333333333'),
  1,
  'Un usuario siempre ve su propio perfil'
);

reset role;

-- Altas nuevas y validaciones del trigger
insert into auth.users (id, email, raw_user_meta_data) values (
  '44444444-4444-4444-4444-444444444444',
  'secreto@example.com',
  jsonb_build_object('full_name', repeat('A', 100), 'picture', 'javascript:alert(1)')
);
insert into auth.users (id, email, raw_user_meta_data) values (
  '55555555-5555-5555-5555-555555555555',
  'otro@example.com',
  '{}'::jsonb
);
insert into auth.users (id, email, raw_user_meta_data) values (
  '66666666-6666-6666-6666-666666666666',
  'avatar@example.com',
  '{"full_name":"Diego","picture":"https://example.com/a.png"}'::jsonb
);

select is(
  (select pg_catalog.char_length(display_name) from public.profiles where id = '44444444-4444-4444-4444-444444444444'),
  80,
  'El display_name de un alta se trunca a 80 caracteres'
);
select is(
  (select avatar_url from public.profiles where id = '44444444-4444-4444-4444-444444444444'),
  null::text,
  'Un avatar_url no http(s) se guarda como NULL'
);
select is(
  (select display_name from public.profiles where id = '55555555-5555-5555-5555-555555555555'),
  'Jugador',
  'Sin metadatos de nombre se usa Jugador, no el email'
);
select isnt(
  (select display_name from public.profiles where id = '55555555-5555-5555-5555-555555555555'),
  'otro',
  'El nombre visible no se deriva del prefijo del email'
);
select is(
  (select avatar_url from public.profiles where id = '66666666-6666-6666-6666-666666666666'),
  'https://example.com/a.png',
  'Un avatar_url https válido se conserva'
);
select lives_ok(
  $$ insert into auth.users (id, email, raw_user_meta_data)
     values (
       '77777777-7777-7777-7777-777777777777',
       'control@example.com',
       '{"full_name":"Eva\u0001Pérez"}'::jsonb
     ) $$,
  'El alta con caracteres de control en el nombre no falla'
);
select is(
  (select display_name from public.profiles where id = '77777777-7777-7777-7777-777777777777'),
  'EvaPérez',
  'El trigger elimina caracteres de control del nombre visible'
);
select throws_ok(
  $$ update public.profiles set display_name = repeat('B', 81) where id = '66666666-6666-6666-6666-666666666666' $$,
  '23514',
  null,
  'La tabla rechaza display_name de más de 80 caracteres'
);

select * from finish();
rollback;
