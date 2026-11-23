-- ========== ENUMS ==========
create type public.app_role as enum ('super_admin','admin','moderator','teacher','user');
create type public.subject_category as enum ('main','compulsory');
create type public.test_set_status as enum ('draft','processing','needs_review','approved','active','inactive','archived','failed');
create type public.source_file_type as enum ('questions_pdf','answer_key_pdf','question_image','other');
create type public.attempt_status as enum ('in_progress','submitted','auto_submitted','expired','cancelled');
create type public.block_type as enum ('main_1','main_2','compulsory');
create type public.question_review_status as enum ('draft','needs_review','approved');

create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = public as $$
begin new.updated_at := now(); return new; end; $$;

-- ========== PROFILES ==========
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 120),
  avatar_path text,
  is_blocked boolean not null default false,
  blocked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();

-- ========== ROLES & PERMISSIONS ==========
create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  role public.app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;

create table public.role_permissions (
  id uuid primary key default gen_random_uuid(),
  role public.app_role not null,
  permission_key text not null,
  created_at timestamptz not null default now(),
  unique (role, permission_key)
);
grant select on public.role_permissions to authenticated;
grant all on public.role_permissions to service_role;
alter table public.role_permissions enable row level security;

create table public.super_admin_allowlist (
  email text primary key,
  created_at timestamptz not null default now()
);
grant all on public.super_admin_allowlist to service_role;
alter table public.super_admin_allowlist enable row level security;

-- ========== SUBJECTS ==========
create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  description text not null default '' check (char_length(description) <= 500),
  category public.subject_category not null,
  icon_key text not null default 'book',
  image_path text,
  is_active boolean not null default true,
  is_archived boolean not null default false,
  sort_order int not null default 0,
  compulsory_question_count int not null default 0 check (compulsory_question_count between 0 and 30),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index subjects_name_category_uniq on public.subjects (lower(name), category);
grant select on public.subjects to anon;
grant select, insert, update on public.subjects to authenticated;
grant all on public.subjects to service_role;
alter table public.subjects enable row level security;
create trigger subjects_touch before update on public.subjects for each row execute function public.touch_updated_at();

create table public.staff_subject_scopes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  subject_id uuid not null references public.subjects(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, subject_id)
);
grant select, insert, delete on public.staff_subject_scopes to authenticated;
grant all on public.staff_subject_scopes to service_role;
alter table public.staff_subject_scopes enable row level security;

-- ========== PERMISSION FUNCTIONS ==========
create or replace function public.has_role(_user_id uuid, _role public.app_role)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role = _role)
$$;

create or replace function public.has_permission(_user_id uuid, _perm text)
returns boolean language sql stable security definer set search_path = public as $$
  select _user_id is not null and (
    exists (select 1 from public.user_roles where user_id = _user_id and role = 'super_admin')
    or exists (
      select 1 from public.user_roles r
      join public.role_permissions p on p.role = r.role
      where r.user_id = _user_id and p.permission_key = _perm
    )
  )
$$;

create or replace function public.is_staff(_user_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = _user_id and role in ('super_admin','admin','moderator','teacher'))
$$;

