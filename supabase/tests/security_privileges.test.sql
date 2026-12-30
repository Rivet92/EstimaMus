begin;

create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(10);

select is(
  (
    select count(*)::int
      from pg_catalog.pg_class c
      join pg_catalog.pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public'
       and c.relkind = 'r'
       and not c.relrowsecurity
  ),
  0,
  'Todas las tablas públicas tienen RLS activada'
);

select is(
  (
    select count(*)::int
      from pg_catalog.pg_class c
      join pg_catalog.pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public'
       and c.relkind = 'r'
       and (
         has_table_privilege('anon', c.oid, 'SELECT')
         or has_table_privilege('anon', c.oid, 'INSERT')
         or has_table_privilege('anon', c.oid, 'UPDATE')
         or has_table_privilege('anon', c.oid, 'DELETE')
         or has_table_privilege('anon', c.oid, 'TRUNCATE')
         or has_table_privilege('anon', c.oid, 'REFERENCES')
         or has_table_privilege('anon', c.oid, 'TRIGGER')
       )
  ),
  0,
  'anon no tiene privilegios sobre tablas públicas'
);

select is(
  (
    select count(*)::int
      from information_schema.column_privileges
     where table_schema = 'public'
       and grantee = 'anon'
  ),
  0,
  'anon no tiene privilegios por columna en tablas públicas'
);

select is(
  (
    select count(*)::int
      from pg_catalog.pg_class c
      join pg_catalog.pg_namespace n on n.oid = c.relnamespace
     where n.nspname = 'public'
       and c.relkind = 'r'
       and (
         has_table_privilege('authenticated', c.oid, 'INSERT')
         or has_table_privilege('authenticated', c.oid, 'UPDATE')
         or has_table_privilege('authenticated', c.oid, 'DELETE')
         or has_table_privilege('authenticated', c.oid, 'TRUNCATE')
         or has_table_privilege('authenticated', c.oid, 'REFERENCES')
         or has_table_privilege('authenticated', c.oid, 'TRIGGER')
       )
  ),
  0,
  'authenticated no puede escribir directamente en tablas públicas'
);

select ok(
  not has_table_privilege('authenticated', 'public.votes', 'SELECT')
    and has_table_privilege('authenticated', 'public.items', 'SELECT')
    and has_table_privilege('authenticated', 'public.rooms', 'SELECT')
    and has_table_privilege('authenticated', 'public.room_members', 'SELECT')
    and has_column_privilege('authenticated', 'public.profiles', 'display_name', 'SELECT')
    and not has_column_privilege('authenticated', 'public.profiles', 'terms_version', 'SELECT')
    and not has_column_privilege('authenticated', 'public.profiles', 'terms_accepted_at', 'SELECT'),
  'authenticated solo lee las columnas y tablas permitidas'
);

select is(
  (
    select count(*)::int
      from pg_catalog.pg_proc p
      join pg_catalog.pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and has_function_privilege('anon', p.oid, 'EXECUTE')
  ),
  0,
  'anon no puede ejecutar ninguna función pública'
);

select is(
  (
    select count(*)::int
      from pg_catalog.pg_proc p
      join pg_catalog.pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'private'
       and has_function_privilege('authenticated', p.oid, 'EXECUTE')
  ),
  3,
  'Solo los tres helpers de RLS/Realtime son ejecutables por authenticated en private'
);

select ok(
  has_schema_privilege('authenticated', 'private', 'USAGE')
    and not has_schema_privilege('anon', 'private', 'USAGE')
    and to_regprocedure('public.require_uid()') is null
    and to_regprocedure('public.is_room_member(uuid)') is null
    and to_regprocedure('public.shares_room_with(uuid)') is null
    and to_regprocedure('public.is_room_topic_member(text)') is null,
  'Los helpers internos no están en el esquema público expuesto por la API'
);

select is(
  (
    select count(*)::int
      from pg_catalog.pg_proc p
      join pg_catalog.pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and p.proname in ('handle_new_user', 'notify_vote_cast', 'notify_room_change', 'set_updated_at')
       and (
         has_function_privilege('anon', p.oid, 'EXECUTE')
         or has_function_privilege('authenticated', p.oid, 'EXECUTE')
       )
  ),
  0,
  'Las funciones de trigger no son ejecutables por roles de API'
);

select is(
  (
    select count(*)::int
      from pg_catalog.pg_publication_tables
     where pubname = 'supabase_realtime'
       and schemaname = 'public'
  ),
  0,
  'Ninguna tabla pública está publicada en Postgres Changes'
);

select * from finish();
rollback;
