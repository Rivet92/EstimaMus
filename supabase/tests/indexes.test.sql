begin;

create extension if not exists pgtap with schema extensions;
set search_path = public, extensions;

select plan(4);

select ok(
  to_regclass('public.votes_user_id_idx') is not null,
  'Existe el índice votes_user_id_idx'
);
select ok(
  to_regclass('public.votes_room_id_user_id_idx') is not null,
  'Existe el índice votes_room_id_user_id_idx'
);
select ok(
  to_regclass('public.items_created_by_idx') is not null,
  'Existe el índice items_created_by_idx'
);
select ok(
  to_regclass('public.items_estimated_by_idx') is not null,
  'Existe el índice items_estimated_by_idx'
);

select * from finish();
rollback;
