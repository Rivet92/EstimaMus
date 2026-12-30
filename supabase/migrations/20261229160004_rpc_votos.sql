-- EstimaMus · 04 — RPC de votos y lectura enmascarada.
--
-- cast_vote registra o actualiza el voto propio en la ronda activa.
-- get_round_votes es la única lectura de votos: oculta los valores ajenos
-- mientras el item no esté revelado.
--
-- Depende de: 00 (tablas) y 01 (helpers).

CREATE OR REPLACE FUNCTION public.cast_vote(p_item_id uuid, p_value text) RETURNS public.votes
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_uid uuid := private.require_uid();
  v_room_id uuid;
  v_room public.rooms%rowtype;
  v_item public.items%rowtype;
  v_vote public.votes%rowtype;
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
     for share;
  if not found then
    raise exception using errcode = 'P0001', message = 'ITEM_NOT_FOUND';
  end if;

  perform private.assert_room_member(v_room_id, v_uid);

  if not private.is_deck_vote_value(v_room.deck, p_value) then
    raise exception using errcode = 'P0001', message = 'INVALID_VALUE';
  end if;

  select i.*
    into v_item
    from public.items i
   where i.id = p_item_id;
  if not found then
    raise exception using errcode = 'P0001', message = 'ITEM_NOT_FOUND';
  end if;

  if v_room.active_item_id is distinct from p_item_id
     or v_item.status <> 'voting' then
    raise exception using errcode = 'P0001', message = 'INVALID_STATE';
  end if;

  insert into public.votes (room_id, item_id, user_id, round, value)
  values (v_item.room_id, p_item_id, v_uid, v_item.round, p_value)
  on conflict (item_id, user_id, round) do update
    set value = excluded.value
  returning * into v_vote;

  return v_vote;
end;
$$;


CREATE OR REPLACE FUNCTION public.get_round_votes(p_item_id uuid, p_round integer) RETURNS TABLE(vote_id uuid, user_id uuid, value text)
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_uid uuid := auth.uid();
  v_item public.items%rowtype;
  v_reveal boolean;
begin
  if v_uid is null then
    raise exception using errcode = 'P0001', message = 'NOT_AUTHENTICATED';
  end if;

  if p_round is null or p_round < 1 then
    raise exception using errcode = 'P0001', message = 'INVALID_STATE';
  end if;

  select i.*
    into v_item
    from public.items i
   where i.id = p_item_id;
  if not found then
    raise exception using errcode = 'P0001', message = 'ITEM_NOT_FOUND';
  end if;

  perform 1
    from public.room_members rm
   where rm.room_id = v_item.room_id
     and rm.user_id = v_uid;
  if not found then
    raise exception using errcode = 'P0001', message = 'NOT_MEMBER';
  end if;

  -- Al revelar solo se muestran los valores de la ronda actual; el historial
  -- completo de rondas solo queda visible cuando el elemento está estimado.
  v_reveal := v_item.status = 'estimated'
    or (v_item.status = 'revealed' and p_round = v_item.round);

  return query
    select v.id as vote_id,
           v.user_id,
           case when v_reveal or v.user_id = v_uid then v.value else null end as value
      from public.votes v
     where v.item_id = p_item_id
       and v.round = p_round
     order by v.created_at asc, v.id asc;
end;
$$;


create or replace function public.get_item_rounds(p_item_id uuid)
    returns table(round integer, vote_id uuid, user_id uuid, value text)
    language plpgsql stable security definer
    set search_path to ''
    as $$
declare
  v_uid uuid := auth.uid();
  v_item public.items%rowtype;
begin
  if v_uid is null then
    raise exception using errcode = 'P0001', message = 'NOT_AUTHENTICATED';
  end if;

  select i.*
    into v_item
    from public.items i
   where i.id = p_item_id;
  if not found then
    raise exception using errcode = 'P0001', message = 'ITEM_NOT_FOUND';
  end if;

  if not exists (
    select 1
      from public.room_members rm
     where rm.room_id = v_item.room_id
       and rm.user_id = v_uid
  ) then
    raise exception using errcode = 'P0001', message = 'NOT_MEMBER';
  end if;

  if v_item.status <> 'estimated' then
    raise exception using errcode = 'P0001', message = 'INVALID_STATE';
  end if;

  return query
    select v.round, v.id as vote_id, v.user_id, v.value
      from public.votes v
     where v.item_id = p_item_id
     order by v.round asc, v.created_at asc, v.id asc;
end;
$$;
