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

insert into public.items (id, room_id, title, description, created_by) values
  (
    'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    'Historia secreta',
    'Descripción secreta',
    '11111111-1111-1111-1111-111111111111'
  );

select ok(
  exists (
    select 1
      from realtime.messages m
     where m.topic = 'room:aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
       and m.event = 'room_event'
       and m.private is true
       and m.payload ->> 'roomId' = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
       and m.payload ->> 'scope' = 'items'
       and m.payload ->> 'refreshVotes' = 'false'
       and not (m.payload ?| array['title', 'description', 'userId', 'created_by'])
  ),
  'Insertar un elemento emite room_event de items sin datos de fila'
);

update public.items set title = 'Historia actualizada'
 where id = 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';

select ok(
  exists (
    select 1
      from realtime.messages m
     where m.topic = 'room:aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
       and m.event = 'room_event'
       and m.payload ->> 'roomId' = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
       and m.payload ->> 'scope' = 'items'
       and m.payload ->> 'refreshVotes' = 'true'
       and not (m.payload ?| array['title', 'description', 'userId', 'created_by'])
  ),
  'Actualizar un elemento emite room_event de items con refreshVotes'
);

delete from public.room_members
 where room_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
   and user_id = '11111111-1111-1111-1111-111111111111';

select ok(
  exists (
    select 1
      from realtime.messages m
     where m.topic = 'room:aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
       and m.event = 'room_event'
       and m.payload ->> 'roomId' = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
       and m.payload ->> 'scope' = 'members'
       and m.payload ->> 'refreshVotes' = 'false'
       and not (m.payload ? 'userId')
  ),
  'Borrar una membresía emite room_event de members sin user_id'
);

update public.rooms set name = 'Sala renombrada'
 where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

select ok(
  exists (
    select 1
      from realtime.messages m
     where m.topic = 'room:aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
       and m.event = 'room_event'
       and m.payload ->> 'roomId' = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
       and m.payload ->> 'scope' = 'room'
       and m.payload ->> 'refreshVotes' = 'false'
  ),
  'Actualizar una sala emite room_event de room'
);

delete from public.rooms where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

select ok(
  exists (
    select 1
      from realtime.messages m
     where m.topic = 'room:aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
       and m.event = 'room_event'
       and m.payload ->> 'roomId' = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
       and m.payload ->> 'scope' = 'room_deleted'
       and m.payload ->> 'refreshVotes' = 'false'
  ),
  'Borrar una sala emite room_event de room_deleted'
);

select * from finish();
rollback;
