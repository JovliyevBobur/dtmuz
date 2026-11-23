-- ===== Scoring =====
create or replace function public.compute_score(a int, b int, m int)
returns numeric language sql immutable set search_path = public as $$
  select round(coalesce(a,0) * 3.1 + coalesce(b,0) * 2.1 + coalesce(m,0) * 1.1, 1)
$$;

create or replace function public.expected_question_count(p_subject uuid)
returns int language sql stable security definer set search_path = public as $$
  select case when category = 'main' then 30 else compulsory_question_count end from public.subjects where id = p_subject
$$;

-- ===== Test set validation =====
create or replace function public._validate_test_set(p_set uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare
  v_subject uuid; v_expected int; v_count int;
  v_errors jsonb := '[]'::jsonb; v_warnings jsonb := '[]'::jsonb;
  v_arr int[];
begin
  select subject_id into v_subject from public.test_sets where id = p_set;
  if v_subject is null then
    return jsonb_build_object('ok', false, 'expected', 0, 'count', 0, 'errors', jsonb_build_array('Test to''plami topilmadi.'), 'warnings', '[]'::jsonb);
  end if;
  v_expected := public.expected_question_count(v_subject);
  select count(*) into v_count from public.questions where test_set_id = p_set;

  if coalesce(v_expected, 0) = 0 then
    v_errors := v_errors || to_jsonb('Bu majburiy fan uchun savollar ulushi belgilanmagan (Fanlar bo''limida sozlang).'::text);
  elsif v_count <> v_expected then
    v_errors := v_errors || to_jsonb(format('Savollar soni %s ta — aynan %s ta bo''lishi shart.', v_count, v_expected));
  end if;

  select array_agg(g order by g) into v_arr from generate_series(1, greatest(coalesce(v_expected,0), 1)) g
    where not exists (select 1 from public.questions where test_set_id = p_set and question_number = g);
  if v_expected > 0 and v_arr is not null then
    v_errors := v_errors || to_jsonb(format('Yetishmayotgan savol raqamlari: %s', array_to_string(v_arr[1:20], ', ')));
  end if;

  select array_agg(question_number order by question_number) into v_arr from public.questions
    where test_set_id = p_set and question_number > coalesce(v_expected, 0);
  if v_arr is not null and v_expected > 0 then
    v_errors := v_errors || to_jsonb(format('Ortiqcha savol raqamlari: %s', array_to_string(v_arr[1:20], ', ')));
  end if;

  select array_agg(question_number order by question_number) into v_arr from public.questions
    where test_set_id = p_set and btrim(body) = '' and image_path is null;
  if v_arr is not null then
    v_errors := v_errors || to_jsonb(format('Savol matni bo''sh: %s', array_to_string(v_arr[1:20], ', ')));
  end if;

  select array_agg(q.question_number order by q.question_number) into v_arr from public.questions q
    where q.test_set_id = p_set and (select count(*) from public.answer_options o where o.question_id = q.id and (btrim(o.body) <> '' or o.image_path is not null)) <> 4;
  if v_arr is not null then
    v_errors := v_errors || to_jsonb(format('A/B/C/D variantlari to''liq emas: %s', array_to_string(v_arr[1:20], ', ')));
  end if;

  select array_agg(q.question_number order by q.question_number) into v_arr from public.questions q
    where q.test_set_id = p_set and not exists (select 1 from public.answer_keys k where k.question_id = q.id);
  if v_arr is not null then
    v_errors := v_errors || to_jsonb(format('To''g''ri javob belgilanmagan: %s', array_to_string(v_arr[1:20], ', ')));
  end if;

  select array_agg(question_number order by question_number) into v_arr from public.questions
    where test_set_id = p_set and review_status = 'needs_review';
  if v_arr is not null then
    v_errors := v_errors || to_jsonb(format('Admin ko''rigini kutayotgan (past ishonchli) savollar: %s', array_to_string(v_arr[1:20], ', ')));
  end if;

  select array_agg(question_number order by question_number) into v_arr from public.questions
    where test_set_id = p_set and coalesce(explanation, '') = '';
  if v_arr is not null and array_length(v_arr, 1) = v_count and v_count > 0 then
    v_warnings := v_warnings || to_jsonb('Savollarga izoh kiritilmagan (ixtiyoriy).'::text);
  end if;

  return jsonb_build_object('ok', jsonb_array_length(v_errors) = 0, 'expected', coalesce(v_expected,0), 'count', v_count, 'errors', v_errors, 'warnings', v_warnings);
end; $$;

create or replace function public.validate_test_set(p_set uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not (public.can_on_test_set(auth.uid(), p_set, 'tests.manage') or public.can_on_test_set(auth.uid(), p_set, 'tests.review')) then
    raise exception 'FORBIDDEN';
  end if;
  return public._validate_test_set(p_set);
end; $$;

create or replace function public.guard_test_set_status() returns trigger
language plpgsql security definer set search_path = public as $$
declare v jsonb;
begin
  if new.subject_id is distinct from old.subject_id and old.status = 'active' then
    raise exception 'TEST_SET_LOCKED' using detail = 'Faol testning fanini o''zgartirib bo''lmaydi.';
  end if;
  if new.status is distinct from old.status and new.status in ('approved','active') then
    if auth.uid() is not null and not public.can_on_test_set(auth.uid(), new.id, 'tests.approve') then
      raise exception 'FORBIDDEN' using detail = 'Testni tasdiqlash uchun ruxsat yo''q.';
    end if;
    v := public._validate_test_set(new.id);
    if not (v->>'ok')::boolean then
      raise exception 'TEST_SET_INVALID' using detail = (v->'errors')::text;
    end if;
    if old.approved_at is null then
      new.approved_at := now();
      new.approved_by := auth.uid();
    end if;
  elsif new.status is distinct from old.status and new.status in ('draft','processing','needs_review','failed') then
    new.approved_at := null;
    new.approved_by := null;
  end if;
  return new;
end; $$;
create trigger test_sets_status_guard before update on public.test_sets for each row execute function public.guard_test_set_status();

-- ===== Selection =====
create or replace function public._pick_test_set(p_uid uuid, p_subject uuid, p_count int)
returns uuid language sql volatile security definer set search_path = public as $$
  select ts.id from public.test_sets ts
  where ts.subject_id = p_subject and ts.status = 'active' and ts.approved_at is not null
    and ts.question_count = p_count
    and (select count(*) from public.questions q where q.test_set_id = ts.id) = p_count
    and (select count(*) from public.answer_keys k join public.questions q on q.id = k.question_id where q.test_set_id = ts.id) = p_count
  order by (select count(*) from public.attempt_test_assignments x join public.exam_attempts e on e.id = x.attempt_id
            where x.test_set_id = ts.id and e.user_id = p_uid) asc, random()
  limit 1
$$;

-- ===== Grading =====
create or replace function public._finalize_attempt(p_attempt uuid, p_status public.attempt_status)
returns void language plpgsql security definer set search_path = public as $$
declare
  a public.exam_attempts%rowtype;
  v_m1 int; v_m2 int; v_c int; v_answered int; v_total int;
  v_score numeric; v_now timestamptz := now();
begin
  select * into a from public.exam_attempts where id = p_attempt for update;
  if not found or a.status <> 'in_progress' then return; end if;

  select
    count(*) filter (where aq.block_type = 'main_1' and ua.selected_option_key = ak.correct_option_key),
    count(*) filter (where aq.block_type = 'main_2' and ua.selected_option_key = ak.correct_option_key),
    count(*) filter (where aq.block_type = 'compulsory' and ua.selected_option_key = ak.correct_option_key),
    count(*) filter (where ua.selected_option_key is not null),
    count(*)
  into v_m1, v_m2, v_c, v_answered, v_total
  from public.attempt_questions aq
  left join public.user_answers ua on ua.attempt_id = aq.attempt_id and ua.question_id = aq.question_id
  left join public.answer_keys ak on ak.question_id = aq.question_id
  where aq.attempt_id = p_attempt;

  v_score := public.compute_score(v_m1, v_m2, v_c);

  update public.exam_attempts set
    status = p_status,
    submitted_at = v_now,
    total_score = v_score,
    percentage = round(v_score / 189 * 100, 2),
    correct_count = v_m1 + v_m2 + v_c,
    incorrect_count = v_answered - (v_m1 + v_m2 + v_c),
    unanswered_count = v_total - v_answered,
    duration_seconds = greatest(0, floor(extract(epoch from (least(v_now, a.expires_at) - a.started_at)))::int)
  where id = p_attempt;

  insert into public.exam_results (attempt_id, main1_correct, main2_correct, compulsory_correct, main1_score, main2_score, compulsory_score,
    total_score, percentage, correct_count, incorrect_count, unanswered_count)
  values (p_attempt, v_m1, v_m2, v_c, round(v_m1 * 3.1, 1), round(v_m2 * 2.1, 1), round(v_c * 1.1, 1),
    v_score, round(v_score / 189 * 100, 2), v_m1 + v_m2 + v_c, v_answered - (v_m1 + v_m2 + v_c), v_total - v_answered)
  on conflict (attempt_id) do nothing;

  insert into public.notifications (user_id, title, body, link)
  values (a.user_id,
    case when p_status = 'auto_submitted' then 'Vaqt tugadi — imtihon avtomatik topshirildi' else 'Imtihon natijangiz tayyor' end,
    format('Natija: %s / 189 ball (%s%%).', v_score, round(v_score / 189 * 100, 2)),
    '/results/' || p_attempt::text);
end; $$;

create or replace function public._finalize_expired_for_user(p_uid uuid)
returns void language plpgsql security definer set search_path = public as $$
declare r record;
begin
  for r in select id from public.exam_attempts where user_id = p_uid and status = 'in_progress' and expires_at <= now() loop
    perform public._finalize_attempt(r.id, 'auto_submitted');
  end loop;
end; $$;

create or replace function public.auto_submit_expired_attempts()
returns int language plpgsql security definer set search_path = public as $$
declare r record; n int := 0;
begin
  for r in select id from public.exam_attempts where status = 'in_progress' and expires_at <= now() order by expires_at limit 500 loop
    perform public._finalize_attempt(r.id, 'auto_submitted');
    n := n + 1;
  end loop;
  return n;
end; $$;

-- ===== Readiness (for subject selection) =====
create or replace function public.exam_readiness()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'main', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'description', s.description, 'icon_key', s.icon_key,
        'available_sets', (select count(*) from public.test_sets t where t.subject_id = s.id and t.status = 'active' and t.approved_at is not null and t.question_count = 30))
        order by s.sort_order, s.name)
      from public.subjects s where s.category = 'main' and s.is_active and not s.is_archived), '[]'::jsonb),
    'compulsory', coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'icon_key', s.icon_key, 'question_count', s.compulsory_question_count,
        'available_sets', (select count(*) from public.test_sets t where t.subject_id = s.id and t.status = 'active' and t.approved_at is not null and t.question_count = s.compulsory_question_count))
        order by s.sort_order, s.name)
      from public.subjects s where s.category = 'compulsory' and s.is_active and not s.is_archived and s.compulsory_question_count > 0), '[]'::jsonb),
    'compulsory_total', (select coalesce(sum(compulsory_question_count), 0) from public.subjects where category = 'compulsory' and is_active and not is_archived)
  )
