DO $migration$
DECLARE definition text;
BEGIN
  definition := pg_get_functiondef('public.bulk_import_test_questions(uuid,text,jsonb,uuid)'::regprocedure);
  IF position('INSERT INTO public.questions(test_set_id,question_number,body,review_status)' in definition) = 0 THEN RAISE EXCEPTION 'Unexpected bulk import definition'; END IF;
  definition := replace(definition, '    FOREACH v_key IN ARRAY', $validation$    IF v_item ? 'image_path' AND v_item->'image_path' <> 'null'::jsonb THEN
      IF jsonb_typeof(v_item->'image_path') IS DISTINCT FROM 'string'
        OR length(v_item->>'image_path') NOT BETWEEN 1 AND 500
        OR split_part(v_item->>'image_path','/',1) <> v_user::text
        OR NOT EXISTS (SELECT 1 FROM storage.objects o WHERE o.bucket_id='question-assets' AND o.name=v_item->>'image_path' AND o.owner_id=v_user::text AND o.metadata->>'mimetype' IN ('image/jpeg','image/png','image/webp') AND (o.metadata->>'size')::bigint BETWEEN 1 AND 5242880)
      THEN RAISE EXCEPTION 'BULK_IMPORT_INVALID'; END IF;
    END IF;
    FOREACH v_key IN ARRAY$validation$);
  definition := replace(definition,
    'INSERT INTO public.questions(test_set_id,question_number,body,review_status) VALUES(v_set,v_index,btrim(v_item->>''body''),''approved'')',
    'INSERT INTO public.questions(test_set_id,question_number,body,review_status,image_path) VALUES(v_set,v_index,btrim(v_item->>''body''),''approved'',v_item->>''image_path'')');
  EXECUTE definition;
END;
$migration$;
REVOKE EXECUTE ON FUNCTION public.bulk_import_test_questions(uuid,text,jsonb,uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.bulk_import_test_questions(uuid,text,jsonb,uuid) TO authenticated, service_role;