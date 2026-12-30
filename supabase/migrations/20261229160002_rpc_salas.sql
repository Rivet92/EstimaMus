-- EstimaMus · 02 — RPC de salas y membresías.
--
-- Crear, unirse, listar, editar, abandonar y eliminar salas, además de expulsar
-- miembros y transferir el rol de anfitrión. Todas las funciones son SECURITY DEFINER con search_path vacío y
-- comprueban rol/membresía en el servidor.
--
-- Depende de: 00 (tablas) y 01 (helpers).

CREATE OR REPLACE FUNCTION public.create_room(p_name text, p_deck text DEFAULT 'fibonacci'::text) RETURNS public.rooms
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_uid uuid := private.require_uid();
  v_name text;
  v_deck text;
  v_suit text;
  v_inserted boolean := false;
  v_room public.rooms%rowtype;
begin
  v_name := pg_catalog.btrim(coalesce(p_name, ''));
  if pg_catalog.char_length(v_name) < 1 or pg_catalog.char_length(v_name) > 80 then
    raise exception using errcode = 'P0001', message = 'INVALID_NAME';
  end if;

  v_deck := coalesce(p_deck, '');
  v_suit := case v_deck
    when 'fibonacci' then 'oros'
    when 'fibonacci_modified' then 'copas'
    when 'powers_of_two' then 'espadas'
    when 'tshirt' then 'bastos'
    else null
  end;
  if v_suit is null then
    raise exception using errcode = 'P0001', message = 'INVALID_DECK';
  end if;

  -- Límite anti-abuso: máximo 10 salas creadas por anfitrión en la última hora.
  if (
    select count(*)
      from public.rooms r
     where r.host_id = v_uid
       and r.created_at > pg_catalog.now() - interval '1 hour'
  ) >= 10 then
    raise exception using errcode = 'P0001', message = 'TOO_MANY_ROOMS';
  end if;

  for attempt in 1..20 loop
    begin
      insert into public.rooms (code, name, deck_suit, deck, host_id)
      values (private.generate_room_code(), v_name, v_suit, v_deck, v_uid)
      returning * into v_room;
      v_inserted := true;
      exit;
    exception
      when unique_violation then
        v_inserted := false;
    end;
  end loop;

  if not v_inserted then
    raise exception using errcode = 'P0001', message = 'CODE_GENERATION_FAILED';
  end if;

  insert into public.room_members (room_id, user_id, role)
  values (v_room.id, v_uid, 'host');

  return v_room;
end;
$$;


CREATE OR REPLACE FUNCTION public.join_room(p_code text) RETURNS public.rooms
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$
declare
  v_uid uuid := private.require_uid();
  v_code text;
  v_room public.rooms%rowtype;
  v_rows integer := 0;
  v_is_member boolean;
begin
  v_code := pg_catalog.upper(pg_catalog.btrim(coalesce(p_code, '')));
  if v_code !~ '^[23456789ABCDEFGHJKMNPQRSTVWXYZ]{8}$' then
    raise exception using errcode = 'P0001', message = 'ROOM_NOT_FOUND';
  end if;

  select r.*
    into v_room
    from public.rooms r
   where r.code = v_code
     for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ROOM_NOT_FOUND';
  end if;

  select exists (
    select 1
      from public.room_members rm
     where rm.room_id = v_room.id
       and rm.user_id = v_uid
  )
  into v_is_member;

  if not v_is_member then
    if (
      select count(*)
        from public.room_members rm
       where rm.room_id = v_room.id
    ) >= 50 then
      raise exception using errcode = 'P0001', message = 'ROOM_FULL';
    end if;
  end if;

  insert into public.room_members (room_id, user_id, role)
  values (v_room.id, v_uid, 'member')
  on conflict (room_id, user_id) do nothing;

  get diagnostics v_rows = row_count;
  if v_rows > 0 then
    update public.rooms
       set updated_at = pg_catalog.now()
     where id = v_room.id
    returning * into v_room;
  end if;

  return v_room;
end;
$_$;


CREATE OR REPLACE FUNCTION public.get_my_rooms() RETURNS TABLE(id uuid, code text, name text, deck_suit text, deck text, host_id uuid, active_item_id uuid, created_at timestamp with time zone, role text, joined_at timestamp with time zone, item_count integer, estimated_count integer, last_activity_at timestamp with time zone)
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_uid uuid := private.require_uid();
begin
  return query
  select q.*
    from (
      select
        r.id,
        r.code,
        r.name,
        r.deck_suit,
        r.deck,
        r.host_id,
        r.active_item_id,
        r.created_at,
        rm.role,
        rm.joined_at,
        (
          select count(*)::integer
            from public.items i
           where i.room_id = r.id
        ) as item_count,
        (
          select count(*)::integer
            from public.items i
           where i.room_id = r.id
             and i.status = 'estimated'
        ) as estimated_count,
        greatest(
          r.updated_at,
          rm.joined_at,
          coalesce(
            (
              select max(greatest(i.created_at, i.updated_at))
                from public.items i
               where i.room_id = r.id
            ),
            r.updated_at
          )
        ) as last_activity_at
      from public.room_members rm
      join public.rooms r on r.id = rm.room_id
      where rm.user_id = v_uid
    ) q
   order by q.last_activity_at desc, q.joined_at desc, q.id;
end;
$$;


CREATE OR REPLACE FUNCTION public.update_room(p_room_id uuid, p_name text, p_deck text DEFAULT NULL::text) RETURNS public.rooms
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_uid uuid := private.require_uid();
  v_room public.rooms%rowtype;
  v_name text;
  v_deck text;
  v_suit text;
