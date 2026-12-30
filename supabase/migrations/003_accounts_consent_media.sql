-- UniHub AI, Increment 5: real accounts, mutual consent and private media.
--
-- Access model: API roles still cannot touch any base table. They read v_directory_masked
-- and call the functions at the end of this file, each of which works out who is asking
-- from auth.uid(). The app needs no service key, so a bug in it cannot leak contact data.

-- ---------------------------------------------------------------------------
-- Universities and their faculties
-- ---------------------------------------------------------------------------

create table public.university (
  university_id smallint primary key,
  code          text not null unique check (code = upper(code)),
  name          text not null unique,
  email_domain  text not null unique check (email_domain = lower(email_domain))
);
comment on column public.university.email_domain is
  'The domain given to students and alumni. A confirmed address on it is what proves membership.';

insert into public.university (university_id, code, name, email_domain) values
  (1, 'UNI',   'Universidad Nacional de Ingeniería',          'uni.pe'),
  (2, 'UPC',   'Universidad Peruana de Ciencias Aplicadas',   'upc.edu.pe'),
  (3, 'UNMSM', 'Universidad Nacional Mayor de San Marcos',    'unmsm.edu.pe');

-- Every faculty so far belongs to UNI. Letter codes are a UNI convention, and two
-- universities can both have a faculty called Psychology.
alter table public.faculty
  add column university_id smallint not null default 1 references public.university (university_id),
  alter column letter_code drop not null,
  drop constraint faculty_name_key,
  add constraint faculty_university_name_key unique (university_id, name);
alter table public.faculty alter column university_id drop default;

insert into public.faculty (faculty_id, university_id, code, letter_code, name) values
  (1,  1, 'FAUA',   'A', 'Architecture, Urbanism and Arts'),
  (2,  1, 'FIC',    'C', 'Civil Engineering'),
  (3,  1, 'FIIS',   'I', 'Industrial and Systems Engineering'),
  (4,  1, 'FIEE',   'L', 'Electrical and Electronic Engineering'),
  (5,  1, 'FIM',    'M', 'Mechanical Engineering'),
  (6,  1, 'FC',     'N', 'Sciences'),
  (7,  1, 'FIGMM',  'G', 'Geological, Mining and Metallurgical Engineering'),
  (8,  1, 'FIP',    'P', 'Petroleum and Petrochemical Engineering'),
  (9,  1, 'FIQT',   'Q', 'Chemical and Textile Engineering'),
  (10, 1, 'FIA',    'S', 'Environmental Engineering'),
  (11, 1, 'FIEECS', 'E', 'Economic, Statistical and Social Engineering'),
  (21, 2, 'HOT',    null, 'Hospitality and Tourism Management'),
  (22, 2, 'ARQ',    null, 'Architecture'),
  (23, 2, 'ART',    null, 'Contemporary Arts'),
  (24, 2, 'SALUD',  null, 'Health Sciences'),
  (25, 2, 'HUM',    null, 'Human Sciences'),
  (26, 2, 'COM',    null, 'Communications'),
  (27, 2, 'DER',    null, 'Law'),
  (28, 2, 'DIS',    null, 'Design'),
  (29, 2, 'ECO',    null, 'Economics'),
  (30, 2, 'EDU',    null, 'Education'),
  (31, 2, 'ING',    null, 'Engineering'),
  (32, 2, 'NEG',    null, 'Business'),
  (33, 2, 'PSI',    null, 'Psychology'),
  (41, 3, 'FM',     null, 'Medicine'),
  (42, 3, 'FDCP',   null, 'Law and Political Science'),
  (43, 3, 'FLCH',   null, 'Letters and Human Sciences'),
  (44, 3, 'FFB',    null, 'Pharmacy and Biochemistry'),
  (45, 3, 'FO',     null, 'Dentistry'),
  (46, 3, 'FE',     null, 'Education'),
  (47, 3, 'FQIQ',   null, 'Chemistry and Chemical Engineering'),
  (48, 3, 'FMV',    null, 'Veterinary Medicine'),
  (49, 3, 'FCA',    null, 'Administrative Sciences'),
  (50, 3, 'FCB',    null, 'Biological Sciences'),
  (51, 3, 'FCC',    null, 'Accounting'),
  (52, 3, 'FCE',    null, 'Economics'),
  (53, 3, 'FCF',    null, 'Physical Sciences'),
  (54, 3, 'FCM',    null, 'Mathematical Sciences'),
  (55, 3, 'FCCSS',  null, 'Social Sciences'),
  (56, 3, 'FIGMMG', null, 'Geological, Mining, Metallurgical and Geographic Engineering'),
  (57, 3, 'FII',    null, 'Industrial Engineering'),
  (58, 3, 'FPSIC',  null, 'Psychology'),
  (59, 3, 'FIEE-SM', null, 'Electronic and Electrical Engineering'),
  (60, 3, 'FISI',   null, 'Systems and Informatics Engineering')
