CREATE OR REPLACE FUNCTION public.bulk_import_test_questions(p_subject uuid, p_title text, p_questions jsonb, p_test_set uuid DEFAULT NULL)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_user uuid := auth.uid(); v_set uuid; v_expected integer; v_count integer; v_item jsonb; v_q uuid; v_key text; v_index integer := 0; v_status public.test_set_status;
BEGIN
  IF v_user IS NULL OR NOT public.has_permission(v_user, 'tests.manage') OR NOT public.can_access_subject(v_user, p_subject) OR EXISTS (SELECT 1 FROM public.profiles WHERE id=v_user AND is_blocked) THEN RAISE EXCEPTION 'FORBIDDEN'; END IF;
  SELECT CASE WHEN category='main' THEN 30 ELSE compulsory_question_count END INTO v_expected FROM public.subjects WHERE id=p_subject AND NOT is_archived;
  IF v_expected IS NULL THEN RAISE EXCEPTION 'NOT_FOUND'; END IF;
  IF jsonb_typeof(p_questions) IS DISTINCT FROM 'array' THEN RAISE EXCEPTION 'BULK_IMPORT_INVALID'; END IF;
  v_count := jsonb_array_length(p_questions);
  IF v_count NOT IN (10,30) OR v_count <> v_expected THEN RAISE EXCEPTION 'BULK_IMPORT_COUNT'; END IF;
  IF p_title IS NULL OR length(btrim(p_title)) NOT BETWEEN 1 AND 200 THEN RAISE EXCEPTION 'BULK_IMPORT_INVALID'; END IF;
  FOR v_item IN SELECT value FROM jsonb_array_elements(p_questions) LOOP
    IF jsonb_typeof(v_item) IS DISTINCT FROM 'object' OR jsonb_typeof(v_item->'body') IS DISTINCT FROM 'string' OR length(btrim(v_item->>'body')) NOT BETWEEN 1 AND 20000 OR jsonb_typeof(v_item->'options') IS DISTINCT FROM 'object' OR COALESCE(v_item->>'correct','') NOT IN ('A','B','C','D') THEN RAISE EXCEPTION 'BULK_IMPORT_INVALID'; END IF;
    FOREACH v_key IN ARRAY ARRAY['A','B','C','D'] LOOP
      IF jsonb_typeof(v_item->'options'->v_key) IS DISTINCT FROM 'string' OR length(btrim(v_item->'options'->>v_key)) NOT BETWEEN 1 AND 10000 THEN RAISE EXCEPTION 'BULK_IMPORT_INVALID'; END IF;
    END LOOP;
  END LOOP;
  IF p_test_set IS NULL THEN
    INSERT INTO public.test_sets(subject_id,title,created_by,status) VALUES(p_subject,btrim(p_title),v_user,'draft') RETURNING id INTO v_set;
  ELSE
    SELECT id,status INTO v_set,v_status FROM public.test_sets WHERE id=p_test_set AND subject_id=p_subject FOR UPDATE;
    IF v_set IS NULL THEN RAISE EXCEPTION 'NOT_FOUND'; END IF;
    IF NOT public.can_on_test_set(v_user,v_set,'tests.manage') THEN RAISE EXCEPTION 'FORBIDDEN'; END IF;
    IF v_status IN ('active','archived','processing') THEN RAISE EXCEPTION 'TEST_SET_LOCKED'; END IF;
    IF EXISTS (SELECT 1 FROM public.questions WHERE test_set_id=v_set) THEN RAISE EXCEPTION 'BULK_IMPORT_NOT_EMPTY'; END IF;
  END IF;
  FOR v_item IN SELECT value FROM jsonb_array_elements(p_questions) LOOP
    v_index := v_index+1;
    INSERT INTO public.questions(test_set_id,question_number,body,review_status) VALUES(v_set,v_index,btrim(v_item->>'body'),'approved') RETURNING id INTO v_q;
    INSERT INTO public.answer_options(question_id,option_key,body,sort_order) SELECT v_q,k,btrim(v_item->'options'->>k),ord::integer-1 FROM unnest(ARRAY['A','B','C','D']) WITH ORDINALITY AS x(k,ord);
    INSERT INTO public.answer_keys(question_id,correct_option_key,verified_by,verified_at) VALUES(v_q,v_item->>'correct',v_user,now());
  END LOOP;
  PERFORM public.log_audit('bulk_import','test_sets',v_set::text,jsonb_build_object('question_count',v_count));
  RETURN v_set;
END;
$$;
REVOKE ALL ON FUNCTION public.bulk_import_test_questions(uuid,text,jsonb,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.bulk_import_test_questions(uuid,text,jsonb,uuid) TO authenticated,service_role;