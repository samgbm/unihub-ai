-- UniHub AI, Increment 2: 3NF relational graph and database-enforced PII masking.
--
-- Access model: every table has RLS enabled with no policies, and anon/authenticated
-- hold no table privileges. Their only readable object is v_directory_masked.

-- ---------------------------------------------------------------------------
-- Lookup tables
-- ---------------------------------------------------------------------------

create table public.faculty (
  faculty_id  smallint primary key,
  code        text not null unique check (code = upper(code)),
  letter_code text not null unique check (letter_code ~ '^[A-Z]$'),
  name        text not null unique
);
comment on column public.faculty.letter_code is 'DIRCE single-letter faculty code, e.g. A for FAUA.';

create table public.relationship_type (
  rel_type_id smallint primary key,
  code        text not null unique check (code = upper(code)),
  description text not null
);

create table public.social_platform (
  platform_id smallint primary key,
  code        text not null unique check (code = upper(code)),
  name        text not null,
  base_url    text not null
);

-- ---------------------------------------------------------------------------
-- People
-- ---------------------------------------------------------------------------

create table public.person (
  person_id    uuid primary key default gen_random_uuid(),
  first_name   text not null,
  last_name    text not null,
  email        text not null unique check (email ~ '^[^@[:space:]]+@[^@[:space:]]+$'),
  -- The length floor keeps right(phone_number, 4) from revealing a whole number.
  phone_number text check (length(phone_number) >= 10),
  avatar_url   text,
  created_at   timestamptz not null default now()
);
comment on column public.person.email is 'PII. Public reads must use v_directory_masked.';
comment on column public.person.phone_number is 'PII. Public reads must use v_directory_masked.';

create table public.student_profile (
  person_id       uuid primary key references public.person (person_id) on delete cascade,
  faculty_id      smallint not null references public.faculty (faculty_id),
  academic_status text not null default 'ACTIVE'
    check (academic_status in ('ACTIVE', 'EXCHANGE', 'ON_LEAVE', 'ALUMNI')),
  enrollment_year smallint not null check (enrollment_year between 1950 and 2100),
  bio             text not null default '',
  skills          text[] not null default '{}',
  open_to_mentor  boolean not null default false,
  is_featured     boolean not null default false
);

create table public.person_relationship (
  person_a_id uuid not null references public.person (person_id) on delete cascade,
  person_b_id uuid not null references public.person (person_id) on delete cascade,
  rel_type_id smallint not null references public.relationship_type (rel_type_id),
  created_at  timestamptz not null default now(),
  primary key (person_a_id, person_b_id, rel_type_id),
  check (person_a_id <> person_b_id)
);
comment on table public.person_relationship is
  'Graph edges. For MENTOR, person_a mentors person_b; other types are symmetric.';

create table public.person_social_link (
  person_id   uuid not null references public.person (person_id) on delete cascade,
  platform_id smallint not null references public.social_platform (platform_id),
  handle      text not null,
  primary key (person_id, platform_id)
);
comment on column public.person_social_link.handle is
  'Appended to social_platform.base_url; the full URL is derived, not stored.';

create table public.person_media (
  media_id   uuid primary key default gen_random_uuid(),
  person_id  uuid not null references public.person (person_id) on delete cascade,
  media_type text not null check (media_type in ('PHOTO', 'PORTFOLIO')),
  url        text not null,
  is_private boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.unmask_requests (
  request_id       uuid primary key default gen_random_uuid(),
  requester_id     uuid not null references public.person (person_id) on delete cascade,
  target_person_id uuid not null references public.person (person_id) on delete cascade,
  status           text not null default 'PENDING' check (status in ('PENDING', 'APPROVED')),
  created_at       timestamptz not null default now(),
  unique (requester_id, target_person_id),
  check (requester_id <> target_person_id)
);

-- ---------------------------------------------------------------------------
-- Indexes (primary keys and unique constraints already cover the rest)
-- ---------------------------------------------------------------------------

create index student_profile_faculty_id_idx on public.student_profile (faculty_id);
create index person_relationship_a_type_idx on public.person_relationship (person_a_id, rel_type_id);
create index person_relationship_b_type_idx on public.person_relationship (person_b_id, rel_type_id);
create index person_media_person_id_idx on public.person_media (person_id);
create index unmask_requests_target_idx on public.unmask_requests (target_person_id);

-- ---------------------------------------------------------------------------
-- Masked directory view
-- ---------------------------------------------------------------------------

-- security_invoker is deliberately off. The view runs as its owner so callers can
-- read masked output without any privilege on the raw email/phone_number columns.
-- Supabase's "security definer view" advisor flags this; here it is the mechanism.
create view public.v_directory_masked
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
  ) as search_text
from public.person p
join public.student_profile sp on sp.person_id = p.person_id
join public.faculty f on f.faculty_id = sp.faculty_id;

comment on view public.v_directory_masked is
  'The only object anon/authenticated may read. Never add raw email or phone_number here.';

-- ---------------------------------------------------------------------------
-- Row level security and grants
-- ---------------------------------------------------------------------------

alter table public.faculty             enable row level security;
alter table public.person              enable row level security;
alter table public.student_profile     enable row level security;
alter table public.relationship_type   enable row level security;
alter table public.person_relationship enable row level security;
alter table public.social_platform     enable row level security;
alter table public.person_social_link  enable row level security;
alter table public.person_media        enable row level security;
alter table public.unmask_requests     enable row level security;

-- Supabase default privileges can grant new objects to the API roles; undo that.
revoke all on
  public.faculty, public.person, public.student_profile, public.relationship_type,
  public.person_relationship, public.social_platform, public.person_social_link,
  public.person_media, public.unmask_requests, public.v_directory_masked
from public, anon, authenticated;

grant select on public.v_directory_masked to anon, authenticated, service_role;

-- service_role bypasses RLS but still needs table privileges (used by the seed).
grant select, insert, update, delete on
  public.faculty, public.person, public.student_profile, public.relationship_type,
  public.person_relationship, public.social_platform, public.person_social_link,
  public.person_media, public.unmask_requests
to service_role;