on conflict (faculty_id) do nothing;

insert into public.relationship_type (rel_type_id, code, description) values
  (1, 'MENTOR',    'Person A mentors person B'),
  (2, 'TEAMMATE',  'Worked on the same project team'),
  (3, 'CLUB_PEER', 'Members of the same student club')
on conflict (rel_type_id) do nothing;

insert into public.social_platform (platform_id, code, name, base_url) values
  (1, 'GITHUB',   'GitHub',   'https://github.com/'),
  (2, 'LINKEDIN', 'LinkedIn', 'https://www.linkedin.com/in/'),
  (3, 'BEHANCE',  'Behance',  'https://www.behance.net/')
on conflict (platform_id) do nothing;

-- ---------------------------------------------------------------------------
-- People, media, consent and credits
-- ---------------------------------------------------------------------------

-- One malformed row would fail the API's masking contract for everybody, so the formats it
-- relies on are enforced here too.
alter table public.person
  add column user_id uuid unique references auth.users (id) on delete cascade,
  add column is_public boolean not null default false,
  add constraint person_name_check check (
    first_name ~ '[^[:space:]]' and last_name ~ '[^[:space:]]'
    and length(first_name) <= 60 and length(last_name) <= 60
    and first_name || last_name !~ '[[:cntrl:]<>@]'
  ),
  add constraint person_phone_format_check check (phone_number ~ '^\+?[0-9][0-9 ()-]{8,20}[0-9]$');
comment on column public.person.is_public is
  'Opt in to being listed for visitors who are not signed in. Contact data stays masked either way.';

-- Whoever is already listed was listed publicly.
update public.person set is_public = true;

alter table public.student_profile
  add constraint student_profile_bio_check check (length(bio) <= 500),
  add constraint student_profile_skills_check check (
    cardinality(skills) <= 15 and array_to_string(skills, '') !~ '[[:cntrl:]<>{}"\\]'
  );

alter table public.person_social_link
  add constraint person_social_link_handle_check check (handle ~ '^[A-Za-z0-9._%-]{1,100}$');

-- Uploaded files live in storage at <person_id>/<media_id>. Dummy profiles keep their
-- placeholder url, which is only returned after both people agree to share.
alter table public.person_media
  alter column url drop not null,
  add column title text not null default '' check (length(title) <= 80 and title !~ '[[:cntrl:]]');
create unique index person_media_one_photo_idx on public.person_media (person_id)
  where media_type = 'PHOTO';

alter table public.unmask_requests
  drop constraint unmask_requests_status_check,
  add constraint unmask_requests_status_check check (status in ('PENDING', 'APPROVED', 'DECLINED')),
  add column rel_type_id smallint not null default 2 references public.relationship_type (rel_type_id),
  add column message text not null default ''
    check (length(message) <= 280),
  add column decided_at timestamptz;
alter table public.unmask_requests alter column rel_type_id drop default;
comment on table public.unmask_requests is
  'One row per pair. APPROVED lets both people see each other''s contact details.';

create table public.credit_usage (
  person_id uuid not null references public.person (person_id) on delete cascade,
  used_on   date not null,
  used      smallint not null check (used between 1 and 5),
  primary key (person_id, used_on)
);
comment on table public.credit_usage is
  'Requests spent per day in Lima. Kept apart from unmask_requests so withdrawing one refunds nothing.';

