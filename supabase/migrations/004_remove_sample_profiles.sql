-- UniHub AI: keep the invented directory profiles and mark them as dummy data.
-- They stay listed so the product can be tried before real students join.

alter table public.person
  add column is_dummy boolean not null default false;
comment on column public.person.is_dummy is
  'Invented profile kept for trying the product. Not a real student.';

update public.person
set is_dummy = true, is_public = true
where person_id::text like '00000000-0000-4000-8000-%'
  and email like '%@uni.example';
