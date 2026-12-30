begin;

create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(20);

insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'ana@example.com', '{"full_name":"Ana"}'),
  ('22222222-2222-2222-2222-222222222222', 'bruno@example.com', '{"full_name":"Bruno"}');

-- Ana edita su nombre visible: se recorta y solo cambia su perfil.
set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',
  true
);
select lives_ok(
  $$ select public.update_my_profile('  Ana Editada  ') $$,
  'La persona autenticada puede editar su nombre visible'
);
reset role;

select is(
  (select display_name from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  'Ana Editada',
  'El nombre visible se guarda recortado'
);

select is(
  (select display_name from public.profiles where id = '22222222-2222-2222-2222-222222222222'),
  'Bruno',
  'Editar el perfil propio no modifica el de otra persona'
);

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',
  true
);

select throws_ok(
  $$ select public.update_my_profile('') $$,
  'P0001',
  'INVALID_DISPLAY_NAME',
  'Un nombre vacío devuelve INVALID_DISPLAY_NAME'
);
select throws_ok(
  $$ select public.update_my_profile('    ') $$,
  'P0001',
  'INVALID_DISPLAY_NAME',
  'Un nombre solo de espacios devuelve INVALID_DISPLAY_NAME'
);
select throws_ok(
  $$ select public.update_my_profile(repeat('a', 81)) $$,
  'P0001',
  'INVALID_DISPLAY_NAME',
  'Un nombre de más de 80 caracteres devuelve INVALID_DISPLAY_NAME'
);
select throws_ok(
  $$ select public.update_my_profile(E'Ana\tPérez') $$,
  'P0001',
  'INVALID_DISPLAY_NAME',
  'Un nombre con caracteres de control devuelve INVALID_DISPLAY_NAME'
);

select lives_ok(
  $$ select public.accept_terms('2026-12-29') $$,
  'La persona autenticada puede aceptar la versión vigente de los términos'
);
reset role;

select is(
  (select terms_version from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  '2026-12-29',
  'La versión aceptada queda registrada en el perfil'
);

select ok(
  (
    select terms_accepted_at is not null
      from public.profiles
     where id = '11111111-1111-1111-1111-111111111111'
  ),
  'La fecha de aceptación queda registrada en el perfil'
);

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',
  true
);

select throws_ok(
  $$ select public.accept_terms('') $$,
  'P0001',
  'INVALID_TERMS_VERSION',
  'Una versión vacía devuelve INVALID_TERMS_VERSION'
);
select throws_ok(
  $$ select public.accept_terms('versión 1') $$,
  'P0001',
  'INVALID_TERMS_VERSION',
  'Una versión con formato inválido devuelve INVALID_TERMS_VERSION'
);
select is(
  (select terms_version from public.get_my_profile()),
  '2026-12-29',
  'get_my_profile devuelve la versión de términos propia'
);
select ok(
  (select terms_accepted_at is not null from public.get_my_profile()),
  'get_my_profile devuelve la fecha de aceptación propia'
);
select throws_ok(
  $$ select terms_version from public.profiles where id = '11111111-1111-1111-1111-111111111111' $$,
  '42501',
  null,
  'authenticated no puede leer terms_version ni de su propio perfil por tabla'
);

select set_config('test.export_terms', public.export_my_data()::text, true);

-- Sin claims de sesión, ambas RPC rechazan la llamada.
select set_config('request.jwt.claims', '', true);
select throws_ok(
  $$ select public.update_my_profile('Sin sesión') $$,
  'P0001',
  'NOT_AUTHENTICATED',
  'update_my_profile sin usuario autenticado devuelve NOT_AUTHENTICATED'
);
select throws_ok(
  $$ select public.accept_terms('2026-12-29') $$,
  'P0001',
  'NOT_AUTHENTICATED',
  'accept_terms sin usuario autenticado devuelve NOT_AUTHENTICATED'
);
reset role;

select is(
  current_setting('test.export_terms')::jsonb #>> '{profile,terms_version}',
  '2026-12-29',
  'La exportación incluye la versión de términos aceptada'
);

select ok(
  (current_setting('test.export_terms')::jsonb #>> '{profile,terms_accepted_at}') is not null,
  'La exportación incluye la fecha de aceptación de términos'
);

select ok(
  not has_function_privilege('anon', 'public.get_my_profile()', 'execute'),
  'El rol anon no puede ejecutar get_my_profile'
);

select * from finish();
rollback;