$$;

-- ===== Start exam =====
create or replace function public.start_exam(p_main_1 uuid, p_main_2 uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  v_uid uuid := auth.uid();
  v_confirmed timestamptz;
  v_attempt uuid;
  v_existing uuid;
  v_set uuid;
  v_total int;
  v_pos int := 60;
  r record;
begin
  if v_uid is null then raise exception 'AUTH_REQUIRED'; end if;
  select email_confirmed_at into v_confirmed from auth.users where id = v_uid;
  if v_confirmed is null then raise exception 'EMAIL_NOT_CONFIRMED'; end if;
  if exists (select 1 from public.profiles where id = v_uid and is_blocked) then raise exception 'ACCOUNT_BLOCKED'; end if;

  perform pg_advisory_xact_lock(hashtext('start_exam:' || v_uid::text));
  perform public._finalize_expired_for_user(v_uid);

  select id into v_existing from public.exam_attempts where user_id = v_uid and status = 'in_progress' limit 1;
  if v_existing is not null then
    return jsonb_build_object('attempt_id', v_existing, 'existing', true);
  end if;

  if (select count(*) from public.exam_attempts where user_id = v_uid and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'RATE_LIMITED';
  end if;

  if p_main_1 is null or p_main_2 is null or p_main_1 = p_main_2 then raise exception 'INVALID_SUBJECTS'; end if;
  if (select count(*) from public.subjects where id in (p_main_1, p_main_2) and category = 'main' and is_active and not is_archived) <> 2 then
    raise exception 'INVALID_SUBJECTS';
  end if;

  select coalesce(sum(compulsory_question_count), 0) into v_total
    from public.subjects where category = 'compulsory' and is_active and not is_archived and compulsory_question_count > 0;
  if v_total <> 30 then raise exception 'COMPULSORY_CONFIG_INVALID'; end if;

  insert into public.exam_attempts (user_id, status, started_at, expires_at, main_subject_1_id, main_subject_2_id, max_score)
  values (v_uid, 'in_progress', now(), now() + interval '120 minutes', p_main_1, p_main_2, 189)
  returning id into v_attempt;

  -- Asosiy 1-blok (1-30)
  v_set := public._pick_test_set(v_uid, p_main_1, 30);
  if v_set is null then
    raise exception 'NO_TESTS_AVAILABLE' using detail = (select name from public.subjects where id = p_main_1);
  end if;
  insert into public.attempt_test_assignments (attempt_id, block_type, test_set_id, subject_id, sort_order) values (v_attempt, 'main_1', v_set, p_main_1, 1);
  insert into public.attempt_questions (attempt_id, question_id, block_type, position)
    select v_attempt, q.id, 'main_1', row_number() over (order by q.question_number) from public.questions q where q.test_set_id = v_set;

  -- Asosiy 2-blok (31-60)
  v_set := public._pick_test_set(v_uid, p_main_2, 30);
  if v_set is null then
    raise exception 'NO_TESTS_AVAILABLE' using detail = (select name from public.subjects where id = p_main_2);
  end if;
  insert into public.attempt_test_assignments (attempt_id, block_type, test_set_id, subject_id, sort_order) values (v_attempt, 'main_2', v_set, p_main_2, 2);
  insert into public.attempt_questions (attempt_id, question_id, block_type, position)
    select v_attempt, q.id, 'main_2', 30 + row_number() over (order by q.question_number) from public.questions q where q.test_set_id = v_set;

  -- Majburiy blok (61-90)
  for r in select id, name, compulsory_question_count as cnt, sort_order from public.subjects
           where category = 'compulsory' and is_active and not is_archived and compulsory_question_count > 0
           order by sort_order, name loop
    v_set := public._pick_test_set(v_uid, r.id, r.cnt);
    if v_set is null then
      raise exception 'NO_TESTS_AVAILABLE' using detail = r.name;
    end if;
    insert into public.attempt_test_assignments (attempt_id, block_type, test_set_id, subject_id, sort_order) values (v_attempt, 'compulsory', v_set, r.id, 3 + r.sort_order);
    insert into public.attempt_questions (attempt_id, question_id, block_type, position)
      select v_attempt, q.id, 'compulsory', v_pos + row_number() over (order by q.question_number) from public.questions q where q.test_set_id = v_set;
    v_pos := v_pos + r.cnt;
  end loop;

  if (select count(*) from public.attempt_questions where attempt_id = v_attempt) <> 90 then
    raise exception 'EXAM_ASSEMBLY_FAILED';
  end if;

  insert into public.exam_events (attempt_id, event_type, metadata) values (v_attempt, 'started', '{}'::jsonb);
  return jsonb_build_object('attempt_id', v_attempt, 'existing', false);
end; $$;

-- ===== Session (never includes answer keys) =====
create or replace function public.get_exam_session(p_attempt uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare a public.exam_attempts%rowtype;
begin
  select * into a from public.exam_attempts where id = p_attempt;
  if not found then raise exception 'NOT_FOUND'; end if;
  if a.user_id <> auth.uid() then raise exception 'FORBIDDEN'; end if;
  if a.status = 'in_progress' and now() >= a.expires_at then
    perform public._finalize_attempt(a.id, 'auto_submitted');
    select * into a from public.exam_attempts where id = p_attempt;
  end if;
  if a.status <> 'in_progress' then
    return jsonb_build_object('attempt', jsonb_build_object('id', a.id, 'status', a.status));
  end if;
  return jsonb_build_object(
    'attempt', jsonb_build_object('id', a.id, 'status', a.status, 'started_at', a.started_at, 'expires_at', a.expires_at, 'server_now', clock_timestamp()),
    'blocks', (select jsonb_agg(jsonb_build_object('block_type', x.block_type, 'subject_id', x.subject_id, 'subject_name', s.name, 'sort_order', x.sort_order) order by x.sort_order)
               from public.attempt_test_assignments x join public.subjects s on s.id = x.subject_id where x.attempt_id = a.id),
    'questions', (select jsonb_agg(jsonb_build_object(
                    'id', q.id, 'position', aq.position, 'block_type', aq.block_type, 'subject_id', ts.subject_id,
                    'body', q.body, 'image_path', q.image_path,
                    'options', (select jsonb_agg(jsonb_build_object('key', o.option_key, 'body', o.body, 'image_path', o.image_path) order by o.option_key)
                                from public.answer_options o where o.question_id = q.id)
                  ) order by aq.position)
                  from public.attempt_questions aq
                  join public.questions q on q.id = aq.question_id
                  join public.test_sets ts on ts.id = q.test_set_id
                  where aq.attempt_id = a.id),
    'answers', coalesce((select jsonb_agg(jsonb_build_object('question_id', ua.question_id, 'selected', ua.selected_option_key, 'flagged', ua.is_marked_for_review))
                         from public.user_answers ua where ua.attempt_id = a.id), '[]'::jsonb)
  );
end; $$;

create or replace function public.exam_heartbeat(p_attempt uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare a public.exam_attempts%rowtype;
begin
  select * into a from public.exam_attempts where id = p_attempt;
  if not found or a.user_id <> auth.uid() then raise exception 'FORBIDDEN'; end if;
  if a.status = 'in_progress' and now() >= a.expires_at then
    perform public._finalize_attempt(a.id, 'auto_submitted');
    select * into a from public.exam_attempts where id = p_attempt;
  end if;
  return jsonb_build_object('status', a.status, 'expires_at', a.expires_at, 'server_now', clock_timestamp());
end; $$;

-- ===== Answers =====
create or replace function public.save_exam_answer(p_attempt uuid, p_question uuid, p_option text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare a public.exam_attempts%rowtype;
begin
  select * into a from public.exam_attempts where id = p_attempt;
  if not found or a.user_id <> auth.uid() then raise exception 'FORBIDDEN'; end if;
  if a.status <> 'in_progress' then
    return jsonb_build_object('ok', false, 'code', 'NOT_ACTIVE', 'status', a.status);
  end if;
  if now() > a.expires_at then
    perform public._finalize_attempt(a.id, 'auto_submitted');
    return jsonb_build_object('ok', false, 'code', 'EXPIRED', 'status', 'auto_submitted');
  end if;
  if not exists (select 1 from public.attempt_questions where attempt_id = a.id and question_id = p_question) then
    raise exception 'INVALID_QUESTION';
  end if;
  if p_option is not null and not exists (select 1 from public.answer_options where question_id = p_question and option_key = p_option) then
    raise exception 'INVALID_OPTION';
  end if;
  insert into public.user_answers (attempt_id, question_id, selected_option_key, saved_at)
  values (a.id, p_question, p_option, now())
  on conflict (attempt_id, question_id) do update set selected_option_key = excluded.selected_option_key, saved_at = now();
  return jsonb_build_object('ok', true, 'saved_at', now());
end; $$;

create or replace function public.toggle_review_flag(p_attempt uuid, p_question uuid, p_flag boolean)
returns jsonb language plpgsql security definer set search_path = public as $$
declare a public.exam_attempts%rowtype;
begin
  select * into a from public.exam_attempts where id = p_attempt;
  if not found or a.user_id <> auth.uid() then raise exception 'FORBIDDEN'; end if;
  if a.status <> 'in_progress' then return jsonb_build_object('ok', false, 'code', 'NOT_ACTIVE', 'status', a.status); end if;
  if now() > a.expires_at then
    perform public._finalize_attempt(a.id, 'auto_submitted');
    return jsonb_build_object('ok', false, 'code', 'EXPIRED', 'status', 'auto_submitted');
  end if;
  if not exists (select 1 from public.attempt_questions where attempt_id = a.id and question_id = p_question) then
    raise exception 'INVALID_QUESTION';
  end if;
  insert into public.user_answers (attempt_id, question_id, is_marked_for_review, saved_at)
  values (a.id, p_question, coalesce(p_flag, false), now())
  on conflict (attempt_id, question_id) do update set is_marked_for_review = coalesce(p_flag, false), saved_at = now();
  return jsonb_build_object('ok', true);
end; $$;

create or replace function public.log_exam_event(p_attempt uuid, p_type text, p_meta jsonb default '{}'::jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare a public.exam_attempts%rowtype;
begin
  if p_type not in ('tab_hidden','tab_visible','fullscreen_exit','offline','online','resumed') then raise exception 'INVALID_EVENT'; end if;
  select * into a from public.exam_attempts where id = p_attempt;
  if not found or a.user_id <> auth.uid() or a.status <> 'in_progress' then return; end if;
  if coalesce((select (value->>'log_focus_events')::boolean from public.app_settings where key = 'anti_cheat'), false) = false
     and p_type in ('tab_hidden','tab_visible','fullscreen_exit') then return; end if;
  if (select count(*) from public.exam_events where attempt_id = a.id) >= 500 then return; end if;
  insert into public.exam_events (attempt_id, event_type, metadata) values (a.id, p_type, coalesce(p_meta, '{}'::jsonb) - 'token' - 'password');
end; $$;

-- ===== Submit =====
create or replace function public.submit_exam(p_attempt uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare a public.exam_attempts%rowtype;
begin
  select * into a from public.exam_attempts where id = p_attempt;
  if not found or a.user_id <> auth.uid() then raise exception 'FORBIDDEN'; end if;
  if a.status = 'in_progress' then
    perform public._finalize_attempt(a.id, case when now() > a.expires_at then 'auto_submitted'::public.attempt_status else 'submitted'::public.attempt_status end);
    select * into a from public.exam_attempts where id = p_attempt;
  end if;
  return jsonb_build_object('status', a.status, 'total_score', a.total_score);
end; $$;

-- ===== Results (answers only after completion) =====
create or replace function public.get_exam_result(p_attempt uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  a public.exam_attempts%rowtype;
  res public.exam_results%rowtype;
  v_staff boolean := public.has_permission(auth.uid(), 'attempts.view');
  v_settings jsonb;
  v_show_review boolean;
  v_show_expl boolean;
begin
  select * into a from public.exam_attempts where id = p_attempt;
  if not found then raise exception 'NOT_FOUND'; end if;
  if a.user_id <> auth.uid() and not v_staff then raise exception 'FORBIDDEN'; end if;
  if a.status = 'in_progress' and now() >= a.expires_at then
    perform public._finalize_attempt(a.id, 'auto_submitted');
    select * into a from public.exam_attempts where id = p_attempt;
  end if;
  if a.status = 'in_progress' then
    return jsonb_build_object('attempt', jsonb_build_object('id', a.id, 'status', a.status));
  end if;
  select * into res from public.exam_results where attempt_id = a.id;
  select value into v_settings from public.app_settings where key = 'results';
  v_show_review := v_staff or coalesce((v_settings->>'show_review')::boolean, true);
  v_show_expl := v_staff or coalesce((v_settings->>'show_explanations')::boolean, true);

  return jsonb_build_object(
    'attempt', jsonb_build_object('id', a.id, 'user_id', a.user_id, 'status', a.status, 'started_at', a.started_at, 'submitted_at', a.submitted_at,
      'expires_at', a.expires_at, 'duration_seconds', a.duration_seconds, 'total_score', a.total_score, 'max_score', a.max_score,
      'percentage', a.percentage, 'correct_count', a.correct_count, 'incorrect_count', a.incorrect_count, 'unanswered_count', a.unanswered_count,
      'main_subject_1', (select name from public.subjects where id = a.main_subject_1_id),
      'main_subject_2', (select name from public.subjects where id = a.main_subject_2_id),
      'owner_name', (select full_name from public.profiles where id = a.user_id)),
    'result', to_jsonb(res),
    'blocks', (select jsonb_agg(jsonb_build_object('block_type', x.block_type, 'subject_name', s.name, 'sort_order', x.sort_order) order by x.sort_order)
               from public.attempt_test_assignments x join public.subjects s on s.id = x.subject_id where x.attempt_id = a.id),
    'block_stats', (select jsonb_agg(jsonb_build_object('block_type', b.block_type, 'total', b.total, 'answered', b.answered, 'correct', b.correct))
                    from (select aq.block_type, count(*) as total,
                            count(*) filter (where ua.selected_option_key is not null) as answered,
                            count(*) filter (where ua.selected_option_key = ak.correct_option_key) as correct
                          from public.attempt_questions aq
                          left join public.user_answers ua on ua.attempt_id = aq.attempt_id and ua.question_id = aq.question_id
                          left join public.answer_keys ak on ak.question_id = aq.question_id
                          where aq.attempt_id = a.id group by aq.block_type) b),
    'review_enabled', v_show_review,
    'review', case when v_show_review then (
      select jsonb_agg(jsonb_build_object(
        'question_id', q.id, 'position', aq.position, 'block_type', aq.block_type, 'subject_name', s.name,
        'body', q.body, 'image_path', q.image_path, 'topic_tag', q.topic_tag,
        'explanation', case when v_show_expl then q.explanation else null end,
        'selected', ua.selected_option_key, 'correct', ak.correct_option_key,
        'is_correct', (ua.selected_option_key is not null and ua.selected_option_key = ak.correct_option_key),
        'options', (select jsonb_agg(jsonb_build_object('key', o.option_key, 'body', o.body, 'image_path', o.image_path) order by o.option_key)
                    from public.answer_options o where o.question_id = q.id)
      ) order by aq.position)
      from public.attempt_questions aq
      join public.questions q on q.id = aq.question_id
      join public.test_sets ts on ts.id = q.test_set_id
      join public.subjects s on s.id = ts.subject_id
      left join public.user_answers ua on ua.attempt_id = aq.attempt_id and ua.question_id = aq.question_id
      left join public.answer_keys ak on ak.question_id = aq.question_id
      where aq.attempt_id = a.id) else null end
  );
end; $$;

-- ===== Public landing numbers =====
create or replace function public.public_subject_overview()
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'description', s.description, 'category', s.category, 'icon_key', s.icon_key,
      'active_sets', (select count(*) from public.test_sets t where t.subject_id = s.id and t.status = 'active'))
      order by s.category, s.sort_order, s.name), '[]'::jsonb)
  from public.subjects s where s.is_active and not s.is_archived
$$;

-- ===== Admin: dashboard =====
create or replace function public.admin_dashboard_stats()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_today timestamptz := date_trunc('day', now());
begin
  if not public.is_staff(v_uid) then raise exception 'FORBIDDEN'; end if;
  return jsonb_build_object(
    'users_total', (select count(*) from public.profiles),
    'users_today', (select count(*) from public.profiles where created_at >= v_today),
    'attempts_total', (select count(*) from public.exam_attempts),
    'attempts_today', (select count(*) from public.exam_attempts where created_at >= v_today),
    'attempts_in_progress', (select count(*) from public.exam_attempts where status = 'in_progress'),
    'avg_score', (select round(avg(total_score), 1) from public.exam_attempts where status in ('submitted','auto_submitted')),
    'avg_percentage', (select round(avg(percentage), 2) from public.exam_attempts where status in ('submitted','auto_submitted')),
    'subjects_active', (select count(*) from public.subjects where is_active and not is_archived),
    'test_sets_active', (select count(*) from public.test_sets where status = 'active'),
    'processing_queue', (select count(*) from public.test_sets where status = 'processing'),
    'pending_review', (select count(*) from public.test_sets where status in ('needs_review','approved')),
    'open_reports', (select count(*) from public.user_reports where status in ('open','in_review')),
    'pending_deletions', (select count(*) from public.account_deletion_requests where status = 'pending'),
    'daily_attempts', (select coalesce(jsonb_agg(jsonb_build_object('day', d::date, 'count',
        (select count(*) from public.exam_attempts e where e.created_at >= d and e.created_at < d + interval '1 day')) order by d), '[]'::jsonb)
        from generate_series(v_today - interval '13 days', v_today, interval '1 day') d),
    'recent_audit', case when public.has_permission(v_uid, 'audit.view') then
        (select coalesce(jsonb_agg(x order by x.created_at desc), '[]'::jsonb) from (
          select l.id, l.action, l.entity_type, l.entity_id, l.created_at, p.full_name as actor_name
          from public.audit_logs l left join public.profiles p on p.id = l.actor_user_id
          order by l.created_at desc limit 8) x)
      else '[]'::jsonb end
  );
end; $$;

-- ===== Admin: users =====
create or replace function public.admin_list_users(p_search text default null, p_role public.app_role default null, p_blocked boolean default null, p_limit int default 25, p_offset int default 0)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_rows jsonb; v_total int; v_q text := nullif(btrim(coalesce(p_search, '')), '');
begin
  if not public.has_permission(auth.uid(), 'users.view') then raise exception 'FORBIDDEN'; end if;
  with base as (
    select p.id, u.email, p.full_name, p.created_at, p.is_blocked, u.email_confirmed_at, u.last_sign_in_at,
      (select coalesce(array_agg(r.role::text order by r.role), '{}') from public.user_roles r where r.user_id = p.id) as roles
    from public.profiles p join auth.users u on u.id = p.id
    where (v_q is null or u.email ilike '%' || v_q || '%' or p.full_name ilike '%' || v_q || '%')
      and (p_role is null or exists (select 1 from public.user_roles r where r.user_id = p.id and r.role = p_role))
      and (p_blocked is null or p.is_blocked = p_blocked)
  )
  select count(*) into v_total from base;
  with base as (
    select p.id, u.email, p.full_name, p.created_at, p.is_blocked, u.email_confirmed_at, u.last_sign_in_at,
      (select coalesce(array_agg(r.role::text order by r.role), '{}') from public.user_roles r where r.user_id = p.id) as roles
    from public.profiles p join auth.users u on u.id = p.id
    where (v_q is null or u.email ilike '%' || v_q || '%' or p.full_name ilike '%' || v_q || '%')
      and (p_role is null or exists (select 1 from public.user_roles r where r.user_id = p.id and r.role = p_role))
      and (p_blocked is null or p.is_blocked = p_blocked)
    order by p.created_at desc
    limit least(greatest(p_limit, 1), 100) offset greatest(p_offset, 0)
  )
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', b.id, 'email', b.email, 'full_name', b.full_name, 'created_at', b.created_at, 'is_blocked', b.is_blocked,
      'email_confirmed', b.email_confirmed_at is not null, 'last_sign_in_at', b.last_sign_in_at, 'roles', to_jsonb(b.roles),
      'attempts', (select count(*) from public.exam_attempts e where e.user_id = b.id),
      'best_score', (select max(total_score) from public.exam_attempts e where e.user_id = b.id and e.status in ('submitted','auto_submitted'))
    ) order by b.created_at desc), '[]'::jsonb) into v_rows from base b;
  return jsonb_build_object('total', v_total, 'rows', v_rows);
end; $$;

create or replace function public.admin_set_user_blocked(p_user uuid, p_blocked boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.has_permission(auth.uid(), 'users.manage') then raise exception 'FORBIDDEN'; end if;
  if p_user = auth.uid() then raise exception 'CANNOT_BLOCK_SELF'; end if;
  if public.has_role(p_user, 'super_admin') and not public.has_role(auth.uid(), 'super_admin') then raise exception 'FORBIDDEN'; end if;
  update public.profiles set is_blocked = p_blocked where id = p_user;
end; $$;

-- ===== Admin: roles =====
create or replace function public.admin_assign_role(p_user uuid, p_role public.app_role)
returns void language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid();
begin
  if not public.has_permission(v_uid, 'roles.manage') then raise exception 'FORBIDDEN'; end if;
  if p_role in ('super_admin','admin') and not public.has_role(v_uid, 'super_admin') then raise exception 'FORBIDDEN' using detail = 'Faqat Super Admin bu rolni bera oladi.'; end if;
  if not exists (select 1 from public.profiles where id = p_user) then raise exception 'NOT_FOUND'; end if;
  insert into public.user_roles (user_id, role) values (p_user, p_role) on conflict do nothing;
end; $$;

create or replace function public.admin_revoke_role(p_user uuid, p_role public.app_role)
returns void language plpgsql security definer set search_path = public as $$
declare v_uid uuid := auth.uid();
begin
  if not public.has_permission(v_uid, 'roles.manage') then raise exception 'FORBIDDEN'; end if;
  if p_role = 'user' then raise exception 'CANNOT_REVOKE_BASE_ROLE'; end if;
  if p_role in ('super_admin','admin') and not public.has_role(v_uid, 'super_admin') then raise exception 'FORBIDDEN' using detail = 'Faqat Super Admin bu rolni olib tashlay oladi.'; end if;
  if p_role = 'super_admin' and (select count(*) from public.user_roles where role = 'super_admin') <= 1 then
    raise exception 'LAST_SUPER_ADMIN';
  end if;
  delete from public.user_roles where user_id = p_user and role = p_role;
end; $$;

create or replace function public.admin_set_role_permission(p_role public.app_role, p_permission text, p_enabled boolean)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.has_role(auth.uid(), 'super_admin') then raise exception 'FORBIDDEN'; end if;
  if p_role in ('super_admin','user') then raise exception 'INVALID_ROLE'; end if;
  if p_permission not in ('subjects.manage','tests.manage','tests.review','tests.approve','users.view','users.manage','roles.manage',
                          'attempts.view','reports.view','reports.export','reports.handle','announcements.manage','audit.view','settings.manage') then
    raise exception 'INVALID_PERMISSION';
  end if;
  if p_enabled then
    insert into public.role_permissions (role, permission_key) values (p_role, p_permission) on conflict do nothing;
  else
    delete from public.role_permissions where role = p_role and permission_key = p_permission;
  end if;
end; $$;

create or replace function public.admin_list_staff()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.has_permission(auth.uid(), 'roles.manage') then raise exception 'FORBIDDEN'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'email', u.email, 'full_name', p.full_name,
      'roles', (select jsonb_agg(r.role order by r.role) from public.user_roles r where r.user_id = p.id),
      'subject_ids', coalesce((select jsonb_agg(sc.subject_id) from public.staff_subject_scopes sc where sc.user_id = p.id), '[]'::jsonb)
    ) order by p.full_name)
    from public.profiles p join auth.users u on u.id = p.id
    where exists (select 1 from public.user_roles r where r.user_id = p.id and r.role <> 'user')), '[]'::jsonb);
