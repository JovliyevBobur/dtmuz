DROP POLICY IF EXISTS "read permissions" ON public.role_permissions;
CREATE POLICY "read own role permissions" ON public.role_permissions FOR SELECT TO authenticated
USING (public.is_staff(auth.uid()) OR EXISTS (SELECT 1 FROM public.user_roles r WHERE r.user_id = auth.uid() AND r.role = role_permissions.role));

DROP POLICY IF EXISTS "settings read" ON public.app_settings;
DROP POLICY IF EXISTS "settings read anon" ON public.app_settings;
CREATE POLICY "staff read settings" ON public.app_settings FOR SELECT TO authenticated
USING (public.is_staff(auth.uid()));

DROP POLICY IF EXISTS "public read avatars" ON storage.objects;
CREATE POLICY "own or staff read avatars" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'avatars' AND ((storage.foldername(name))[1] = (auth.uid())::text OR public.is_staff(auth.uid())));

DROP POLICY IF EXISTS "public read question assets" ON storage.objects;
CREATE POLICY "signed in read question assets" ON storage.objects FOR SELECT TO authenticated
USING (bucket_id = 'question-assets' AND auth.uid() IS NOT NULL);