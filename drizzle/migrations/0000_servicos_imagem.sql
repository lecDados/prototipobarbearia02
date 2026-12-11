ALTER TABLE public.servicos ADD COLUMN image_url text;
CREATE POLICY "servicos img inserir" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'servicos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "servicos img editar" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'servicos' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "servicos img apagar" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'servicos' AND (storage.foldername(name))[1] = auth.uid()::text);