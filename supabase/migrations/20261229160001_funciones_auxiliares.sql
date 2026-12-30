-- EstimaMus · 01 — Funciones auxiliares internas.
--
-- Helpers SQL/PLpgSQL usados por las RPC, las políticas RLS y Realtime.
-- Viven en el esquema `private`, que no está expuesto por la API: no son
-- invocables directamente desde el cliente. El archivo de privilegios solo
-- concede EXECUTE a `authenticated` en los tres helpers que necesitan las
-- políticas RLS; el resto queda reservado a las funciones SECURITY DEFINER.
--
-- Depende de: 00 (tablas).

create schema if not exists private;
revoke all on schema private from public;

CREATE OR REPLACE FUNCTION private.require_uid() RETURNS uuid
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception using errcode = 'P0001', message = 'NOT_AUTHENTICATED';
  end if;
  return v_uid;
end;
$$;


CREATE OR REPLACE FUNCTION private.is_room_member(p_room_id uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select exists (
    select 1
    from public.room_members rm
    where rm.room_id = p_room_id
      and rm.user_id = auth.uid()
  );
$$;


CREATE OR REPLACE FUNCTION private.assert_room_member(p_room_id uuid, p_uid uuid) RETURNS void
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  if not exists (
    select 1
      from public.room_members rm
     where rm.room_id = p_room_id
       and rm.user_id = p_uid
  ) then
    raise exception using errcode = 'P0001', message = 'NOT_MEMBER';
  end if;
end;
$$;


CREATE OR REPLACE FUNCTION private.assert_room_host(p_room_id uuid, p_host_id uuid, p_uid uuid) RETURNS void
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_role text;
begin
  select rm.role
    into v_role
    from public.room_members rm
   where rm.room_id = p_room_id
     and rm.user_id = p_uid;
  if not found then
    raise exception using errcode = 'P0001', message = 'NOT_MEMBER';
  end if;
  if v_role <> 'host' or p_host_id <> p_uid then
    raise exception using errcode = 'P0001', message = 'NOT_HOST';
  end if;
end;
$$;


CREATE OR REPLACE FUNCTION private.shares_room_with(p_user_id uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select coalesce(
    p_user_id = auth.uid()
    or exists (
      select 1
        from public.room_members mine
        join public.room_members other
          on other.room_id = mine.room_id
       where mine.user_id = auth.uid()
         and other.user_id = p_user_id
    ),
    false
  );
$$;


CREATE OR REPLACE FUNCTION private.is_room_topic_member(p_topic text) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select coalesce(
    exists (
      select 1
        from public.room_members rm
       where rm.user_id = auth.uid()
         and p_topic = 'room:' || rm.room_id::text
    ),
    false
  );
$$;


CREATE OR REPLACE FUNCTION private.is_deck_estimate_value(p_deck text, p_value text) RETURNS boolean
    LANGUAGE sql IMMUTABLE
    SET search_path TO ''
    AS $$
  select
    p_value is not null
    and case p_deck
      when 'fibonacci' then p_value in (
        '1', '2', '3', '5', '8', '13', '21', '34', '55', '89', '144', '233'
      )
      when 'fibonacci_modified' then p_value in (
        '1', '2', '3', '5', '8', '13', '20', '40', '100'
      )
      when 'powers_of_two' then p_value in (
        '1', '2', '4', '8', '16', '32', '64', '128', '256'
      )
      when 'tshirt' then p_value in (
        'xs', 's', 'm', 'l', 'xl', 'xxl', 'xxxl'
      )
      else false
    end;
$$;


CREATE OR REPLACE FUNCTION private.is_deck_vote_value(p_deck text, p_value text) RETURNS boolean
    LANGUAGE sql IMMUTABLE
    SET search_path TO ''
    AS $$
  select
    private.is_deck_estimate_value(p_deck, p_value)
    or coalesce(p_value in ('?', 'coffee'), false);
$$;


CREATE OR REPLACE FUNCTION private.normalize_item_fields(p_title text, p_description text) RETURNS TABLE(title text, description text)
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_title text;
  v_description text;
begin
  v_title := pg_catalog.btrim(coalesce(p_title, ''));
  if pg_catalog.char_length(v_title) < 1 or pg_catalog.char_length(v_title) > 200 then
    raise exception using errcode = 'P0001', message = 'INVALID_TITLE';
  end if;

  v_description := pg_catalog.btrim(coalesce(p_description, ''));
  if v_description = '' then
    v_description := null;
  end if;
  if v_description is not null and pg_catalog.char_length(v_description) > 2000 then
    raise exception using errcode = 'P0001', message = 'INVALID_DESCRIPTION';
  end if;

  return query select v_title, v_description;
end;
$$;


CREATE OR REPLACE FUNCTION private.generate_room_code() RETURNS text
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_alphabet constant text := '23456789ABCDEFGHJKMNPQRSTVWXYZ';
  v_code text := '';
  v_bytes bytea;
  v_byte integer;
begin
  while pg_catalog.char_length(v_code) < 8 loop
    v_bytes := extensions.gen_random_bytes(16);
    for v_index in 0..15 loop
      if pg_catalog.char_length(v_code) < 8 then
        v_byte := pg_catalog.get_byte(v_bytes, v_index);
        if v_byte < 240 then
          v_code := v_code
            || pg_catalog.substr(v_alphabet, (v_byte % 30) + 1, 1);
        end if;
      end if;
    end loop;
  end loop;
  return v_code;
end;
$$;


CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;