begin
  select r.*
    into v_room
    from public.rooms r
   where r.id = p_room_id
     for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ROOM_NOT_FOUND';
  end if;

  perform private.assert_room_host(p_room_id, v_room.host_id, v_uid);

  v_name := pg_catalog.btrim(coalesce(p_name, ''));
  if pg_catalog.char_length(v_name) < 1 or pg_catalog.char_length(v_name) > 80 then
    raise exception using errcode = 'P0001', message = 'INVALID_NAME';
  end if;

  v_deck := coalesce(p_deck, v_room.deck);
  v_suit := case v_deck
    when 'fibonacci' then 'oros'
    when 'fibonacci_modified' then 'copas'
    when 'powers_of_two' then 'espadas'
    when 'tshirt' then 'bastos'
    else null
  end;
  if v_suit is null then
    raise exception using errcode = 'P0001', message = 'INVALID_DECK';
  end if;

  if v_deck <> v_room.deck and exists (
    select 1
      from public.items i
     where i.room_id = p_room_id
  ) then
    raise exception using errcode = 'P0001', message = 'ROOM_HAS_ITEMS';
  end if;

  update public.rooms
     set name = v_name,
         deck = v_deck,
         deck_suit = v_suit
   where id = p_room_id
  returning * into v_room;

  return v_room;
end;
$$;


CREATE OR REPLACE FUNCTION public.leave_room(p_room_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_uid uuid := private.require_uid();
  v_room public.rooms%rowtype;
  v_role text;
begin
  select r.*
    into v_room
    from public.rooms r
   where r.id = p_room_id
     for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ROOM_NOT_FOUND';
  end if;

  select rm.role
    into v_role
    from public.room_members rm
   where rm.room_id = p_room_id
     and rm.user_id = v_uid;
  if not found then
    raise exception using errcode = 'P0001', message = 'NOT_MEMBER';
  end if;

  if v_role = 'host' or v_room.host_id = v_uid then
    raise exception using errcode = 'P0001', message = 'HOST_CANNOT_LEAVE';
  end if;

  delete from public.votes v
   using public.items i
   where v.item_id = i.id
     and i.room_id = p_room_id
     and i.status in ('voting', 'revealed')
     and v.user_id = v_uid;

  delete from public.room_members rm
   where rm.room_id = p_room_id
     and rm.user_id = v_uid;

  update public.rooms
     set updated_at = pg_catalog.now()
   where id = p_room_id;
end;
$$;


CREATE OR REPLACE FUNCTION public.remove_member(p_room_id uuid, p_user_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_uid uuid := private.require_uid();
  v_room public.rooms%rowtype;
begin
  select r.*
    into v_room
    from public.rooms r
   where r.id = p_room_id
     for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ROOM_NOT_FOUND';
  end if;

  perform private.assert_room_host(p_room_id, v_room.host_id, v_uid);

  if p_user_id is null then
    raise exception using errcode = 'P0001', message = 'MEMBER_NOT_FOUND';
  end if;
  if p_user_id = v_uid then
    raise exception using errcode = 'P0001', message = 'CANNOT_REMOVE_SELF';
  end if;

  if not exists (
    select 1
      from public.room_members rm
     where rm.room_id = p_room_id
       and rm.user_id = p_user_id
  ) then
    raise exception using errcode = 'P0001', message = 'MEMBER_NOT_FOUND';
  end if;

  delete from public.votes v
   using public.items i
   where v.item_id = i.id
     and i.room_id = p_room_id
     and i.status in ('voting', 'revealed')
     and v.user_id = p_user_id;

  delete from public.room_members rm
   where rm.room_id = p_room_id
     and rm.user_id = p_user_id;

  update public.rooms
     set updated_at = pg_catalog.now()
   where id = p_room_id;
end;
$$;


CREATE OR REPLACE FUNCTION public.delete_room(p_room_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_uid uuid := private.require_uid();
  v_room public.rooms%rowtype;
begin
  select r.*
    into v_room
    from public.rooms r
   where r.id = p_room_id
     for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ROOM_NOT_FOUND';
  end if;

  perform private.assert_room_host(p_room_id, v_room.host_id, v_uid);

  delete from public.rooms where id = p_room_id;
end;
$$;




create or replace function public.transfer_host(p_room_id uuid, p_new_host_id uuid) returns void
    language plpgsql security definer
    set search_path to ''
    as $$
declare
  v_uid uuid := private.require_uid();
  v_room public.rooms%rowtype;
begin
  select r.*
    into v_room
    from public.rooms r
   where r.id = p_room_id
     for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ROOM_NOT_FOUND';
  end if;

  perform private.assert_room_host(p_room_id, v_room.host_id, v_uid);

  if p_new_host_id is null or p_new_host_id = v_uid then
    raise exception using errcode = 'P0001', message = 'CANNOT_TRANSFER_TO_SELF';
  end if;

  if not exists (
    select 1
      from public.room_members rm
     where rm.room_id = p_room_id
       and rm.user_id = p_new_host_id
  ) then
    raise exception using errcode = 'P0001', message = 'MEMBER_NOT_FOUND';
  end if;

  update public.room_members
     set role = 'member'
   where room_id = p_room_id
     and user_id = v_uid;

  update public.room_members
     set role = 'host'
   where room_id = p_room_id
     and user_id = p_new_host_id;

  update public.rooms
     set host_id = p_new_host_id
   where id = p_room_id;
end;
$$;