alter table public.university   enable row level security;
alter table public.credit_usage enable row level security;
revoke all on public.university, public.credit_usage from public, anon, authenticated;
grant select, insert, update, delete on public.university, public.credit_usage to service_role;

-- ---------------------------------------------------------------------------
-- Who is asking. In a schema the Data API does not expose.
-- ---------------------------------------------------------------------------

create schema private;
grant usage on schema private to anon, authenticated, service_role;

-- Null unless the caller has a confirmed address at a listed university. Reads auth.users
-- rather than the token, so it is right even just after an account changes or is deleted.
create function private.member_university() returns smallint
language sql stable security definer set search_path = '' as $$
  select un.university_id
  from auth.users u
  join public.university un on un.email_domain = substring(lower(u.email) from '@([^@]+)$')
  where u.id = (select auth.uid()) and u.email_confirmed_at is not null
$$;

create function private.current_person() returns uuid
language sql stable security definer set search_path = '' as $$
  select p.person_id from public.person p
  where p.user_id = (select auth.uid()) and private.member_university() is not null
$$;

create function private.are_connected(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.unmask_requests r
    where r.status = 'APPROVED'
      and ((r.requester_id = a and r.target_person_id = b)
        or (r.requester_id = b and r.target_person_id = a))
  )
$$;

create function private.today() returns date
language sql stable set search_path = '' as $$
  select (now() at time zone 'America/Lima')::date
$$;

create function private.credits_left(p_person uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select 5 - coalesce((
    select c.used from public.credit_usage c
    where c.person_id = p_person and c.used_on = private.today()
  ), 0)
$$;

create function private.photo_url(p_person uuid) returns text
language sql stable security definer set search_path = '' as $$
  select '/api/media/' || m.person_id || '/' || m.media_id
  from public.person_media m
  where m.person_id = p_person and m.media_type = 'PHOTO'
$$;

-- Mirrors the directory: photos follow the profile, portfolios need consent.
create function private.can_view_object(p_name text) returns boolean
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
        when 'PHOTO' then p.is_public or private.member_university() is not null
        else viewer is not null and private.are_connected(viewer, owner_id)
      end
  );
exception when invalid_text_representation then return false;
end $$;

-- The count bounds what one account can store, including uploads never added to a profile.
create function private.can_upload_object(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_name ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}$'
    and split_part(p_name, '/', 1) = private.current_person()::text
    and (select count(*) < 20 from storage.objects o
         where o.bucket_id = 'media' and o.name like private.current_person()::text || '/%')
$$;

revoke execute on all functions in schema private from public, anon, authenticated;
-- Only what the view and the storage policies call on the caller's behalf.
grant execute on function
  private.member_university(), private.current_person(), private.photo_url(uuid),
  private.can_view_object(text), private.can_upload_object(text)
to anon, authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Private storage
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', false, 4194304, array['image/jpeg', 'image/png', 'image/webp']);

create policy "media: read what the profile allows" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'media' and private.can_view_object(name));

create policy "media: upload to own folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and private.can_upload_object(name));

create policy "media: delete from own folder" on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and split_part(name, '/', 1) = (select private.current_person())::text);

-- ---------------------------------------------------------------------------
-- Masked directory view: now depends on who is asking
-- ---------------------------------------------------------------------------