end; $$;

create or replace function public.admin_find_user_by_email(p_email text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v jsonb;
begin
  if not public.has_permission(auth.uid(), 'roles.manage') then raise exception 'FORBIDDEN'; end if;
  select jsonb_build_object('id', u.id, 'email', u.email, 'full_name', p.full_name) into v
  from auth.users u join public.profiles p on p.id = u.id where lower(u.email) = lower(btrim(p_email));
  return v;
end; $$;

-- ===== Admin: attempts & reports =====
create or replace function public.admin_attempts_report(p_from timestamptz default null, p_to timestamptz default null, p_subject uuid default null,
  p_search text default null, p_status public.attempt_status default null, p_limit int default 50, p_offset int default 0)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_uid uuid := auth.uid(); v_full boolean; v_q text := nullif(btrim(coalesce(p_search,'')), ''); v jsonb;
begin
  v_full := public.has_permission(v_uid, 'attempts.view');
  if not (v_full or public.has_permission(v_uid, 'reports.view')) then raise exception 'FORBIDDEN'; end if;
  with base as (
    select e.*, p.full_name, case when public.has_permission(v_uid, 'users.view') then u.email else null end as email,
      s1.name as subject_1, s2.name as subject_2
    from public.exam_attempts e
    left join public.profiles p on p.id = e.user_id
    left join auth.users u on u.id = e.user_id
    join public.subjects s1 on s1.id = e.main_subject_1_id
    join public.subjects s2 on s2.id = e.main_subject_2_id
    where (p_from is null or e.created_at >= p_from) and (p_to is null or e.created_at < p_to)
      and (p_subject is null or e.main_subject_1_id = p_subject or e.main_subject_2_id = p_subject)
      and (p_status is null or e.status = p_status)
      and (v_q is null or p.full_name ilike '%'||v_q||'%' or u.email ilike '%'||v_q||'%')
      and (v_full or public.can_access_subject(v_uid, e.main_subject_1_id) or public.can_access_subject(v_uid, e.main_subject_2_id))
  )
  select jsonb_build_object(
    'total', (select count(*) from base),
    'summary', (select jsonb_build_object('finished', count(*) filter (where status in ('submitted','auto_submitted')),
                  'avg_score', round(avg(total_score) filter (where status in ('submitted','auto_submitted')), 1),
                  'avg_percentage', round(avg(percentage) filter (where status in ('submitted','auto_submitted')), 2),
                  'max_score', max(total_score)) from base),
    'rows', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'user_id', b.user_id, 'full_name', b.full_name, 'email', b.email,
                  'subject_1', b.subject_1, 'subject_2', b.subject_2, 'status', b.status, 'total_score', b.total_score, 'percentage', b.percentage,
                  'correct_count', b.correct_count, 'started_at', b.started_at, 'submitted_at', b.submitted_at, 'duration_seconds', b.duration_seconds,
                  'events', (select count(*) from public.exam_events ev where ev.attempt_id = b.id and ev.event_type in ('tab_hidden','fullscreen_exit')))
                  order by b.created_at desc)
              from (select * from base order by created_at desc limit least(greatest(p_limit,1), 1000) offset greatest(p_offset,0)) b), '[]'::jsonb)
  ) into v;
  return v;
