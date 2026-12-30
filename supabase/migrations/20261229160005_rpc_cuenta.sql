-- EstimaMus · 05 — RPC de cuenta, perfil y RGPD.
--
-- Edición del nombre visible, lectura del perfil propio, aceptación de
-- términos, exportación de datos personales y eliminación de la propia cuenta.
--
-- Depende de: 00 (tablas) y 01 (helpers).

CREATE OR REPLACE FUNCTION public.update_my_profile(p_display_name text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare
  v_uid uuid := private.require_uid();
  v_name text := pg_catalog.btrim(coalesce(p_display_name, ''));
begin
  if pg_catalog.char_length(v_name) < 1
     or pg_catalog.char_length(v_name) > 80
     or v_name ~ '[[:cntrl:]]' then
    raise exception using errcode = 'P0001', message = 'INVALID_DISPLAY_NAME';
  end if;

  update public.profiles
     set display_name = v_name
   where id = v_uid;

  if not found then
    raise exception using errcode = 'P0001', message = 'PROFILE_NOT_FOUND';
  end if;
end;
$$;


CREATE OR REPLACE FUNCTION public.get_my_profile()
    RETURNS TABLE(
      id uuid,
      display_name text,
      avatar_url text,
      created_at timestamp with time zone,
      updated_at timestamp with time zone,
      terms_version text,
      terms_accepted_at timestamp with time zone
    )
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select
    p.id,
    p.display_name,
    p.avatar_url,
    p.created_at,
    p.updated_at,
    p.terms_version,
    p.terms_accepted_at
  from public.profiles p
  where p.id = private.require_uid();
$$;


CREATE OR REPLACE FUNCTION public.accept_terms(p_version text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$
declare
  v_uid uuid := private.require_uid();
  v_version text := pg_catalog.btrim(coalesce(p_version, ''));
begin
  if v_version !~ '^[A-Za-z0-9][A-Za-z0-9._-]{0,39}$' then
    raise exception using errcode = 'P0001', message = 'INVALID_TERMS_VERSION';
  end if;

  update public.profiles
     set terms_version = v_version,
         terms_accepted_at = pg_catalog.now()
   where id = v_uid;

  if not found then
    raise exception using errcode = 'P0001', message = 'PROFILE_NOT_FOUND';
  end if;
end;
$_$;


CREATE OR REPLACE FUNCTION public.export_my_data() RETURNS jsonb
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  with me as (
    select private.require_uid() as uid
  ),
  my_rooms as (
    select
      r.id,
      r.name,
      r.deck,
      r.deck_suit,
      r.created_at,
      r.updated_at,
      rm.role,
      rm.joined_at
    from public.rooms r
    join public.room_members rm on rm.room_id = r.id
    cross join me
    where rm.user_id = me.uid
  )
  select pg_catalog.jsonb_build_object(
    'exported_at', pg_catalog.now(),
    'profile', (
      select pg_catalog.jsonb_build_object(
        'display_name', p.display_name,
        'avatar_url', p.avatar_url,
        'email', u.email,
        'terms_version', p.terms_version,
        'terms_accepted_at', p.terms_accepted_at,
        'created_at', p.created_at,
        'updated_at', p.updated_at
      )
      from public.profiles p
      left join auth.users u on u.id = p.id
      cross join me
      where p.id = me.uid
    ),
    'rooms', coalesce((
      select pg_catalog.jsonb_agg(
        pg_catalog.jsonb_build_object(
          'name', mr.name,
          'deck', mr.deck,
          'deck_suit', mr.deck_suit,
          'role', mr.role,
          'joined_at', mr.joined_at,
          'created_at', mr.created_at,
          'updated_at', mr.updated_at,
          'members', coalesce((
            select pg_catalog.jsonb_agg(
              pg_catalog.jsonb_build_object(
                'display_name', mp.display_name,
                'role', mrm.role
              )
              order by (mrm.role = 'host') desc, mp.display_name, mrm.user_id
            )
            from public.room_members mrm
            join public.profiles mp on mp.id = mrm.user_id
            where mrm.room_id = mr.id
          ), '[]'::jsonb),
          'items', coalesce((
            select pg_catalog.jsonb_agg(
              pg_catalog.jsonb_build_object(
                'title', i.title,
                'description', i.description,
                'status', i.status,
                'round', i.round,
                'final_value', i.final_value,
                'estimated_at', i.estimated_at,
                'created_at', i.created_at,
                'updated_at', i.updated_at,
                'created_by_me', coalesce(i.created_by = me.uid, false),
                'estimated_by_me', coalesce(i.estimated_by = me.uid, false),
                'votes', coalesce((
                  select pg_catalog.jsonb_agg(
                    pg_catalog.jsonb_build_object(
                      'round', v.round,
                      'display_name',
                      case
                        when v.user_id = me.uid or vrm.user_id is not null
                          then vp.display_name
                        else null
                      end,
                      'value', v.value
                    )
                    order by v.round, v.created_at, v.id
                  )
                  from public.votes v
                  left join public.profiles vp on vp.id = v.user_id
                  left join public.room_members vrm
                    on vrm.room_id = mr.id
                   and vrm.user_id = v.user_id
                  where v.item_id = i.id
                    and (
                      v.user_id = me.uid
                      or i.status = 'estimated'
                      or (i.status = 'revealed' and v.round = i.round)
                    )
                ), '[]'::jsonb)
              )
              order by i.created_at, i.id
            )
            from public.items i
            where i.room_id = mr.id
          ), '[]'::jsonb)
        )
        order by mr.joined_at, mr.id
      )
      from my_rooms mr
      cross join me
    ), '[]'::jsonb)
  );
$$;


create or replace function public.delete_my_account() returns void
    language plpgsql security definer
    set search_path to ''
    as $$
declare
  v_uid uuid := private.require_uid();
begin
  if exists (
    select 1
      from public.rooms r
      join public.room_members rm on rm.room_id = r.id
     where r.host_id = v_uid
       and rm.user_id <> v_uid
  ) then
    raise exception using errcode = 'P0001', message = 'HOSTED_ROOMS_REMAIN';
  end if;

  -- Las salas alojadas en solitario se eliminan con sus elementos, votos y membresías.
  delete from public.rooms where host_id = v_uid;

  -- El borrado de auth.users arrastra el perfil y, en cascada, sus miembros y
  -- votos restantes; la autoría/estimación en otras salas queda a NULL.
  delete from auth.users where id = v_uid;

  if not found then
    raise exception using errcode = 'P0001', message = 'USER_NOT_FOUND';
  end if;
end;
$$;
