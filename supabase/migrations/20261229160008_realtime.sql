-- EstimaMus · 08 — Realtime: canales privados y publicación.
--
-- Autoriza a las personas miembro a escuchar el canal privado `room:<uuid>` y a
-- publicar únicamente su presencia. Los avisos de cambios de sala, miembros,
-- elementos y votos los emiten triggers del servidor con realtime.send() al
-- mismo topic privado; los clientes no pueden emitir broadcasts.
--
-- Las tablas públicas NO se publican en Postgres Changes: Supabase no aplica RLS
-- a los eventos DELETE y podrían filtrarse claves ajenas entre salas. La
-- invalidación se hace con broadcasts mínimos y cada cliente recarga bajo RLS.
--
-- Depende de: 00 (tablas), 01 (helpers) y 06 (triggers).

drop policy if exists realtime_room_members_select on realtime.messages;
create policy realtime_room_members_select
  on realtime.messages
  for select
  to authenticated
  using (
    private.is_room_topic_member(realtime.topic())
    and realtime.messages.extension in ('broadcast', 'presence')
  );

drop policy if exists realtime_room_members_insert on realtime.messages;
create policy realtime_room_members_insert
  on realtime.messages
  for insert
  to authenticated
  with check (
    private.is_room_topic_member(realtime.topic())
    and realtime.messages.extension = 'presence'
  );

-- La publicación puede existir aunque no publique ninguna tabla: los avisos van
-- por Broadcast. Se retiran explícitamente si quedaron de una versión anterior.
do $$
declare
  v_table text;
begin
  if not exists (
    select 1 from pg_catalog.pg_publication where pubname = 'supabase_realtime'
  ) then
    create publication supabase_realtime;
  end if;

  foreach v_table in array array['rooms', 'room_members', 'items', 'votes'] loop
    if exists (
      select 1
      from pg_catalog.pg_publication_tables
      where pubname = 'supabase_realtime'
        and schemaname = 'public'
        and tablename = v_table
    ) then
      execute pg_catalog.format(
        'alter publication supabase_realtime drop table public.%I',
        v_table
      );
    end if;
  end loop;
end;
$$;
