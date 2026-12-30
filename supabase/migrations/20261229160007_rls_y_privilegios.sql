-- EstimaMus · 07 — Row Level Security y privilegios.
--
-- RLS de solo lectura: cada persona ve únicamente las filas de las salas a las
-- que pertenece (y los perfiles de personas con las que comparte sala; los
-- votos ajenos solo se ven a través de las RPC, nunca por SELECT directo).
--
-- Después se cierran los permisos por defecto: solo `authenticated` puede leer
-- columnas concretas de las tablas y ejecutar las RPC públicas; `anon` no tiene
-- acceso; las escrituras directas quedan denegadas y los helpers internos de
-- `private` no están expuestos por la API.
--
-- Depende de: 00 (tablas), 01 (helpers en private), 02-05 (RPC).

-- =============================================================================
-- Row Level Security
-- =============================================================================

ALTER TABLE public.items ENABLE ROW LEVEL SECURITY;


CREATE POLICY items_select_member ON public.items FOR SELECT TO authenticated USING (private.is_room_member(room_id));


ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;


CREATE POLICY profiles_select_related ON public.profiles FOR SELECT TO authenticated USING (((id = auth.uid()) OR private.shares_room_with(id)));


ALTER TABLE public.room_members ENABLE ROW LEVEL SECURITY;


CREATE POLICY room_members_select_member ON public.room_members FOR SELECT TO authenticated USING (private.is_room_member(room_id));


ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;


CREATE POLICY rooms_select_member ON public.rooms FOR SELECT TO authenticated USING (private.is_room_member(id));


ALTER TABLE public.votes ENABLE ROW LEVEL SECURITY;


CREATE POLICY votes_select_member ON public.votes FOR SELECT TO authenticated USING ((private.is_room_member(room_id) AND ((user_id = auth.uid()) OR (EXISTS ( SELECT 1
   FROM public.items i
  WHERE ((i.id = votes.item_id) AND (i.status = ANY (ARRAY['revealed'::text, 'estimated'::text]))))))));


-- =============================================================================
-- Privilegios de tablas
-- =============================================================================

revoke all on table public.items, public.profiles, public.room_members, public.rooms, public.votes
  from public, anon, authenticated;
revoke all on table public.items, public.profiles, public.room_members, public.rooms, public.votes
  from service_role;

grant select on table public.items, public.room_members, public.rooms
  to authenticated;
-- Los campos de términos y fechas del perfil solo se leen mediante get_my_profile().
grant select (id, display_name, avatar_url) on table public.profiles
  to authenticated;

grant all on table public.items, public.profiles, public.room_members, public.rooms, public.votes
  to service_role;


-- =============================================================================
-- Privilegios de funciones: helpers internos (private)
-- =============================================================================

revoke all on schema private from public, anon, authenticated, service_role;
grant usage on schema private to authenticated;

revoke all on function private.require_uid() from public, anon, authenticated, service_role;
revoke all on function private.assert_room_member(p_room_id uuid, p_uid uuid) from public, anon, authenticated, service_role;
revoke all on function private.assert_room_host(p_room_id uuid, p_host_id uuid, p_uid uuid) from public, anon, authenticated, service_role;
revoke all on function private.is_deck_estimate_value(p_deck text, p_value text) from public, anon, authenticated, service_role;
revoke all on function private.is_deck_vote_value(p_deck text, p_value text) from public, anon, authenticated, service_role;
revoke all on function private.normalize_item_fields(p_title text, p_description text) from public, anon, authenticated, service_role;
revoke all on function private.generate_room_code() from public, anon, authenticated, service_role;

-- Únicos helpers ejecutables por authenticated: los que invocan las políticas RLS
-- y Realtime. Al estar en `private`, PostgREST no los expone como RPC.
revoke all on function private.is_room_member(p_room_id uuid) from public, anon, authenticated, service_role;
grant execute on function private.is_room_member(p_room_id uuid) to authenticated;
revoke all on function private.shares_room_with(p_user_id uuid) from public, anon, authenticated, service_role;
grant execute on function private.shares_room_with(p_user_id uuid) to authenticated;
revoke all on function private.is_room_topic_member(p_topic text) from public, anon, authenticated, service_role;
grant execute on function private.is_room_topic_member(p_topic text) to authenticated;


-- =============================================================================
-- Privilegios de funciones: RPC públicas
-- =============================================================================

