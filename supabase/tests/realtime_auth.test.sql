begin;

create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(11);

insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'ana@example.com', '{"full_name":"Ana"}'),
  ('22222222-2222-2222-2222-222222222222', 'bruno@example.com', '{"full_name":"Bruno"}');

insert into public.rooms (id, code, name, host_id)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'ABCDEFGH', 'Sala test', '11111111-1111-1111-1111-111111111111');

insert into public.room_members (room_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'host');

-- Miembro A
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);

select ok(
  private.is_room_topic_member('room:aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  'Un miembro es autorizado en el topic de su sala'
);
select is(
  private.is_room_topic_member('room:bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'),
  false,
  'Un miembro no es autorizado en el topic de otra sala'
);
select is(
  private.is_room_topic_member('room:no-es-un-uuid'),
  false,
  'Un topic con formato inválido se rechaza sin lanzar error'
);

reset role;

-- Usuario B sin sala
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);

select is(
  private.is_room_topic_member('room:aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  false,
  'Un no miembro no es autorizado en el topic de la sala'
);

reset role;

select is(
  (
    select count(*)::int
      from pg_catalog.pg_policies
     where schemaname = 'realtime'
       and tablename = 'messages'
       and policyname in ('realtime_room_members_select', 'realtime_room_members_insert')
  ),
  2,
  'Existen las políticas de SELECT e INSERT sobre realtime.messages'
);
select is(
  (
    select count(*)::int
      from pg_catalog.pg_publication_tables
     where pubname = 'supabase_realtime'
       and schemaname = 'public'
       and tablename in ('rooms', 'room_members', 'items', 'votes')
  ),
  0,
  'Ninguna tabla pública se publica en Postgres Changes'
);
select ok(
  (
    select relrowsecurity
      from pg_catalog.pg_class
     where oid = 'realtime.messages'::regclass
  ),
  'RLS sigue activada en realtime.messages'
);
select ok(
  (
    select with_check like '%presence%'
      from pg_catalog.pg_policies
     where schemaname = 'realtime'
       and tablename = 'messages'
       and policyname = 'realtime_room_members_insert'
  ),
  'La política INSERT de realtime.messages queda limitada a presence'
);
select ok(
  exists (
    select 1
      from pg_catalog.pg_trigger t
     where t.tgrelid = 'public.rooms'::regclass
       and t.tgname = 'rooms_notify_change'
       and not t.tgisinternal
  ),
  'Existe el trigger de aviso de cambios de sala'
);
select ok(
  exists (
    select 1
      from pg_catalog.pg_trigger t
     where t.tgrelid = 'public.room_members'::regclass
       and t.tgname = 'room_members_notify_change'
       and not t.tgisinternal
  ),
  'Existe el trigger de aviso de cambios de miembros'
);
select ok(
  exists (
    select 1
      from pg_catalog.pg_trigger t
     where t.tgrelid = 'public.items'::regclass
       and t.tgname = 'items_notify_change'
       and not t.tgisinternal
  ),
  'Existe el trigger de aviso de cambios de elementos'
);

select * from finish();
rollback;
