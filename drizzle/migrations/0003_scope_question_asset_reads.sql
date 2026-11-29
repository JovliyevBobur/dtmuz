CREATE OR REPLACE FUNCTION public.can_read_question_asset(p_path text)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $function$
  SELECT auth.uid() IS NOT NULL AND (
    public.has_role(auth.uid(), 'super_admin')
    OR EXISTS (
      SELECT 1 FROM public.questions q
      JOIN public.test_sets t ON t.id = q.test_set_id
      WHERE (q.image_path = p_path OR EXISTS (
        SELECT 1 FROM public.answer_options o WHERE o.question_id = q.id AND o.image_path = p_path
      )) AND (
        public.can_on_test_set(auth.uid(), q.test_set_id, 'tests.manage')
        OR public.can_on_test_set(auth.uid(), q.test_set_id, 'tests.review')
        OR EXISTS (
          SELECT 1 FROM public.attempt_questions aq
          JOIN public.exam_attempts a ON a.id = aq.attempt_id
          WHERE aq.question_id = q.id AND a.user_id = auth.uid()
          AND (a.status = 'in_progress' OR COALESCE(
            (SELECT (value->>'show_review')::boolean FROM public.app_settings WHERE key = 'results'), true
          ))
        )
      )
    )
    OR EXISTS (
      SELECT 1 FROM public.subjects s WHERE s.image_path = p_path
      AND public.has_permission(auth.uid(), 'subjects.manage')
      AND public.can_access_subject(auth.uid(), s.id)
    )
  );
$function$;
REVOKE ALL ON FUNCTION public.can_read_question_asset(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_read_question_asset(text) TO authenticated, service_role;
ALTER POLICY "signed in read question assets" ON storage.objects
TO authenticated
USING (bucket_id = 'question-assets' AND (
  owner_id = (SELECT auth.uid()::text)
  OR public.can_read_question_asset(name)
));