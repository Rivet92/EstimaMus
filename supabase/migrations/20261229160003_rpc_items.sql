-- EstimaMus · 03 — RPC de items y rondas de votación.
--
-- Ciclo de vida de un item: crear, editar, borrar, iniciar votación, revelar,
-- abrir nueva ronda, posponer y aceptar la estimación final.
--
-- Depende de: 00 (tablas) y 01 (helpers).

CREATE OR REPLACE FUNCTION public.create_item(p_room_id uuid, p_title text, p_description text DEFAULT NULL::text) RETURNS public.items
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_uid uuid := private.require_uid();
  v_room_id uuid;
  v_title text;
  v_description text;
  v_item public.items%rowtype;
begin
  select r.id
    into v_room_id
    from public.rooms r
   where r.id = p_room_id
     for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ROOM_NOT_FOUND';
  end if;

  perform private.assert_room_member(v_room_id, v_uid);

  -- Límite anti-abuso: máximo 200 elementos por sala.
  if (
    select count(*)
      from public.items i
     where i.room_id = v_room_id
  ) >= 200 then
    raise exception using errcode = 'P0001', message = 'ROOM_ITEM_LIMIT';
  end if;

  select n.title, n.description
    into v_title, v_description
    from private.normalize_item_fields(p_title, p_description) n;

  insert into public.items (room_id, title, description, status, round, created_by)
  values (v_room_id, v_title, v_description, 'pending', 0, v_uid)
  returning * into v_item;

  return v_item;
end;
$$;


CREATE OR REPLACE FUNCTION public.update_item(p_item_id uuid, p_title text, p_description text DEFAULT NULL::text) RETURNS public.items
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_uid uuid := private.require_uid();
  v_host_id uuid;
  v_item public.items%rowtype;
  v_title text;
  v_description text;
begin
  select i.*
    into v_item
    from public.items i
   where i.id = p_item_id
     for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ITEM_NOT_FOUND';
  end if;

  select r.host_id
    into v_host_id
    from public.rooms r
   where r.id = v_item.room_id;
  perform private.assert_room_host(v_item.room_id, v_host_id, v_uid);

  if v_item.status not in ('pending', 'voting', 'revealed') then
    raise exception using errcode = 'P0001', message = 'ITEM_NOT_PENDING';
  end if;

  select n.title, n.description
    into v_title, v_description
    from private.normalize_item_fields(p_title, p_description) n;

  update public.items
     set title = v_title,
         description = v_description
   where id = p_item_id
  returning * into v_item;

  return v_item;
end;
$$;


CREATE OR REPLACE FUNCTION public.delete_item(p_item_id uuid) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_uid uuid := private.require_uid();
  v_room_id uuid;
  v_host_id uuid;
  v_item public.items%rowtype;
begin
  select i.room_id
    into v_room_id
    from public.items i
   where i.id = p_item_id;
  if not found then
    raise exception using errcode = 'P0001', message = 'ITEM_NOT_FOUND';
  end if;

  select r.host_id
    into v_host_id
    from public.rooms r
   where r.id = v_room_id
     for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ITEM_NOT_FOUND';
  end if;

  perform private.assert_room_host(v_room_id, v_host_id, v_uid);

  select i.*
    into v_item
    from public.items i
   where i.id = p_item_id
     for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ITEM_NOT_FOUND';
  end if;

  if v_item.status = 'estimated' then
    raise exception using errcode = 'P0001', message = 'ITEM_NOT_PENDING';
  end if;

  delete from public.items where id = p_item_id;
end;
$$;


CREATE OR REPLACE FUNCTION public.start_item(p_item_id uuid) RETURNS public.items
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_uid uuid := private.require_uid();
  v_room_id uuid;
  v_room public.rooms%rowtype;
  v_item public.items%rowtype;
begin
  select i.room_id
    into v_room_id
    from public.items i
   where i.id = p_item_id;
  if not found then
    raise exception using errcode = 'P0001', message = 'ITEM_NOT_FOUND';
  end if;

  select r.*
    into v_room
    from public.rooms r
   where r.id = v_room_id
     for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ITEM_NOT_FOUND';
  end if;

  perform private.assert_room_host(v_room_id, v_room.host_id, v_uid);

  select i.*
    into v_item
    from public.items i
   where i.id = p_item_id
     for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ITEM_NOT_FOUND';
  end if;

  if v_item.status <> 'pending' then
    raise exception using errcode = 'P0001', message = 'ITEM_NOT_PENDING';
  end if;
  if v_room.active_item_id is not null then
    raise exception using errcode = 'P0001', message = 'ROOM_BUSY';
  end if;

  begin
    update public.items
       set status = 'voting',
           round = round + 1
     where id = p_item_id
    returning * into v_item;
  exception
    when unique_violation then
      raise exception using errcode = 'P0001', message = 'ROOM_BUSY';
  end;

  update public.rooms
     set active_item_id = p_item_id
   where id = v_room_id;

  return v_item;
end;
$$;


CREATE OR REPLACE FUNCTION public.reveal_item(p_item_id uuid) RETURNS public.items
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_uid uuid := private.require_uid();
  v_room_id uuid;
  v_room public.rooms%rowtype;
  v_item public.items%rowtype;
  v_has_votes boolean;
