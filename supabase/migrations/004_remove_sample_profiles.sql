-- UniHub AI, Increment 5 launch: removes the 30 invented profiles from the live directory.
-- Their ids and reserved .example addresses can never belong to a real person.

delete from public.person
where person_id::text like '00000000-0000-4000-8000-%' and email like '%@uni.example';