create or replace function public.can_access_subject(_user_id uuid, _subject_id uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select case
    when _user_id is null then false
    when public.has_role(_user_id, 'super_admin') then true
    when exists (select 1 from public.staff_subject_scopes where user_id = _user_id) then
      exists (select 1 from public.staff_subject_scopes where user_id = _user_id and subject_id = _subject_id)
    when public.has_role(_user_id, 'admin') or public.has_role(_user_id, 'moderator') then true
    else false
  end
$$;

-- ========== TEST SETS ==========
create table public.test_sets (
  id uuid primary key default gen_random_uuid(),
  subject_id uuid not null references public.subjects(id) on delete restrict,
  title text not null check (char_length(title) between 2 and 160),
  description text not null default '' check (char_length(description) <= 1000),
  difficulty text not null default 'medium' check (difficulty in ('easy','medium','hard')),
  status public.test_set_status not null default 'draft',
  question_count int not null default 0,
  parse_report jsonb not null default '{}'::jsonb,
  created_by uuid,
  approved_by uuid,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index test_sets_subject_status_idx on public.test_sets (subject_id, status);
grant select, insert, update on public.test_sets to authenticated;
grant all on public.test_sets to service_role;
alter table public.test_sets enable row level security;
create trigger test_sets_touch before update on public.test_sets for each row execute function public.touch_updated_at();

create or replace function public.can_on_test_set(_user_id uuid, _test_set_id uuid, _perm text)
returns boolean language sql stable security definer set search_path = public as $$
  select public.has_permission(_user_id, _perm) and exists (
    select 1 from public.test_sets t where t.id = _test_set_id and public.can_access_subject(_user_id, t.subject_id)
  )
$$;

create table public.source_files (
  id uuid primary key default gen_random_uuid(),
  test_set_id uuid not null references public.test_sets(id) on delete cascade,
  file_type public.source_file_type not null,
  storage_path text not null,
  original_name text not null default '',
  mime_type text not null,
  file_size bigint not null check (file_size > 0 and file_size <= 52428800),
  processing_status text not null default 'uploaded' check (processing_status in ('uploaded','processing','processed','failed')),
  processing_error text,
  extraction_method text,
  page_count int,
  uploaded_by uuid,
  created_at timestamptz not null default now()
);
create index source_files_set_idx on public.source_files (test_set_id);
grant select, insert, update, delete on public.source_files to authenticated;
grant all on public.source_files to service_role;
alter table public.source_files enable row level security;

create table public.questions (
  id uuid primary key default gen_random_uuid(),
  test_set_id uuid not null references public.test_sets(id) on delete cascade,
  question_number int not null check (question_number between 1 and 200),
  body text not null default '',
  explanation text,
  image_path text,
  source_page int,
  topic_tag text,
  review_status public.question_review_status not null default 'draft',
  confidence numeric(4,3),
  warnings text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint questions_set_number_uniq unique (test_set_id, question_number) deferrable initially deferred
);
grant select, insert, update, delete on public.questions to authenticated;
grant all on public.questions to service_role;
alter table public.questions enable row level security;
create trigger questions_touch before update on public.questions for each row execute function public.touch_updated_at();

create table public.answer_options (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  option_key text not null check (option_key in ('A','B','C','D')),
  body text not null default '',
  image_path text,
  sort_order int not null default 0,
  unique (question_id, option_key)
);
grant select, insert, update, delete on public.answer_options to authenticated;
grant all on public.answer_options to service_role;
alter table public.answer_options enable row level security;

create table public.answer_keys (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null unique references public.questions(id) on delete cascade,
  correct_option_key text not null check (correct_option_key in ('A','B','C','D')),
  source_file_id uuid references public.source_files(id) on delete set null,
  verified_by uuid,
  verified_at timestamptz,
  created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.answer_keys to authenticated;
grant all on public.answer_keys to service_role;
alter table public.answer_keys enable row level security;

-- ========== EXAMS ==========
create table public.exam_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  status public.attempt_status not null default 'in_progress',
  started_at timestamptz not null default now(),
  expires_at timestamptz not null,
  submitted_at timestamptz,
  main_subject_1_id uuid not null references public.subjects(id) on delete restrict,
  main_subject_2_id uuid not null references public.subjects(id) on delete restrict,
  total_score numeric(6,1),
  max_score numeric(6,1) not null default 189,
  percentage numeric(5,2),
  correct_count int,
  incorrect_count int,
  unanswered_count int,
  duration_seconds int,
  created_at timestamptz not null default now(),
  check (main_subject_1_id <> main_subject_2_id)
);
create unique index exam_attempts_one_active on public.exam_attempts (user_id) where status = 'in_progress';
create index exam_attempts_user_idx on public.exam_attempts (user_id, created_at desc);
create index exam_attempts_expiry_idx on public.exam_attempts (expires_at) where status = 'in_progress';
create index exam_attempts_created_idx on public.exam_attempts (created_at desc);
grant select on public.exam_attempts to authenticated;
grant all on public.exam_attempts to service_role;
alter table public.exam_attempts enable row level security;

create table public.attempt_test_assignments (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.exam_attempts(id) on delete cascade,
  block_type public.block_type not null,
  test_set_id uuid not null references public.test_sets(id) on delete restrict,
  subject_id uuid not null references public.subjects(id) on delete restrict,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  unique (attempt_id, test_set_id)
);
create index ata_set_idx on public.attempt_test_assignments (test_set_id);
grant select on public.attempt_test_assignments to authenticated;
grant all on public.attempt_test_assignments to service_role;
alter table public.attempt_test_assignments enable row level security;

create table public.attempt_questions (
  attempt_id uuid not null references public.exam_attempts(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete restrict,
  block_type public.block_type not null,
  position int not null check (position between 1 and 90),
  primary key (attempt_id, question_id),
  unique (attempt_id, position)
);
create index attempt_questions_q_idx on public.attempt_questions (question_id);
grant select on public.attempt_questions to authenticated;
grant all on public.attempt_questions to service_role;
alter table public.attempt_questions enable row level security;

create table public.user_answers (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.exam_attempts(id) on delete cascade,
  question_id uuid not null references public.questions(id) on delete restrict,
  selected_option_key text check (selected_option_key in ('A','B','C','D')),
  is_marked_for_review boolean not null default false,
  saved_at timestamptz not null default now(),
  unique (attempt_id, question_id)
);
grant select on public.user_answers to authenticated;
grant all on public.user_answers to service_role;
alter table public.user_answers enable row level security;

create table public.exam_results (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null unique references public.exam_attempts(id) on delete cascade,
  main1_correct int not null,
  main2_correct int not null,
  compulsory_correct int not null,
  main1_score numeric(6,1) not null,
  main2_score numeric(6,1) not null,
  compulsory_score numeric(6,1) not null,
  total_score numeric(6,1) not null,
  percentage numeric(5,2) not null,
  correct_count int not null,
  incorrect_count int not null,
  unanswered_count int not null,
  computed_at timestamptz not null default now()
);
grant select on public.exam_results to authenticated;
grant all on public.exam_results to service_role;
alter table public.exam_results enable row level security;

create table public.exam_events (
  id uuid primary key default gen_random_uuid(),
  attempt_id uuid not null references public.exam_attempts(id) on delete cascade,
  event_type text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index exam_events_attempt_idx on public.exam_events (attempt_id, created_at);
grant select on public.exam_events to authenticated;
grant all on public.exam_events to service_role;
alter table public.exam_events enable row level security;

-- ========== COMMUNICATION ==========
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  title text not null,
  body text not null default '',
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
grant select, update, delete on public.notifications to authenticated;
grant all on public.notifications to service_role;
alter table public.notifications enable row level security;

create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 160),
  body text not null default '' check (char_length(body) <= 2000),
  level text not null default 'info' check (level in ('info','success','warning')),
  is_active boolean not null default true,
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  created_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select on public.announcements to anon;
grant select, insert, update, delete on public.announcements to authenticated;
grant all on public.announcements to service_role;
alter table public.announcements enable row level security;
create trigger announcements_touch before update on public.announcements for each row execute function public.touch_updated_at();

create table public.user_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  category text not null default 'general' check (category in ('question','general','technical')),
  attempt_id uuid references public.exam_attempts(id) on delete set null,
  question_id uuid references public.questions(id) on delete set null,
  message text not null check (char_length(message) between 5 and 2000),
  status text not null default 'open' check (status in ('open','in_review','resolved','rejected')),
  staff_note text,
  handled_by uuid,
  handled_at timestamptz,
  created_at timestamptz not null default now()
);
create index user_reports_status_idx on public.user_reports (status, created_at desc);
grant select, insert, update on public.user_reports to authenticated;
grant all on public.user_reports to service_role;
alter table public.user_reports enable row level security;

create table public.account_deletion_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  reason text not null default '' check (char_length(reason) <= 1000),
  status text not null default 'pending' check (status in ('pending','approved','rejected','cancelled')),
  processed_by uuid,
  processed_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index deletion_one_pending on public.account_deletion_requests (user_id) where status = 'pending';
grant select, insert, update on public.account_deletion_requests to authenticated;
grant all on public.account_deletion_requests to service_role;
alter table public.account_deletion_requests enable row level security;

create table public.app_settings (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid
);
grant select on public.app_settings to anon;
grant select, update on public.app_settings to authenticated;
grant all on public.app_settings to service_role;
alter table public.app_settings enable row level security;
create trigger app_settings_touch before update on public.app_settings for each row execute function public.touch_updated_at();

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid,
  action text not null,
  entity_type text not null,
  entity_id text,
  safe_metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index audit_logs_created_idx on public.audit_logs (created_at desc);
grant select on public.audit_logs to authenticated;
grant all on public.audit_logs to service_role;
alter table public.audit_logs enable row level security;

create table public.rate_limits (
  bucket text not null,
  user_id uuid not null,
  window_start timestamptz not null,
  hits int not null default 0,
  primary key (bucket, user_id, window_start)
);
grant all on public.rate_limits to service_role;
alter table public.rate_limits enable row level security;

-- ========== RLS POLICIES ==========
create policy "own profile read" on public.profiles for select to authenticated using (id = auth.uid() or public.has_permission(auth.uid(),'users.view'));
create policy "own profile insert" on public.profiles for insert to authenticated with check (id = auth.uid());
create policy "own profile update" on public.profiles for update to authenticated using (id = auth.uid() or public.has_permission(auth.uid(),'users.manage')) with check (id = auth.uid() or public.has_permission(auth.uid(),'users.manage'));

create policy "read own roles" on public.user_roles for select to authenticated using (user_id = auth.uid() or public.has_permission(auth.uid(),'roles.manage') or public.has_permission(auth.uid(),'users.view'));
create policy "read permissions" on public.role_permissions for select to authenticated using (true);

create policy "public reads active subjects" on public.subjects for select to anon using (is_active and not is_archived);
create policy "auth reads subjects" on public.subjects for select to authenticated using ((is_active and not is_archived) or public.is_staff(auth.uid()));
create policy "managers insert subjects" on public.subjects for insert to authenticated with check (public.has_permission(auth.uid(),'subjects.manage'));
create policy "managers update subjects" on public.subjects for update to authenticated using (public.has_permission(auth.uid(),'subjects.manage')) with check (public.has_permission(auth.uid(),'subjects.manage'));

create policy "read scopes" on public.staff_subject_scopes for select to authenticated using (user_id = auth.uid() or public.has_permission(auth.uid(),'roles.manage'));
create policy "manage scopes insert" on public.staff_subject_scopes for insert to authenticated with check (public.has_permission(auth.uid(),'roles.manage') and not public.has_role(user_id,'super_admin'));
create policy "manage scopes delete" on public.staff_subject_scopes for delete to authenticated using (public.has_permission(auth.uid(),'roles.manage'));

create policy "staff read sets" on public.test_sets for select to authenticated using ((public.has_permission(auth.uid(),'tests.manage') or public.has_permission(auth.uid(),'tests.review')) and public.can_access_subject(auth.uid(), subject_id));
create policy "staff insert sets" on public.test_sets for insert to authenticated with check (public.has_permission(auth.uid(),'tests.manage') and public.can_access_subject(auth.uid(), subject_id) and status = 'draft');
create policy "staff update sets" on public.test_sets for update to authenticated using (public.has_permission(auth.uid(),'tests.manage') and public.can_access_subject(auth.uid(), subject_id)) with check (public.has_permission(auth.uid(),'tests.manage') and public.can_access_subject(auth.uid(), subject_id));

create policy "staff read files" on public.source_files for select to authenticated using (public.can_on_test_set(auth.uid(), test_set_id, 'tests.manage') or public.can_on_test_set(auth.uid(), test_set_id, 'tests.review'));
create policy "staff insert files" on public.source_files for insert to authenticated with check (public.can_on_test_set(auth.uid(), test_set_id, 'tests.manage'));
create policy "staff update files" on public.source_files for update to authenticated using (public.can_on_test_set(auth.uid(), test_set_id, 'tests.manage'));
create policy "staff delete files" on public.source_files for delete to authenticated using (public.can_on_test_set(auth.uid(), test_set_id, 'tests.manage'));

create policy "staff read questions" on public.questions for select to authenticated using (public.can_on_test_set(auth.uid(), test_set_id, 'tests.manage') or public.can_on_test_set(auth.uid(), test_set_id, 'tests.review'));
create policy "staff insert questions" on public.questions for insert to authenticated with check (public.can_on_test_set(auth.uid(), test_set_id, 'tests.manage'));
create policy "staff update questions" on public.questions for update to authenticated using (public.can_on_test_set(auth.uid(), test_set_id, 'tests.manage'));
create policy "staff delete questions" on public.questions for delete to authenticated using (public.can_on_test_set(auth.uid(), test_set_id, 'tests.manage'));

create policy "staff read options" on public.answer_options for select to authenticated using (exists (select 1 from public.questions q where q.id = question_id and (public.can_on_test_set(auth.uid(), q.test_set_id, 'tests.manage') or public.can_on_test_set(auth.uid(), q.test_set_id, 'tests.review'))));
create policy "staff insert options" on public.answer_options for insert to authenticated with check (exists (select 1 from public.questions q where q.id = question_id and public.can_on_test_set(auth.uid(), q.test_set_id, 'tests.manage')));
create policy "staff update options" on public.answer_options for update to authenticated using (exists (select 1 from public.questions q where q.id = question_id and public.can_on_test_set(auth.uid(), q.test_set_id, 'tests.manage')));
create policy "staff delete options" on public.answer_options for delete to authenticated using (exists (select 1 from public.questions q where q.id = question_id and public.can_on_test_set(auth.uid(), q.test_set_id, 'tests.manage')));

create policy "staff read keys" on public.answer_keys for select to authenticated using (exists (select 1 from public.questions q where q.id = question_id and (public.can_on_test_set(auth.uid(), q.test_set_id, 'tests.manage') or public.can_on_test_set(auth.uid(), q.test_set_id, 'tests.review'))));
create policy "staff insert keys" on public.answer_keys for insert to authenticated with check (exists (select 1 from public.questions q where q.id = question_id and public.can_on_test_set(auth.uid(), q.test_set_id, 'tests.manage')));
create policy "staff update keys" on public.answer_keys for update to authenticated using (exists (select 1 from public.questions q where q.id = question_id and public.can_on_test_set(auth.uid(), q.test_set_id, 'tests.manage')));
create policy "staff delete keys" on public.answer_keys for delete to authenticated using (exists (select 1 from public.questions q where q.id = question_id and public.can_on_test_set(auth.uid(), q.test_set_id, 'tests.manage')));

create policy "own attempts" on public.exam_attempts for select to authenticated using (user_id = auth.uid() or public.has_permission(auth.uid(),'attempts.view'));
create policy "own assignments" on public.attempt_test_assignments for select to authenticated using (exists (select 1 from public.exam_attempts a where a.id = attempt_id and (a.user_id = auth.uid() or public.has_permission(auth.uid(),'attempts.view'))));
create policy "own attempt questions" on public.attempt_questions for select to authenticated using (exists (select 1 from public.exam_attempts a where a.id = attempt_id and (a.user_id = auth.uid() or public.has_permission(auth.uid(),'attempts.view'))));
create policy "own answers" on public.user_answers for select to authenticated using (exists (select 1 from public.exam_attempts a where a.id = attempt_id and (a.user_id = auth.uid() or public.has_permission(auth.uid(),'attempts.view'))));
create policy "own results" on public.exam_results for select to authenticated using (exists (select 1 from public.exam_attempts a where a.id = attempt_id and (a.user_id = auth.uid() or public.has_permission(auth.uid(),'attempts.view'))));
create policy "staff events" on public.exam_events for select to authenticated using (public.has_permission(auth.uid(),'attempts.view'));

create policy "own notifications read" on public.notifications for select to authenticated using (user_id = auth.uid());
create policy "own notifications update" on public.notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own notifications delete" on public.notifications for delete to authenticated using (user_id = auth.uid());

create policy "anon active announcements" on public.announcements for select to anon using (is_active and starts_at <= now() and (ends_at is null or ends_at > now()));
create policy "auth announcements" on public.announcements for select to authenticated using ((is_active and starts_at <= now() and (ends_at is null or ends_at > now())) or public.has_permission(auth.uid(),'announcements.manage'));
create policy "manage announcements insert" on public.announcements for insert to authenticated with check (public.has_permission(auth.uid(),'announcements.manage'));
create policy "manage announcements update" on public.announcements for update to authenticated using (public.has_permission(auth.uid(),'announcements.manage'));
create policy "manage announcements delete" on public.announcements for delete to authenticated using (public.has_permission(auth.uid(),'announcements.manage'));

create policy "reports read" on public.user_reports for select to authenticated using (user_id = auth.uid() or public.has_permission(auth.uid(),'reports.handle'));
create policy "reports insert" on public.user_reports for insert to authenticated with check (user_id = auth.uid() and status = 'open' and staff_note is null and handled_by is null);
create policy "reports handle" on public.user_reports for update to authenticated using (public.has_permission(auth.uid(),'reports.handle')) with check (public.has_permission(auth.uid(),'reports.handle'));

create policy "deletion read" on public.account_deletion_requests for select to authenticated using (user_id = auth.uid() or public.has_permission(auth.uid(),'users.manage'));
create policy "deletion insert" on public.account_deletion_requests for insert to authenticated with check (user_id = auth.uid() and status = 'pending' and processed_by is null);
create policy "deletion cancel own" on public.account_deletion_requests for update to authenticated using (user_id = auth.uid() and status = 'pending') with check (user_id = auth.uid() and status = 'cancelled');

create policy "settings read anon" on public.app_settings for select to anon using (true);
create policy "settings read" on public.app_settings for select to authenticated using (true);
create policy "settings update" on public.app_settings for update to authenticated using (public.has_permission(auth.uid(),'settings.manage')) with check (public.has_permission(auth.uid(),'settings.manage'));

create policy "audit read" on public.audit_logs for select to authenticated using (public.has_permission(auth.uid(),'audit.view'));

-- ========== PROTECTIVE TRIGGERS ==========
create or replace function public.protect_profile_fields() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (new.is_blocked is distinct from old.is_blocked)
     and auth.uid() is not null and not public.has_permission(auth.uid(),'users.manage') then
    raise exception 'FORBIDDEN';
  end if;
  if new.is_blocked and auth.uid() = new.id then raise exception 'FORBIDDEN'; end if;
  if new.is_blocked is distinct from old.is_blocked then
    new.blocked_at := case when new.is_blocked then now() else null end;
  else
    new.blocked_at := old.blocked_at;
  end if;
  return new;
end; $$;
create trigger profiles_protect before update on public.profiles for each row execute function public.protect_profile_fields();

create or replace function public.sync_question_count() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_set uuid;
begin
  if tg_op = 'DELETE' then v_set := old.test_set_id; else v_set := new.test_set_id; end if;
  update public.test_sets set question_count = (select count(*) from public.questions where test_set_id = v_set) where id = v_set;
  return null;
end; $$;
create trigger questions_count_sync after insert or delete on public.questions for each row execute function public.sync_question_count();

create or replace function public.guard_test_content() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_set uuid; v_status public.test_set_status; v_q uuid;
begin
  if tg_table_name = 'questions' then
    if tg_op = 'DELETE' then v_set := old.test_set_id; else v_set := new.test_set_id; end if;
  else
    if tg_op = 'DELETE' then v_q := old.question_id; else v_q := new.question_id; end if;
    select test_set_id into v_set from public.questions where id = v_q;
  end if;
  if v_set is not null then
    select status into v_status from public.test_sets where id = v_set;
    if v_status = 'active' then
      raise exception 'TEST_SET_LOCKED' using detail = 'Faol testni tahrirlashdan oldin uni nofaol qiling.';
    end if;
    if v_status = 'approved' then
      update public.test_sets set status = 'needs_review', approved_at = null, approved_by = null where id = v_set;
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end; $$;
create trigger questions_guard before insert or update or delete on public.questions for each row execute function public.guard_test_content();
create trigger options_guard before insert or update or delete on public.answer_options for each row execute function public.guard_test_content();
create trigger keys_guard before insert or update or delete on public.answer_keys for each row execute function public.guard_test_content();

-- ========== AUDIT ==========
create or replace function public.audit_row_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  v_new jsonb;
  v_old jsonb;
  v_row jsonb;
  v_meta jsonb := '{}'::jsonb;
begin
  if tg_op <> 'DELETE' then v_new := to_jsonb(new); end if;
  if tg_op <> 'INSERT' then v_old := to_jsonb(old); end if;
  v_row := coalesce(v_new, v_old);
  if tg_op = 'UPDATE' then
    select coalesce(jsonb_object_agg(n.key, jsonb_build_object('old', left(coalesce(v_old->>n.key,''), 200), 'new', left(coalesce(n.value #>> '{}',''), 200))), '{}'::jsonb)
      into v_meta
      from jsonb_each(v_new) n
      where (v_old -> n.key) is distinct from n.value and n.key not in ('updated_at','question_count','parse_report');
    if v_meta = '{}'::jsonb then return null; end if;
  else
    v_meta := jsonb_strip_nulls(jsonb_build_object('name', v_row->>'name', 'title', v_row->>'title', 'role', v_row->>'role', 'permission', v_row->>'permission_key', 'status', v_row->>'status', 'user_id', v_row->>'user_id', 'subject_id', v_row->>'subject_id'));
  end if;
  insert into public.audit_logs (actor_user_id, action, entity_type, entity_id, safe_metadata)
  values (auth.uid(), lower(tg_op), tg_table_name, coalesce(v_row->>'id', v_row->>'key'), v_meta);
  return null;
end; $$;

create trigger audit_subjects after insert or update or delete on public.subjects for each row execute function public.audit_row_change();
create trigger audit_test_sets after insert or update or delete on public.test_sets for each row execute function public.audit_row_change();
create trigger audit_user_roles after insert or delete on public.user_roles for each row execute function public.audit_row_change();
create trigger audit_role_permissions after insert or delete on public.role_permissions for each row execute function public.audit_row_change();
create trigger audit_scopes after insert or delete on public.staff_subject_scopes for each row execute function public.audit_row_change();
create trigger audit_announcements after insert or update or delete on public.announcements for each row execute function public.audit_row_change();
create trigger audit_settings after update on public.app_settings for each row execute function public.audit_row_change();
create trigger audit_profiles_block after update on public.profiles for each row when (old.is_blocked is distinct from new.is_blocked) execute function public.audit_row_change();
create trigger audit_reports after update on public.user_reports for each row when (old.status is distinct from new.status) execute function public.audit_row_change();
create trigger audit_deletions after update on public.account_deletion_requests for each row when (old.status is distinct from new.status) execute function public.audit_row_change();

create or replace function public.log_audit(p_action text, p_entity_type text, p_entity_id text, p_meta jsonb default '{}'::jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff(auth.uid()) then raise exception 'FORBIDDEN'; end if;
  insert into public.audit_logs (actor_user_id, action, entity_type, entity_id, safe_metadata)
  values (auth.uid(), left(p_action, 60), left(p_entity_type, 60), left(p_entity_id, 80), coalesce(p_meta, '{}'::jsonb));
end; $$;

-- ========== NEW USER ==========
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, left(coalesce(new.raw_user_meta_data->>'full_name', ''), 120))
  on conflict (id) do nothing;
  insert into public.user_roles (user_id, role) values (new.id, 'user') on conflict do nothing;
  if exists (select 1 from public.super_admin_allowlist where lower(email) = lower(new.email)) then
    insert into public.user_roles (user_id, role) values (new.id, 'super_admin') on conflict do nothing;
  end if;
  return new;
end; $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ========== SEED ==========
insert into public.super_admin_allowlist (email) values ('admin@yzu.jbn');

insert into public.role_permissions (role, permission_key) values
  ('admin','subjects.manage'),('admin','tests.manage'),('admin','tests.review'),('admin','tests.approve'),
  ('admin','users.view'),('admin','users.manage'),('admin','roles.manage'),('admin','attempts.view'),
  ('admin','reports.view'),('admin','reports.export'),('admin','reports.handle'),('admin','announcements.manage'),('admin','audit.view'),
  ('moderator','tests.review'),('moderator','reports.handle'),
  ('teacher','tests.manage'),('teacher','tests.review'),('teacher','reports.view');

insert into public.app_settings (key, value) values
  ('results', '{"show_review": true, "show_explanations": true}'::jsonb),
  ('anti_cheat', '{"log_focus_events": true}'::jsonb),
  ('platform', '{"support_email": "", "registration_open": true}'::jsonb);

insert into public.subjects (name, description, category, icon_key, sort_order, compulsory_question_count) values
  ('Matematika', 'Algebra, geometriya va matematik tahlil asoslari.', 'main', 'sigma', 1, 0),
  ('Fizika', 'Mexanika, elektr, optika va zamonaviy fizika.', 'main', 'atom', 2, 0),
  ('Kimyo', 'Umumiy, anorganik va organik kimyo.', 'main', 'flask', 3, 0),
  ('Biologiya', 'Botanika, zoologiya, odam anatomiyasi va genetika.', 'main', 'leaf', 4, 0),
  ('Ona tili va adabiyot', 'Grammatika, imlo va o''zbek adabiyoti.', 'main', 'book', 5, 0),
  ('Ingliz tili', 'Grammatika, lug''at va o''qib tushunish.', 'main', 'languages', 6, 0),
  ('Tarix', 'Jahon va O''zbekiston tarixi.', 'main', 'landmark', 7, 0),
  ('Geografiya', 'Tabiiy va iqtisodiy geografiya.', 'main', 'globe', 8, 0),
  ('Ona tili (majburiy)', 'Majburiy blok: ona tili savollari.', 'compulsory', 'book', 1, 10),
  ('Matematika (majburiy)', 'Majburiy blok: matematika savollari.', 'compulsory', 'sigma', 2, 10),
  ('O''zbekiston tarixi (majburiy)', 'Majburiy blok: O''zbekiston tarixi savollari.', 'compulsory', 'landmark', 3, 10);