-- Members see everyone, visitors see people who opted in. Contact data is masked for both.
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
  -- Digits only, because people space their numbers in different places.
  '***-***-' || right(regexp_replace(p.phone_number, '[^0-9]', '', 'g'), 4) as masked_phone,
  false as is_unmasked,
  -- Accent-folded public fields only, so one parameterized ILIKE covers free text.
  translate(
    lower(concat_ws(' ', p.first_name, p.last_name, un.code, un.name, f.name, sp.bio,
                    array_to_string(sp.skills, ' '))),
    'áéíóúüñ', 'aeiouun'
  ) as search_text,

  -- Each entry says what the peer is to this person, so a MENTOR edge reads as MENTEE
  -- from the mentor's side. Peers the caller could not see in this view are left out.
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
    where peer.is_public or (select private.member_university()) is not null
  ), '[]'::jsonb) as relationships,

  coalesce((
    select jsonb_agg(
      jsonb_build_object('platform', s.name, 'url', s.base_url || l.handle) order by s.name
    )
    from public.person_social_link l
    join public.social_platform s on s.platform_id = l.platform_id
    where l.person_id = p.person_id
  ), '[]'::jsonb) as social_links,

  -- Types only. The id of private media must never appear in this view.
  coalesce((
    select array_agg(m.media_type order by m.media_type, m.media_id)
    from public.person_media m
    where m.person_id = p.person_id and m.is_private
  ), '{}'::text[]) as locked_media,

  un.code as university_code
from public.person p
join public.student_profile sp on sp.person_id = p.person_id
join public.faculty f on f.faculty_id = sp.faculty_id
join public.university un on un.university_id = f.university_id
where p.is_public or (select private.member_university()) is not null;

-- ---------------------------------------------------------------------------
-- Functions for signed-in people. Errors use fixed codes that the API maps to statuses.
-- ---------------------------------------------------------------------------

create function public.my_account() returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'email', lower(u.email),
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
          'url', '/api/media/' || m.person_id || '/' || m.media_id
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

