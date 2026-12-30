begin;

create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(5);

insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'ana@example.com', '{"full_name":"Ana"}');

insert into public.rooms (id, code, name, host_id)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'ABCDEFGH', 'Sala', '11111111-1111-1111-1111-111111111111');

insert into public.room_members (room_id, user_id, role) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'host');

insert into public.items (id, room_id, title, status, round, created_by) values (
  'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
  'Historia activa',
  'voting',
  1,
  '11111111-1111-1111-1111-111111111111'
);
update public.rooms set active_item_id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
 where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

select ok(
  exists (
    select 1 from pg_catalog.pg_trigger t
     where t.tgrelid = 'public.votes'::regclass
       and t.tgname = 'votes_notify_cast'
       and not t.tgisinternal
  ),
  'Existe el trigger votes_notify_cast sobre votes'
);

select ok(
  not has_function_privilege('anon', 'public.notify_vote_cast()', 'execute'),
  'anon no puede ejecutar notify_vote_cast'
);
select ok(
  not has_function_privilege('authenticated', 'public.notify_vote_cast()', 'execute'),
  'authenticated no puede ejecutar notify_vote_cast'
);

set local role authenticated;
select set_config(
  'request.jwt.claims',
  '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}',
  true
);

select lives_ok(
  $$ select public.cast_vote('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', '5') $$,
  'Un miembro puede emitir su voto'
);

reset role;

select ok(
  exists (
    select 1
      from realtime.messages m
     where m.topic = 'room:aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
       and m.event = 'vote_cast'
       and m.private is true
       and m.payload ->> 'itemId' = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
       and m.payload ->> 'round' = '1'
       and m.payload ->> 'userId' = '11111111-1111-1111-1111-111111111111'
       and m.payload ->> 'roomId' = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
       and not (m.payload ? 'value')
  ),
  'El trigger emite vote_cast al canal privado de la sala sin incluir el valor'
);

select * from finish();
rollback;
