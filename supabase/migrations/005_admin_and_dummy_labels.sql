-- UniHub AI: one admin address, dummy labels in the directory, and consent answers
-- for dummy profiles that have no inbox of their own.

create table public.admin_email (
  email text primary key check (email = lower(email) and email ~ '^[^@[:space:]]+@[^@[:space:]]+$')
);
insert into public.admin_email (email) values ('samuelsan333@gmail.com');
alter table public.admin_email enable row level security;
revoke all on public.admin_email from public, anon, authenticated;
grant select, insert, update, delete on public.admin_email to service_role;

create function private.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from auth.users u
    join public.admin_email a on a.email = lower(u.email)
    where u.id = (select auth.uid()) and u.email_confirmed_at is not null
  )
$$;

create or replace function private.current_person() returns uuid
language sql stable security definer set search_path = '' as $$
  select p.person_id from public.person p
  where p.user_id = (select auth.uid())
    and (private.member_university() is not null or private.is_admin())
$$;

create or replace function private.can_view_object(p_name text) returns boolean
language plpgsql stable security definer set search_path = '' as $$
declare
  owner_id uuid;
  viewer uuid := private.current_person();
begin
  if p_name !~ '^[0-9a-f-]{36}/[0-9a-f-]{36}$' then return false; end if;
  owner_id := split_part(p_name, '/', 1)::uuid;
  if owner_id = viewer then return true; end if;

  return exists (
    select 1
    from public.person_media m
    join public.person p on p.person_id = m.person_id
    where m.media_id = split_part(p_name, '/', 2)::uuid and m.person_id = owner_id
      and case m.media_type
        when 'PHOTO' then p.is_public or private.member_university() is not null or private.is_admin()
        else viewer is not null and private.are_connected(viewer, owner_id)
      end
  );
exception when invalid_text_representation then return false;
end $$;

create or replace view public.v_directory_masked
with (security_invoker = false) as
select
  p.person_id,
  p.first_name,
  p.last_name,
  f.code as faculty_code,
  f.name as faculty_name,
  sp.academic_status,
  sp.enrollment_year,
  sp.bio,
  sp.skills,
  sp.open_to_mentor,
  sp.is_featured,
  coalesce(private.photo_url(p.person_id), p.avatar_url) as avatar_url,
  left(p.email, 1) || '***@' || split_part(p.email, '@', 2) as masked_email,
  '***-***-' || right(regexp_replace(p.phone_number, '[^0-9]', '', 'g'), 4) as masked_phone,
  false as is_unmasked,
  translate(
    lower(concat_ws(' ', p.first_name, p.last_name, un.code, un.name, f.name, sp.bio,
                    array_to_string(sp.skills, ' '))),
    'áéíóúüñ', 'aeiouun'
  ) as search_text,
  coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'person_id', peer.person_id,
        'first_name', peer.first_name,
        'last_name', peer.last_name,
        'avatar_url', coalesce(private.photo_url(peer.person_id), peer.avatar_url),
        'faculty_code', peer_faculty.code,
        'kind', edge.kind
      ) order by peer.last_name, peer.person_id, edge.kind
    )
    from (
      select r.person_b_id as peer_id,
             case t.code when 'MENTOR' then 'MENTEE' else t.code end as kind
      from public.person_relationship r
      join public.relationship_type t on t.rel_type_id = r.rel_type_id
      where r.person_a_id = p.person_id
      union all
      select r.person_a_id, t.code
      from public.person_relationship r
      join public.relationship_type t on t.rel_type_id = r.rel_type_id
      where r.person_b_id = p.person_id
    ) edge
    join public.person peer on peer.person_id = edge.peer_id
    join public.student_profile peer_profile on peer_profile.person_id = peer.person_id
    join public.faculty peer_faculty on peer_faculty.faculty_id = peer_profile.faculty_id
    where peer.is_public
       or (select private.member_university()) is not null
       or (select private.is_admin())
  ), '[]'::jsonb) as relationships,
  coalesce((
    select jsonb_agg(
      jsonb_build_object('platform', s.name, 'url', s.base_url || l.handle) order by s.name
    )
    from public.person_social_link l
    join public.social_platform s on s.platform_id = l.platform_id
    where l.person_id = p.person_id
  ), '[]'::jsonb) as social_links,
  coalesce((
    select array_agg(m.media_type order by m.media_type, m.media_id)
    from public.person_media m
    where m.person_id = p.person_id and m.is_private
  ), '{}'::text[]) as locked_media,
  un.code as university_code,
  p.is_dummy