create function public.save_profile(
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
  if uni is null then raise exception 'NOT_ELIGIBLE'; end if;

  -- The faculty has to be at the university that the email address proves.
  select faculty_id into chosen_faculty from public.faculty
  where code = p_faculty_code and university_id = uni;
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

create function public.request_unmask(p_target uuid, p_purpose text, p_message text)
returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.current_person();
  purpose smallint;
  spent smallint;
  created uuid;
begin
  if me is null then raise exception 'PROFILE_REQUIRED'; end if;
  select rel_type_id into purpose from public.relationship_type where code = p_purpose;
  if purpose is null or p_target = me or length(p_message) > 280
    or not exists (select 1 from public.person where person_id = p_target)
  then raise exception 'INVALID_REQUEST'; end if;

  -- Two people asking each other at the same moment must still end up with one row.
  perform pg_advisory_xact_lock(
    hashtextextended(least(me, p_target)::text || greatest(me, p_target)::text, 0));
  if exists (
    select 1 from public.unmask_requests
    where (requester_id = me and target_person_id = p_target)
       or (requester_id = p_target and target_person_id = me)
  ) then raise exception 'ALREADY_REQUESTED'; end if;

  -- One statement, so parallel requests cannot spend a sixth credit.
  insert into public.credit_usage as c (person_id, used_on, used)
  values (me, private.today(), 1)
  on conflict (person_id, used_on) do update set used = c.used + 1 where c.used < 5
  returning c.used into spent;
  if spent is null then raise exception 'NO_CREDITS'; end if;

  insert into public.unmask_requests (requester_id, target_person_id, rel_type_id, message)
  values (me, p_target, purpose, btrim(p_message))
  returning request_id into created;

  return jsonb_build_object(
    'request_id', created, 'status', 'PENDING', 'credits_left', 5 - spent);
end $$;

-- What one person may see of another once both agreed. Null otherwise.
create function public.unmasked_contact(p_person uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'person_id', p.person_id,
    'email', p.email,
    'phone_number', p.phone_number,
    'portfolio', coalesce((
      select jsonb_agg(jsonb_build_object(
        'media_id', m.media_id, 'title', m.title,
        'url', '/api/media/' || m.person_id || '/' || m.media_id
      ) order by m.created_at, m.media_id)
      from public.person_media m
      where m.person_id = p.person_id and m.media_type = 'PORTFOLIO'), '[]'::jsonb),
    'is_unmasked', true
  )
  from public.person p
  where p.person_id = p_person
    and private.are_connected(private.current_person(), p.person_id)
$$;

-- Only the person who was asked can answer, and they can change their mind later.
create function public.respond_unmask(p_request uuid, p_approve boolean) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.current_person();
  r public.unmask_requests;
begin
  update public.unmask_requests
  set status = case when p_approve then 'APPROVED' else 'DECLINED' end, decided_at = now()
  where request_id = p_request and target_person_id = me
  returning * into r;
  if r.request_id is null then raise exception 'NOT_FOUND'; end if;

  -- Whoever is asked for mentoring is the mentor, which is person A.
  if p_approve then
    insert into public.person_relationship (person_a_id, person_b_id, rel_type_id)
    values (me, r.requester_id, r.rel_type_id)
    on conflict do nothing;
  else
    delete from public.person_relationship
    where person_a_id = me and person_b_id = r.requester_id and rel_type_id = r.rel_type_id;
  end if;

  return jsonb_build_object(
    'request_id', r.request_id, 'status', r.status,
    'unmasked', public.unmasked_contact(r.requester_id));
end $$;

-- Takes back a request, or ends sharing. A declined one stays, so it cannot be sent again.
create function public.withdraw_unmask(p_request uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.current_person();
  r public.unmask_requests;
begin
  delete from public.unmask_requests
  where request_id = p_request and requester_id = me and status <> 'DECLINED'
  returning * into r;
  if r.request_id is null then raise exception 'NOT_FOUND'; end if;

  delete from public.person_relationship
  where person_a_id = r.target_person_id and person_b_id = me and rel_type_id = r.rel_type_id;
end $$;

create function public.my_connections() returns jsonb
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
      'university_code', un.code)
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

-- Attaches an uploaded file. Returns the ids of files it replaced, for the API to delete.
create function public.add_media(p_media_id uuid, p_type text, p_title text) returns uuid[]
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.current_person();
  replaced uuid[] := '{}';
begin
  if me is null then raise exception 'PROFILE_REQUIRED'; end if;
  perform 1 from public.person where person_id = me for update;
  if p_type not in ('PHOTO', 'PORTFOLIO') or not exists (
    select 1 from storage.objects where bucket_id = 'media' and name = me || '/' || p_media_id
  ) then raise exception 'INVALID_MEDIA'; end if;

  if p_type = 'PHOTO' then
    with gone as (
      delete from public.person_media where person_id = me and media_type = 'PHOTO' returning media_id
    ) select coalesce(array_agg(media_id), '{}') into replaced from gone;
  elsif (select count(*) >= 12 from public.person_media where person_id = me and media_type = 'PORTFOLIO') then
    raise exception 'MEDIA_LIMIT';
  end if;

  insert into public.person_media (media_id, person_id, media_type, title, is_private)
  values (p_media_id, me, p_type, btrim(p_title), p_type = 'PORTFOLIO');
  return replaced;
exception when check_violation or unique_violation then raise exception 'INVALID_MEDIA';
end $$;

create function public.remove_media(p_media_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.person_media
  where media_id = p_media_id and person_id = private.current_person();
  if not found then raise exception 'NOT_FOUND'; end if;
end $$;

-- Cascades to the profile, requests, connections and credits. The API deletes files first.
create function public.delete_account() returns void
language sql security definer set search_path = '' as $$
  delete from auth.users where id = auth.uid()
$$;

revoke execute on function
  public.my_account(),
  public.save_profile(text, text, text, boolean, text, text, integer, text, text[], boolean, jsonb),
  public.request_unmask(uuid, text, text), public.unmasked_contact(uuid),
  public.respond_unmask(uuid, boolean), public.withdraw_unmask(uuid), public.my_connections(),
  public.add_media(uuid, text, text), public.remove_media(uuid), public.delete_account()
from public, anon;
grant execute on function
  public.my_account(),
  public.save_profile(text, text, text, boolean, text, text, integer, text, text[], boolean, jsonb),
  public.request_unmask(uuid, text, text), public.unmasked_contact(uuid),
  public.respond_unmask(uuid, boolean), public.withdraw_unmask(uuid), public.my_connections(),
  public.add_media(uuid, text, text), public.remove_media(uuid), public.delete_account()
to authenticated;
