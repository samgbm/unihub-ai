-- UniHub AI: short video clips and longer, editable captions in portfolios.
-- Consent rules are unchanged: a clip is a PORTFOLIO item, so can_view_object covers it.

alter table public.person_media
  add column kind text not null default 'IMAGE' check (kind in ('IMAGE', 'VIDEO')),
  add constraint person_media_photo_is_image check (media_type <> 'PHOTO' or kind = 'IMAGE'),
  drop constraint person_media_title_check,
  add constraint person_media_title_check check (length(title) <= 280 and title !~ '[[:cntrl:]]');

update storage.buckets
set file_size_limit = 20971520,
    allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm']
where id = 'media';

create function private.portfolio(p_person uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'media_id', m.media_id, 'title', m.title, 'kind', m.kind,
    'url', coalesce(m.url, '/api/media/' || m.person_id || '/' || m.media_id)
  ) order by m.created_at, m.media_id), '[]'::jsonb)
  from public.person_media m
  where m.person_id = p_person and m.media_type = 'PORTFOLIO'
$$;
-- Only the consent-checked functions below may call it.
revoke execute on function private.portfolio(uuid) from public, anon, authenticated;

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
      'portfolio', private.portfolio(p.person_id)
    ) end
  )
  from auth.users u
  left join public.person p on p.user_id = u.id
  left join public.student_profile sp on sp.person_id = p.person_id
  left join public.faculty f on f.faculty_id = sp.faculty_id
  where u.id = (select auth.uid())
$$;

create or replace function public.unmasked_contact(p_person uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'person_id', p.person_id,
    'email', p.email,
    'phone_number', p.phone_number,
    'portfolio', private.portfolio(p.person_id),
    'is_unmasked', true
  )
  from public.person p
  where p.person_id = p_person
    and private.are_connected(private.current_person(), p.person_id)
$$;

-- The kind comes from the type storage accepted, not from the caller.
create or replace function public.add_media(p_media_id uuid, p_type text, p_title text) returns uuid[]
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := private.current_person();
  replaced uuid[] := '{}';
  file_kind text;
begin
  if me is null then raise exception 'PROFILE_REQUIRED'; end if;
  perform 1 from public.person where person_id = me for update;
  select case when o.metadata->>'mimetype' like 'video/%' then 'VIDEO' else 'IMAGE' end into file_kind
  from storage.objects o where o.bucket_id = 'media' and o.name = me || '/' || p_media_id;
  if file_kind is null or p_type not in ('PHOTO', 'PORTFOLIO')
    or (p_type = 'PHOTO' and file_kind = 'VIDEO')
  then raise exception 'INVALID_MEDIA'; end if;

  if p_type = 'PHOTO' then
    with gone as (
      delete from public.person_media where person_id = me and media_type = 'PHOTO' returning media_id
    ) select coalesce(array_agg(media_id), '{}') into replaced from gone;
  elsif (select count(*) >= 12 from public.person_media where person_id = me and media_type = 'PORTFOLIO') then
    raise exception 'MEDIA_LIMIT';
  end if;

  insert into public.person_media (media_id, person_id, media_type, kind, title, is_private)
  values (p_media_id, me, p_type, file_kind, btrim(p_title), p_type = 'PORTFOLIO');
  return replaced;
exception when check_violation or unique_violation then raise exception 'INVALID_MEDIA';
end $$;

create function public.caption_media(p_media_id uuid, p_title text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.person_media set title = btrim(p_title)
  where media_id = p_media_id and person_id = private.current_person() and media_type = 'PORTFOLIO';
  if not found then raise exception 'NOT_FOUND'; end if;
exception when check_violation or not_null_violation then raise exception 'INVALID_MEDIA';
end $$;
revoke execute on function public.caption_media(uuid, text) from public, anon;
grant execute on function public.caption_media(uuid, text) to authenticated;