end; $$;

create or replace function public.admin_subject_report(p_from timestamptz default null, p_to timestamptz default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_uid uuid := auth.uid();
begin
  if not (public.has_permission(v_uid, 'attempts.view') or public.has_permission(v_uid, 'reports.view')) then raise exception 'FORBIDDEN'; end if;
  return coalesce((select jsonb_agg(x order by x.attempts desc) from (
    select s.id, s.name, s.category, count(distinct aq.attempt_id) as attempts,
      round(100.0 * count(*) filter (where ua.selected_option_key = ak.correct_option_key) / nullif(count(*), 0), 2) as correct_rate,
      round(100.0 * count(*) filter (where ua.selected_option_key is null) / nullif(count(*), 0), 2) as unanswered_rate
    from public.attempt_questions aq
    join public.exam_attempts e on e.id = aq.attempt_id and e.status in ('submitted','auto_submitted')
    join public.questions q on q.id = aq.question_id
    join public.test_sets ts on ts.id = q.test_set_id
    join public.subjects s on s.id = ts.subject_id
    left join public.user_answers ua on ua.attempt_id = aq.attempt_id and ua.question_id = aq.question_id
    left join public.answer_keys ak on ak.question_id = aq.question_id
    where (p_from is null or e.created_at >= p_from) and (p_to is null or e.created_at < p_to)
      and (public.has_permission(v_uid, 'attempts.view') or public.can_access_subject(v_uid, s.id))
    group by s.id, s.name, s.category) x), '[]'::jsonb);
end; $$;

create or replace function public.question_stats(p_set uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not (public.can_on_test_set(auth.uid(), p_set, 'tests.review') or public.can_on_test_set(auth.uid(), p_set, 'tests.manage') or public.can_on_test_set(auth.uid(), p_set, 'reports.view')) then
    raise exception 'FORBIDDEN';
  end if;
  return coalesce((select jsonb_agg(x order by x.question_number) from (
    select q.question_number, q.topic_tag,
      count(aq.attempt_id) as seen,
      count(ua.selected_option_key) as answered,
      count(*) filter (where ua.selected_option_key = ak.correct_option_key) as correct,
      round(100.0 * count(*) filter (where ua.selected_option_key = ak.correct_option_key) / nullif(count(aq.attempt_id), 0), 1) as correct_rate
    from public.questions q
    left join public.attempt_questions aq on aq.question_id = q.id
      and exists (select 1 from public.exam_attempts e where e.id = aq.attempt_id and e.status in ('submitted','auto_submitted'))
    left join public.user_answers ua on ua.attempt_id = aq.attempt_id and ua.question_id = q.id
    left join public.answer_keys ak on ak.question_id = q.id
    where q.test_set_id = p_set
    group by q.id, q.question_number, q.topic_tag) x), '[]'::jsonb);
end; $$;

create or replace function public.test_set_usage(p_set uuid)
returns int language sql stable security definer set search_path = public as $$
  select count(*)::int from public.attempt_test_assignments where test_set_id = p_set
    and (public.can_on_test_set(auth.uid(), p_set, 'tests.manage') or public.can_on_test_set(auth.uid(), p_set, 'tests.review'))
$$;

-- ===== Function privileges =====
revoke execute on function public._validate_test_set(uuid) from public, anon, authenticated;
revoke execute on function public._pick_test_set(uuid, uuid, int) from public, anon, authenticated;
revoke execute on function public._finalize_attempt(uuid, public.attempt_status) from public, anon, authenticated;
revoke execute on function public._finalize_expired_for_user(uuid) from public, anon, authenticated;
revoke execute on function public.auto_submit_expired_attempts() from public, anon, authenticated;

revoke execute on function public.start_exam(uuid, uuid) from public, anon;
revoke execute on function public.get_exam_session(uuid) from public, anon;
revoke execute on function public.exam_heartbeat(uuid) from public, anon;
revoke execute on function public.save_exam_answer(uuid, uuid, text) from public, anon;
revoke execute on function public.toggle_review_flag(uuid, uuid, boolean) from public, anon;
revoke execute on function public.log_exam_event(uuid, text, jsonb) from public, anon;
revoke execute on function public.submit_exam(uuid) from public, anon;
revoke execute on function public.get_exam_result(uuid) from public, anon;
revoke execute on function public.exam_readiness() from public, anon;
revoke execute on function public.validate_test_set(uuid) from public, anon;
revoke execute on function public.admin_dashboard_stats() from public, anon;
revoke execute on function public.admin_list_users(text, public.app_role, boolean, int, int) from public, anon;
revoke execute on function public.admin_set_user_blocked(uuid, boolean) from public, anon;
revoke execute on function public.admin_assign_role(uuid, public.app_role) from public, anon;
revoke execute on function public.admin_revoke_role(uuid, public.app_role) from public, anon;
revoke execute on function public.admin_set_role_permission(public.app_role, text, boolean) from public, anon;
revoke execute on function public.admin_list_staff() from public, anon;
revoke execute on function public.admin_find_user_by_email(text) from public, anon;
revoke execute on function public.admin_attempts_report(timestamptz, timestamptz, uuid, text, public.attempt_status, int, int) from public, anon;
revoke execute on function public.admin_subject_report(timestamptz, timestamptz) from public, anon;
revoke execute on function public.question_stats(uuid) from public, anon;
revoke execute on function public.test_set_usage(uuid) from public, anon;
revoke execute on function public.log_audit(text, text, text, jsonb) from public, anon;

grant execute on function public.start_exam(uuid, uuid) to authenticated;
grant execute on function public.get_exam_session(uuid) to authenticated;
grant execute on function public.exam_heartbeat(uuid) to authenticated;
grant execute on function public.save_exam_answer(uuid, uuid, text) to authenticated;
grant execute on function public.toggle_review_flag(uuid, uuid, boolean) to authenticated;
grant execute on function public.log_exam_event(uuid, text, jsonb) to authenticated;
grant execute on function public.submit_exam(uuid) to authenticated;
grant execute on function public.get_exam_result(uuid) to authenticated;
grant execute on function public.exam_readiness() to authenticated;
grant execute on function public.validate_test_set(uuid) to authenticated;
grant execute on function public.admin_dashboard_stats() to authenticated;
grant execute on function public.admin_list_users(text, public.app_role, boolean, int, int) to authenticated;
grant execute on function public.admin_set_user_blocked(uuid, boolean) to authenticated;
grant execute on function public.admin_assign_role(uuid, public.app_role) to authenticated;
grant execute on function public.admin_revoke_role(uuid, public.app_role) to authenticated;
grant execute on function public.admin_set_role_permission(public.app_role, text, boolean) to authenticated;
grant execute on function public.admin_list_staff() to authenticated;
grant execute on function public.admin_find_user_by_email(text) to authenticated;
grant execute on function public.admin_attempts_report(timestamptz, timestamptz, uuid, text, public.attempt_status, int, int) to authenticated;
grant execute on function public.admin_subject_report(timestamptz, timestamptz) to authenticated;
grant execute on function public.question_stats(uuid) to authenticated;
grant execute on function public.test_set_usage(uuid) to authenticated;
grant execute on function public.log_audit(text, text, text, jsonb) to authenticated;
grant execute on function public.public_subject_overview() to anon, authenticated;
grant execute on function public.compute_score(int, int, int) to anon, authenticated;
grant execute on function public.auto_submit_expired_attempts() to service_role;

-- ===== Storage policies (buckets are created separately) =====
create policy "staff read test sources" on storage.objects for select to authenticated
  using (bucket_id = 'test-sources' and (public.has_permission(auth.uid(), 'tests.manage') or public.has_permission(auth.uid(), 'tests.review')));
create policy "staff upload test sources" on storage.objects for insert to authenticated
  with check (bucket_id = 'test-sources' and public.has_permission(auth.uid(), 'tests.manage'));
create policy "staff delete test sources" on storage.objects for delete to authenticated
  using (bucket_id = 'test-sources' and public.has_permission(auth.uid(), 'tests.manage'));

create policy "public read question assets" on storage.objects for select
  using (bucket_id = 'question-assets');
create policy "staff upload question assets" on storage.objects for insert to authenticated
  with check (bucket_id = 'question-assets' and (public.has_permission(auth.uid(), 'tests.manage') or public.has_permission(auth.uid(), 'subjects.manage')));
create policy "staff update question assets" on storage.objects for update to authenticated
  using (bucket_id = 'question-assets' and (public.has_permission(auth.uid(), 'tests.manage') or public.has_permission(auth.uid(), 'subjects.manage')));
create policy "staff delete question assets" on storage.objects for delete to authenticated
  using (bucket_id = 'question-assets' and (public.has_permission(auth.uid(), 'tests.manage') or public.has_permission(auth.uid(), 'subjects.manage')));

create policy "public read avatars" on storage.objects for select using (bucket_id = 'avatars');
create policy "own avatar upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own avatar update" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own avatar delete" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
