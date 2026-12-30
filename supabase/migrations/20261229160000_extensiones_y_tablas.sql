-- EstimaMus · 00 — Extensiones, tablas, restricciones, índices y claves foráneas.
--
-- Punto de partida del esquema. Crea las cinco tablas públicas y todas sus
-- reglas estructurales (CHECK, PK, UNIQUE, índices y FKs). No contiene lógica
-- de negocio ni seguridad por filas.
--
-- Depende de: nada (usa el schema auth de Supabase para profiles).

create schema if not exists extensions;
create extension if not exists pgcrypto with schema extensions;


-- =============================================================================
-- Tablas
-- =============================================================================

CREATE TABLE public.profiles (
    id uuid NOT NULL,
    display_name text NOT NULL,
    avatar_url text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    terms_version text,
    terms_accepted_at timestamp with time zone,
    CONSTRAINT profiles_avatar_url_check CHECK (((avatar_url IS NULL) OR ((char_length(avatar_url) <= 500) AND (avatar_url ~ '^https?://'::text)))),
    CONSTRAINT profiles_display_name_check CHECK ((btrim(display_name) <> ''::text)),
    CONSTRAINT profiles_display_name_length_check CHECK (((char_length(btrim(display_name)) >= 1) AND (char_length(btrim(display_name)) <= 80))),
    CONSTRAINT profiles_display_name_control_check CHECK ((display_name !~ '[[:cntrl:]]'::text)),
    CONSTRAINT profiles_terms_version_check CHECK (((terms_version IS NULL) OR ((char_length(terms_version) >= 1) AND (char_length(terms_version) <= 40))))
);


CREATE TABLE public.rooms (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    code text NOT NULL,
    name text NOT NULL,
    deck_suit text DEFAULT 'oros'::text NOT NULL,
    host_id uuid NOT NULL,
    active_item_id uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deck text DEFAULT 'fibonacci'::text NOT NULL,
    CONSTRAINT rooms_code_check CHECK ((code ~ '^[23456789ABCDEFGHJKMNPQRSTVWXYZ]{8}$'::text)),
    CONSTRAINT rooms_deck_check CHECK ((deck = ANY (ARRAY['fibonacci'::text, 'fibonacci_modified'::text, 'powers_of_two'::text, 'tshirt'::text]))),
    CONSTRAINT rooms_deck_suit_check CHECK ((deck_suit = ANY (ARRAY['oros'::text, 'copas'::text, 'espadas'::text, 'bastos'::text]))),
    CONSTRAINT rooms_deck_suit_mapping_check CHECK (
      ((deck = 'fibonacci'::text) AND (deck_suit = 'oros'::text))
      OR ((deck = 'fibonacci_modified'::text) AND (deck_suit = 'copas'::text))
      OR ((deck = 'powers_of_two'::text) AND (deck_suit = 'espadas'::text))
      OR ((deck = 'tshirt'::text) AND (deck_suit = 'bastos'::text))
    ),
    CONSTRAINT rooms_name_check CHECK (((char_length(btrim(name)) >= 1) AND (char_length(btrim(name)) <= 80)))
);



CREATE TABLE public.items (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    room_id uuid NOT NULL,
    title text NOT NULL,
    description text,
    status text DEFAULT 'pending'::text NOT NULL,
    round integer DEFAULT 0 NOT NULL,
    final_value text,
    estimated_by uuid,
    estimated_at timestamp with time zone,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT items_description_check CHECK (((description IS NULL) OR (char_length(description) <= 2000))),
    CONSTRAINT items_final_value_check CHECK (((final_value IS NULL) OR (final_value = ANY (ARRAY['1'::text, '2'::text, '3'::text, '4'::text, '5'::text, '8'::text, '13'::text, '16'::text, '20'::text, '21'::text, '32'::text, '34'::text, '40'::text, '55'::text, '64'::text, '89'::text, '100'::text, '128'::text, '144'::text, '233'::text, '256'::text, 'xs'::text, 's'::text, 'm'::text, 'l'::text, 'xl'::text, 'xxl'::text, 'xxxl'::text])))),
    CONSTRAINT items_round_check CHECK ((round >= 0)),
    CONSTRAINT items_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'voting'::text, 'revealed'::text, 'estimated'::text]))),
    CONSTRAINT items_title_check CHECK (((char_length(btrim(title)) >= 1) AND (char_length(btrim(title)) <= 200)))
);



CREATE TABLE public.room_members (
    room_id uuid NOT NULL,
    user_id uuid NOT NULL,
    role text NOT NULL,
    joined_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT room_members_role_check CHECK ((role = ANY (ARRAY['host'::text, 'member'::text])))
);