begin
  select i.room_id
    into v_room_id
    from public.items i
   where i.id = p_item_id;
  if not found then
    raise exception using errcode = 'P0001', message = 'ITEM_NOT_FOUND';
  end if;

  select r.*
    into v_room
    from public.rooms r
   where r.id = v_room_id
     for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ITEM_NOT_FOUND';
  end if;

  perform private.assert_room_host(v_room_id, v_room.host_id, v_uid);

  select i.*
    into v_item
    from public.items i
   where i.id = p_item_id
     for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ITEM_NOT_FOUND';
  end if;

  if v_room.active_item_id is distinct from p_item_id
     or v_item.status <> 'voting' then
    raise exception using errcode = 'P0001', message = 'INVALID_STATE';
  end if;

  select exists (
    select 1
    from public.votes v
    where v.item_id = p_item_id
      and v.round = v_item.round
  )
  into v_has_votes;
  if not v_has_votes then
    raise exception using errcode = 'P0001', message = 'NO_VOTES';
  end if;

  update public.items
     set status = 'revealed'
   where id = p_item_id
  returning * into v_item;

  return v_item;
end;
$$;


CREATE OR REPLACE FUNCTION public.new_round(p_item_id uuid) RETURNS public.items
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_uid uuid := private.require_uid();
  v_room_id uuid;
  v_room public.rooms%rowtype;
  v_item public.items%rowtype;
begin
  select i.room_id
    into v_room_id
    from public.items i
   where i.id = p_item_id;
  if not found then
    raise exception using errcode = 'P0001', message = 'ITEM_NOT_FOUND';
  end if;

  select r.*
    into v_room
    from public.rooms r
   where r.id = v_room_id
     for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ITEM_NOT_FOUND';
  end if;

  perform private.assert_room_host(v_room_id, v_room.host_id, v_uid);

  select i.*
    into v_item
    from public.items i
   where i.id = p_item_id
     for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ITEM_NOT_FOUND';
  end if;

  if v_room.active_item_id is distinct from p_item_id
     or v_item.status <> 'revealed' then
    raise exception using errcode = 'P0001', message = 'INVALID_STATE';
  end if;

  update public.items
     set status = 'voting',
         round = round + 1
   where id = p_item_id
  returning * into v_item;

  return v_item;
end;
$$;


CREATE OR REPLACE FUNCTION public.postpone_item(p_item_id uuid) RETURNS public.items
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_uid uuid := private.require_uid();
  v_room_id uuid;
  v_room public.rooms%rowtype;
  v_item public.items%rowtype;
begin
  select i.room_id
    into v_room_id
    from public.items i
   where i.id = p_item_id;
  if not found then
    raise exception using errcode = 'P0001', message = 'ITEM_NOT_FOUND';
  end if;

  select r.*
    into v_room
    from public.rooms r
   where r.id = v_room_id
     for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ITEM_NOT_FOUND';
  end if;

  perform private.assert_room_host(v_room_id, v_room.host_id, v_uid);

  select i.*
    into v_item
    from public.items i
   where i.id = p_item_id
     for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ITEM_NOT_FOUND';
  end if;

  if v_room.active_item_id is distinct from p_item_id
     or v_item.status not in ('voting', 'revealed') then
    raise exception using errcode = 'P0001', message = 'INVALID_STATE';
  end if;

  -- Una ronda pospuesta antes de revelarse se descarta: sus votos nunca
  -- deben exponerse después al revelar una ronda posterior.
  if v_item.status = 'voting' then
    delete from public.votes v
     where v.item_id = p_item_id
       and v.round = v_item.round;
  end if;

  update public.items
     set status = 'pending'
   where id = p_item_id
  returning * into v_item;

  update public.rooms
     set active_item_id = null
   where id = v_room_id;

  return v_item;
end;
$$;


CREATE OR REPLACE FUNCTION public.accept_estimate(p_item_id uuid, p_value text) RETURNS public.items
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_uid uuid := private.require_uid();
  v_room_id uuid;
  v_room public.rooms%rowtype;
  v_item public.items%rowtype;
begin
  select i.room_id
    into v_room_id
    from public.items i
   where i.id = p_item_id;
  if not found then
    raise exception using errcode = 'P0001', message = 'ITEM_NOT_FOUND';
  end if;

  select r.*
    into v_room
    from public.rooms r
   where r.id = v_room_id
     for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ITEM_NOT_FOUND';
  end if;

  perform private.assert_room_host(v_room_id, v_room.host_id, v_uid);

  select i.*
    into v_item
    from public.items i
   where i.id = p_item_id
     for update;
  if not found then
    raise exception using errcode = 'P0001', message = 'ITEM_NOT_FOUND';
  end if;

  if v_room.active_item_id is distinct from p_item_id
     or v_item.status <> 'revealed' then
    raise exception using errcode = 'P0001', message = 'INVALID_STATE';
  end if;

  if not private.is_deck_estimate_value(v_room.deck, p_value) then
    raise exception using errcode = 'P0001', message = 'INVALID_SCORE';
  end if;

  update public.items
     set status = 'estimated',
         final_value = p_value,
         estimated_by = v_uid,
         estimated_at = pg_catalog.now()
   where id = p_item_id
  returning * into v_item;

  update public.rooms
     set active_item_id = null
   where id = v_room_id;

  return v_item;
end;
$$;
