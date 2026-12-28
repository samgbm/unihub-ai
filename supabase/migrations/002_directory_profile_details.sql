-- UniHub AI, Increment 3: relationship graph, social links and locked-media hints for the
-- directory UI.
--
-- Additive only. Columns are appended to v_directory_masked, so existing readers keep
-- working and its grants are preserved. Base tables stay unreadable for API roles.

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
  p.avatar_url,
  left(p.email, 1) || '***@' || split_part(p.email, '@', 2) as masked_email,
  '***-***-' || right(p.phone_number, 4) as masked_phone,
  false as is_unmasked,
  -- Accent-folded public fields only, so one parameterized ILIKE covers free text.
  translate(
    lower(concat_ws(' ', p.first_name, p.last_name, f.name, sp.bio,
                    array_to_string(sp.skills, ' '))),
    'áéíóúüñ', 'aeiouun'
  ) as search_text,

  -- Each entry says what the peer is to this person, so a MENTOR edge reads as MENTEE
  -- from the mentor's side. Only fields the peer already shows in this view are included.
  coalesce((
    select jsonb_agg(
      jsonb_build_object(
        'person_id', peer.person_id,
        'first_name', peer.first_name,
        'last_name', peer.last_name,
        'avatar_url', peer.avatar_url,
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
  ), '[]'::jsonb) as relationships,

  coalesce((
    select jsonb_agg(
      jsonb_build_object('platform', s.name, 'url', s.base_url || l.handle) order by s.name
    )
    from public.person_social_link l
    join public.social_platform s on s.platform_id = l.platform_id
    where l.person_id = p.person_id
  ), '[]'::jsonb) as social_links,

  -- Types only. The url of private media must never appear in this view.
  coalesce((
    select array_agg(m.media_type order by m.media_type, m.media_id)
    from public.person_media m
    where m.person_id = p.person_id and m.is_private
  ), '{}'::text[]) as locked_media
from public.person p
join public.student_profile sp on sp.person_id = p.person_id
join public.faculty f on f.faculty_id = sp.faculty_id;

comment on view public.v_directory_masked is
  'The only object anon/authenticated may read. Never add raw email, phone_number or private media urls here.';