CREATE TABLE public.votes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    room_id uuid NOT NULL,
    item_id uuid NOT NULL,
    user_id uuid,
    round integer NOT NULL,
    value text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT votes_round_check CHECK ((round > 0)),
    CONSTRAINT votes_value_check CHECK ((value = ANY (ARRAY['1'::text, '2'::text, '3'::text, '4'::text, '5'::text, '8'::text, '13'::text, '16'::text, '20'::text, '21'::text, '32'::text, '34'::text, '40'::text, '55'::text, '64'::text, '89'::text, '100'::text, '128'::text, '144'::text, '233'::text, '256'::text, 'xs'::text, 's'::text, 'm'::text, 'l'::text, 'xl'::text, 'xxl'::text, 'xxxl'::text, '?'::text, 'coffee'::text])))
);


-- =============================================================================
-- Claves primarias y restricciones UNIQUE
-- =============================================================================

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_pkey PRIMARY KEY (id);


ALTER TABLE ONLY public.rooms
    ADD CONSTRAINT rooms_pkey PRIMARY KEY (id);


ALTER TABLE ONLY public.items
    ADD CONSTRAINT items_pkey PRIMARY KEY (id);


ALTER TABLE ONLY public.room_members
    ADD CONSTRAINT room_members_pkey PRIMARY KEY (room_id, user_id);


ALTER TABLE ONLY public.votes
    ADD CONSTRAINT votes_pkey PRIMARY KEY (id);


ALTER TABLE ONLY public.rooms
    ADD CONSTRAINT rooms_code_key UNIQUE (code);


ALTER TABLE ONLY public.items
    ADD CONSTRAINT items_id_room_id_key UNIQUE (id, room_id);


ALTER TABLE ONLY public.votes
    ADD CONSTRAINT votes_item_id_user_id_round_key UNIQUE (item_id, user_id, round);


-- =============================================================================
-- Índices
-- =============================================================================

CREATE UNIQUE INDEX items_one_active_per_room_idx ON public.items USING btree (room_id) WHERE (status = ANY (ARRAY['voting'::text, 'revealed'::text]));


CREATE INDEX items_room_id_status_idx ON public.items USING btree (room_id, status);


CREATE INDEX room_members_user_id_idx ON public.room_members USING btree (user_id);


CREATE INDEX rooms_active_item_id_idx ON public.rooms USING btree (active_item_id) WHERE (active_item_id IS NOT NULL);


CREATE INDEX rooms_host_id_idx ON public.rooms USING btree (host_id);


CREATE INDEX votes_item_id_round_idx ON public.votes USING btree (item_id, round);


CREATE INDEX votes_room_id_idx ON public.votes USING btree (room_id);


CREATE INDEX votes_user_id_idx ON public.votes USING btree (user_id);


CREATE INDEX votes_room_id_user_id_idx ON public.votes USING btree (room_id, user_id);


CREATE INDEX items_created_by_idx ON public.items USING btree (created_by);


CREATE INDEX items_estimated_by_idx ON public.items USING btree (estimated_by);


-- =============================================================================
-- Claves foráneas (al final para permitir la referencia circular rooms ↔ items)
-- =============================================================================

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;


ALTER TABLE ONLY public.rooms
    ADD CONSTRAINT rooms_host_id_fkey FOREIGN KEY (host_id) REFERENCES public.profiles(id);


ALTER TABLE ONLY public.items
    ADD CONSTRAINT items_room_id_fkey FOREIGN KEY (room_id) REFERENCES public.rooms(id) ON DELETE CASCADE;


ALTER TABLE ONLY public.items
    ADD CONSTRAINT items_created_by_fkey FOREIGN KEY (created_by) REFERENCES public.profiles(id) ON DELETE SET NULL;


ALTER TABLE ONLY public.items
    ADD CONSTRAINT items_estimated_by_fkey FOREIGN KEY (estimated_by) REFERENCES public.profiles(id) ON DELETE SET NULL;


ALTER TABLE ONLY public.room_members
    ADD CONSTRAINT room_members_room_id_fkey FOREIGN KEY (room_id) REFERENCES public.rooms(id) ON DELETE CASCADE;


ALTER TABLE ONLY public.room_members
    ADD CONSTRAINT room_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE CASCADE;


ALTER TABLE ONLY public.rooms
    ADD CONSTRAINT rooms_active_item_id_fkey FOREIGN KEY (active_item_id) REFERENCES public.items(id) ON DELETE SET NULL;


ALTER TABLE ONLY public.votes
    ADD CONSTRAINT votes_item_room_fkey FOREIGN KEY (item_id, room_id) REFERENCES public.items(id, room_id) ON DELETE CASCADE;


ALTER TABLE ONLY public.votes
    ADD CONSTRAINT votes_user_id_fkey FOREIGN KEY (user_id) REFERENCES public.profiles(id) ON DELETE SET NULL;