revoke all on function public.accept_estimate(p_item_id uuid, p_value text) from public, anon, authenticated, service_role;
grant execute on function public.accept_estimate(p_item_id uuid, p_value text) to authenticated;
revoke all on function public.accept_terms(p_version text) from public, anon, authenticated, service_role;
grant execute on function public.accept_terms(p_version text) to authenticated;
revoke all on function public.cast_vote(p_item_id uuid, p_value text) from public, anon, authenticated, service_role;
grant execute on function public.cast_vote(p_item_id uuid, p_value text) to authenticated;
revoke all on function public.create_item(p_room_id uuid, p_title text, p_description text) from public, anon, authenticated, service_role;
grant execute on function public.create_item(p_room_id uuid, p_title text, p_description text) to authenticated;
revoke all on function public.create_room(p_name text, p_deck text) from public, anon, authenticated, service_role;
grant execute on function public.create_room(p_name text, p_deck text) to authenticated;
revoke all on function public.delete_item(p_item_id uuid) from public, anon, authenticated, service_role;
grant execute on function public.delete_item(p_item_id uuid) to authenticated;
revoke all on function public.delete_my_account() from public, anon, authenticated, service_role;
grant execute on function public.delete_my_account() to authenticated;
revoke all on function public.delete_room(p_room_id uuid) from public, anon, authenticated, service_role;
grant execute on function public.delete_room(p_room_id uuid) to authenticated;
revoke all on function public.export_my_data() from public, anon, authenticated, service_role;
grant execute on function public.export_my_data() to authenticated;
revoke all on function public.get_item_rounds(uuid) from public, anon, authenticated, service_role;
grant execute on function public.get_item_rounds(uuid) to authenticated;
revoke all on function public.get_my_profile() from public, anon, authenticated, service_role;
grant execute on function public.get_my_profile() to authenticated;
revoke all on function public.get_my_rooms() from public, anon, authenticated, service_role;
grant execute on function public.get_my_rooms() to authenticated;
revoke all on function public.get_round_votes(p_item_id uuid, p_round integer) from public, anon, authenticated, service_role;
grant execute on function public.get_round_votes(p_item_id uuid, p_round integer) to authenticated;
revoke all on function public.join_room(p_code text) from public, anon, authenticated, service_role;
grant execute on function public.join_room(p_code text) to authenticated;
revoke all on function public.leave_room(p_room_id uuid) from public, anon, authenticated, service_role;
grant execute on function public.leave_room(p_room_id uuid) to authenticated;
revoke all on function public.new_round(p_item_id uuid) from public, anon, authenticated, service_role;
grant execute on function public.new_round(p_item_id uuid) to authenticated;
revoke all on function public.postpone_item(p_item_id uuid) from public, anon, authenticated, service_role;
grant execute on function public.postpone_item(p_item_id uuid) to authenticated;
revoke all on function public.remove_member(p_room_id uuid, p_user_id uuid) from public, anon, authenticated, service_role;
grant execute on function public.remove_member(p_room_id uuid, p_user_id uuid) to authenticated;
revoke all on function public.reveal_item(p_item_id uuid) from public, anon, authenticated, service_role;
grant execute on function public.reveal_item(p_item_id uuid) to authenticated;
revoke all on function public.start_item(p_item_id uuid) from public, anon, authenticated, service_role;
grant execute on function public.start_item(p_item_id uuid) to authenticated;
revoke all on function public.transfer_host(p_room_id uuid, p_new_host_id uuid) from public, anon, authenticated, service_role;
grant execute on function public.transfer_host(p_room_id uuid, p_new_host_id uuid) to authenticated;
revoke all on function public.update_item(p_item_id uuid, p_title text, p_description text) from public, anon, authenticated, service_role;
grant execute on function public.update_item(p_item_id uuid, p_title text, p_description text) to authenticated;
revoke all on function public.update_my_profile(p_display_name text) from public, anon, authenticated, service_role;
grant execute on function public.update_my_profile(p_display_name text) to authenticated;
revoke all on function public.update_room(p_room_id uuid, p_name text, p_deck text) from public, anon, authenticated, service_role;
grant execute on function public.update_room(p_room_id uuid, p_name text, p_deck text) to authenticated;


-- =============================================================================
-- Privilegios de funciones de trigger (no invocables por la API)
-- =============================================================================

revoke all on function public.handle_new_user() from public, anon, authenticated, service_role;
revoke all on function public.notify_vote_cast() from public, anon, authenticated, service_role;
revoke all on function public.notify_room_change() from public, anon, authenticated, service_role;
revoke all on function public.set_updated_at() from public, anon, authenticated, service_role;