from public.person p
join public.student_profile sp on sp.person_id = p.person_id
join public.faculty f on f.faculty_id = sp.faculty_id
join public.university un on un.university_id = f.university_id
where p.is_public
   or (select private.member_university()) is not null
   or (select private.is_admin());

create or replace function public.my_account() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'email', lower(u.email),
    'is_admin', private.is_admin(),
    'university_code', (select un.code from public.university un
                        where un.university_id = private.member_university()),
    'credits_left', private.credits_left(p.person_id),
    'person', case when p.person_id is not null then jsonb_build_object(
      'person_id', p.person_id,
      'first_name', p.first_name,
      'last_name', p.last_name,
      'phone_number', p.phone_number,
      'is_public', p.is_public,
      'faculty_code', f.code,
      'academic_status', sp.academic_status,
      'enrollment_year', sp.enrollment_year,
      'bio', sp.bio,
      'skills', sp.skills,
      'open_to_mentor', sp.open_to_mentor,
      'avatar_url', private.photo_url(p.person_id),
      'links', coalesce((
        select jsonb_object_agg(s.code, l.handle)
        from public.person_social_link l
        join public.social_platform s on s.platform_id = l.platform_id
        where l.person_id = p.person_id), '{}'::jsonb),
      'portfolio', coalesce((
        select jsonb_agg(jsonb_build_object(
          'media_id', m.media_id, 'title', m.title,
          'url', coalesce(m.url, '/api/media/' || m.person_id || '/' || m.media_id)
        ) order by m.created_at, m.media_id)
        from public.person_media m
        where m.person_id = p.person_id and m.media_type = 'PORTFOLIO'), '[]'::jsonb)
    ) end
  )
  from auth.users u
  left join public.person p on p.user_id = u.id
  left join public.student_profile sp on sp.person_id = p.person_id
  left join public.faculty f on f.faculty_id = sp.faculty_id
  where u.id = (select auth.uid())
$$;

