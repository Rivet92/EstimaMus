begin;

create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(5);

insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'ana@example.com', '{"full_name":"Ana"}'),
  ('22222222-2222-2222-2222-222222222222', 'bruno@example.com', '{"full_name":"Bruno"}');

-- Ana ya tiene 10 salas recientes; Bruno tiene una antigua y una reciente.
insert into public.rooms (code, name, host_id, created_at)
select
  substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', ((g - 1) % 30) + 1, 1)
    || substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', ((g * 7) % 30) + 1, 1)
    || 'CDEFGH',
  'Sala ' || g,
  '11111111-1111-1111-1111-111111111111',
  now() - interval '1 minute'
from generate_series(1, 10) g;

insert into public.rooms (code, name, host_id, created_at) values
  ('JKMNPRSA', 'Antigua de Bruno', '22222222-2222-2222-2222-222222222222', now() - interval '2 hours'),
  ('JKMNPRSB', 'Reciente de Bruno', '22222222-2222-2222-2222-222222222222', now() - interval '1 minute');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select throws_ok(
  $$ select public.create_room('Una más', 'fibonacci') $$,
  'P0001',
  'TOO_MANY_ROOMS',
  'La sala número 11 en una hora se rechaza'
);
reset role;

-- Las salas antiguas no cuentan: Bruno puede crear una más.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}', true);
select lives_ok(
  $$ select public.create_room('Sala nueva de Bruno', 'fibonacci') $$,
  'Un usuario con salas antiguas y una reciente puede crear otra'
);
reset role;

-- Si las salas de Ana dejan de ser recientes, puede volver a crear.
update public.rooms
   set created_at = now() - interval '2 hours'
 where host_id = '11111111-1111-1111-1111-111111111111';

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}', true);
select lives_ok(
  $$ select public.create_room('Sala tras la ventana', 'fibonacci') $$,
  'Pasada la ventana de una hora se puede volver a crear'
);
reset role;

select is(
  (select count(*)::int from public.room_members where user_id = '11111111-1111-1111-1111-111111111111'),
  1,
  'La sala creada añade la membresía host'
);
select is(
  (select count(*)::int from public.rooms where host_id = '11111111-1111-1111-1111-111111111111'),
  11,
  'El límite no borra salas existentes'
);

select * from finish();
rollback;
