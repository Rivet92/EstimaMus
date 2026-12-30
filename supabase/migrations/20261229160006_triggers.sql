-- EstimaMus · 06 — Triggers.
--
-- Mantiene updated_at al día, crea automáticamente el perfil público cuando
-- Supabase Auth inserta una fila en auth.users (primer inicio de sesión) y
-- emite avisos privados por Realtime a la sala cuando cambian salas, miembros,
-- elementos o votos. Los avisos no llevan datos de filas: solo roomId y el
-- tipo de cambio, para que el cliente invalide y recargue bajo RLS.
--
-- Depende de: 00 (tablas) y 01 (set_updated_at).

-- =============================================================================
-- Creación automática de perfiles al registrarse
-- =============================================================================

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_key text;
  v_candidate text;
  v_display_name text;
  v_avatar_url text;
begin
  foreach v_key in array array['full_name', 'name', 'user_name', 'preferred_username'] loop
    v_candidate := pg_catalog.btrim(
      pg_catalog.regexp_replace(coalesce(v_meta ->> v_key, ''), '[[:cntrl:]]', '', 'g')
    );
    if v_candidate <> '' then
      v_display_name := pg_catalog.left(v_candidate, 80);
      exit;
    end if;
  end loop;
  v_display_name := coalesce(v_display_name, 'Jugador');

  v_avatar_url := nullif(pg_catalog.btrim(coalesce(v_meta ->> 'avatar_url', '')), '');
  if v_avatar_url is null then
    v_avatar_url := nullif(pg_catalog.btrim(coalesce(v_meta ->> 'picture', '')), '');
  end if;
  if v_avatar_url is not null
     and (
       pg_catalog.char_length(v_avatar_url) > 500
       or v_avatar_url !~ '^https?://'
     ) then
    v_avatar_url := null;
  end if;

  insert into public.profiles (id, display_name, avatar_url)
  values (new.id, v_display_name, v_avatar_url)
  on conflict (id) do nothing;

  return new;
end;
$$;


drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();


-- =============================================================================
-- updated_at automático
-- =============================================================================

CREATE TRIGGER items_set_updated_at BEFORE UPDATE ON public.items FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


CREATE TRIGGER profiles_set_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


CREATE TRIGGER rooms_set_updated_at BEFORE UPDATE ON public.rooms FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


CREATE TRIGGER votes_set_updated_at BEFORE UPDATE ON public.votes FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


-- =============================================================================
-- Aviso de voto emitido (broadcast al canal privado room:<room_id>)
-- =============================================================================

create or replace function public.notify_vote_cast() returns trigger
    language plpgsql security definer
    set search_path to ''
    as $$
begin
  if new.user_id is null then
    return new;
  end if;

  perform realtime.send(
    jsonb_build_object(
      'roomId', new.room_id,
      'itemId', new.item_id,
      'round', new.round,
      'userId', new.user_id
    ),
    'vote_cast',
    'room:' || new.room_id::text,
    true
  );
  return new;
end;
$$;


drop trigger if exists votes_notify_cast on public.votes;
create trigger votes_notify_cast
  after insert or update of value, round on public.votes
  for each row execute function public.notify_vote_cast();


-- =============================================================================
-- Avisos de cambios de sala, miembros y elementos (sin datos de fila)
-- =============================================================================

create or replace function public.notify_room_change() returns trigger
    language plpgsql security definer
    set search_path to ''
    as $$
declare
  v_room_id uuid;
  v_scope text;
  v_refresh_votes boolean := false;
begin
  if tg_table_name = 'rooms' then
    if tg_op = 'DELETE' then
      v_room_id := old.id;
      v_scope := 'room_deleted';
    else
      v_room_id := new.id;
      v_scope := 'room';
    end if;
  elsif tg_table_name = 'room_members' then
    if tg_op = 'DELETE' then
      v_room_id := old.room_id;
    else
      v_room_id := new.room_id;
    end if;
    v_scope := 'members';
  elsif tg_table_name = 'items' then
    if tg_op = 'DELETE' then
      v_room_id := old.room_id;
    else
      v_room_id := new.room_id;
    end if;
    v_scope := 'items';
    v_refresh_votes := (tg_op = 'UPDATE');
  else
    return null;
  end if;

  if v_room_id is not null then
    perform realtime.send(
      jsonb_build_object(
        'roomId', v_room_id,
        'scope', v_scope,
        'refreshVotes', v_refresh_votes
      ),
      'room_event',
      'room:' || v_room_id::text,
      true
    );
  end if;

  return null;
end;
$$;


drop trigger if exists rooms_notify_change on public.rooms;
create trigger rooms_notify_change
  after update or delete on public.rooms
  for each row execute function public.notify_room_change();

drop trigger if exists room_members_notify_change on public.room_members;
create trigger room_members_notify_change
  after insert or update or delete on public.room_members
  for each row execute function public.notify_room_change();

drop trigger if exists items_notify_change on public.items;
create trigger items_notify_change
  after insert or update or delete on public.items
  for each row execute function public.notify_room_change();