create or replace function public.save_profile(
  p_first_name text, p_last_name text, p_phone text, p_is_public boolean,
  p_faculty_code text, p_academic_status text, p_enrollment_year integer, p_bio text,
  p_skills text[], p_open_to_mentor boolean, p_links jsonb
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  uni smallint := private.member_university();
  me uuid;
  chosen_faculty smallint;
begin
  if uni is null and not private.is_admin() then raise exception 'NOT_ELIGIBLE'; end if;

  select faculty_id into chosen_faculty from public.faculty
  where code = p_faculty_code and (uni is null or university_id = uni);
  if chosen_faculty is null
    or exists (select 1 from unnest(p_skills) s where s is null or s !~ '[^[:space:]]' or length(s) > 40)
  then raise exception 'INVALID_PROFILE'; end if;

  insert into public.person as p (user_id, email, first_name, last_name, phone_number, is_public)
  select u.id, lower(u.email), btrim(p_first_name), btrim(p_last_name),
         nullif(btrim(p_phone), ''), p_is_public
  from auth.users u where u.id = auth.uid()
  on conflict (user_id) do update set
    email = excluded.email, first_name = excluded.first_name, last_name = excluded.last_name,
    phone_number = excluded.phone_number, is_public = excluded.is_public
  returning p.person_id into me;

  insert into public.student_profile (
    person_id, faculty_id, academic_status, enrollment_year, bio, skills, open_to_mentor)
  values (me, chosen_faculty, p_academic_status, p_enrollment_year, btrim(p_bio), p_skills, p_open_to_mentor)
  on conflict (person_id) do update set
    faculty_id = excluded.faculty_id, academic_status = excluded.academic_status,
    enrollment_year = excluded.enrollment_year, bio = excluded.bio, skills = excluded.skills,
    open_to_mentor = excluded.open_to_mentor;

  delete from public.person_social_link where person_id = me;
  insert into public.person_social_link (person_id, platform_id, handle)
  select me, s.platform_id, link.value
  from jsonb_each_text(p_links) link
  join public.social_platform s on s.code = link.key
  where link.value <> '';
exception
  when check_violation or not_null_violation or numeric_value_out_of_range then
    raise exception 'INVALID_PROFILE';
end $$;

create or replace function public.unmasked_contact(p_person uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'person_id', p.person_id,
    'email', p.email,
    'phone_number', p.phone_number,
    'portfolio', coalesce((
      select jsonb_agg(jsonb_build_object(
        'media_id', m.media_id, 'title', m.title,
        'url', coalesce(m.url, '/api/media/' || m.person_id || '/' || m.media_id)
      ) order by m.created_at, m.media_id)
      from public.person_media m
      where m.person_id = p.person_id and m.media_type = 'PORTFOLIO'), '[]'::jsonb),
    'is_unmasked', true
  )
  from public.person p
  where p.person_id = p_person
    and private.are_connected(private.current_person(), p.person_id)
$$;

create or replace function public.respond_unmask(p_request uuid, p_approve boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.current_person();
  r public.unmask_requests;
  answerer uuid;
begin
  select * into r from public.unmask_requests where request_id = p_request;
  if r.request_id is null then raise exception 'NOT_FOUND'; end if;

  -- The person who was asked answers. An admin may answer for a dummy profile,
  -- which has no inbox, on a request the admin sent.
  if r.target_person_id = me then
    answerer := me;
  elsif private.is_admin()
    and r.requester_id = me
    and exists (select 1 from public.person where person_id = r.target_person_id and is_dummy)
  then
    answerer := r.target_person_id;
  else
    raise exception 'NOT_FOUND';
  end if;

  update public.unmask_requests
  set status = case when p_approve then 'APPROVED' else 'DECLINED' end, decided_at = now()
  where request_id = p_request;

  if p_approve then
    insert into public.person_relationship (person_a_id, person_b_id, rel_type_id)
    values (answerer, r.requester_id, r.rel_type_id)
    on conflict do nothing;
  else
    delete from public.person_relationship
    where person_a_id = answerer and person_b_id = r.requester_id and rel_type_id = r.rel_type_id;
  end if;

  return jsonb_build_object(
    'request_id', r.request_id,
    'status', case when p_approve then 'APPROVED' else 'DECLINED' end,
    'unmasked', case when p_approve then public.unmasked_contact(
      case when answerer = me then r.requester_id else r.target_person_id end
    ) end);
end $$;

create or replace function public.my_connections() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'request_id', r.request_id,
    'direction', case when r.requester_id = me.id then 'OUTGOING' else 'INCOMING' end,
    'status', r.status,
    'purpose', t.code,
    'message', r.message,
    'created_at', r.created_at,
    'peer', jsonb_build_object(
      'person_id', peer.person_id,
      'first_name', peer.first_name,
      'last_name', peer.last_name,
      'avatar_url', coalesce(private.photo_url(peer.person_id), peer.avatar_url),
      'faculty_code', f.code,
      'university_code', un.code,
      'is_dummy', peer.is_dummy)
  ) order by r.created_at desc), '[]'::jsonb)
  from (select private.current_person() as id) me
  join public.unmask_requests r on me.id in (r.requester_id, r.target_person_id)
  join public.relationship_type t on t.rel_type_id = r.rel_type_id
  join public.person peer on peer.person_id =
    case when r.requester_id = me.id then r.target_person_id else r.requester_id end
  join public.student_profile sp on sp.person_id = peer.person_id
  join public.faculty f on f.faculty_id = sp.faculty_id
  join public.university un on un.university_id = f.university_id
$$;

create function public.can_sign_in(p_email text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.university
    where email_domain = substring(lower(btrim(p_email)) from '@([^@]+)$')
  ) or exists (
    select 1 from public.admin_email where email = lower(btrim(p_email))
  )
$$;

revoke execute on function private.is_admin() from public, anon, authenticated;
grant execute on function private.is_admin() to anon, authenticated, service_role;
revoke execute on function public.can_sign_in(text) from public;
grant execute on function public.can_sign_in(text) to anon, authenticated, service_role;
