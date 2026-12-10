-- MUSE — video file support (run after 0001_init.sql)
-- Adds a public "videos" bucket (50 MB, mp4/webm/ogg) and widens the
-- storage policies. Uploaded videos are stored as items with
-- type='video', external_url=<public url>, metadata={"is_file": true}.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
  values ('videos', 'videos', true, 52428800, array['video/mp4','video/webm','video/ogg'])
  on conflict (id) do update
    set file_size_limit = 52428800,
        allowed_mime_types = array['video/mp4','video/webm','video/ogg'];

do $$ begin
  drop policy if exists "storage_read_muse" on storage.objects;
  drop policy if exists "storage_insert_muse" on storage.objects;
  drop policy if exists "storage_update_muse" on storage.objects;
  drop policy if exists "storage_delete_muse" on storage.objects;
  drop policy if exists "storage_read" on storage.objects;
  drop policy if exists "storage_insert" on storage.objects;
  drop policy if exists "storage_update" on storage.objects;
  drop policy if exists "storage_delete" on storage.objects;
end $$;

create policy "storage_read_muse" on storage.objects
  for select using (bucket_id in ('board-images', 'avatars', 'videos'));
create policy "storage_insert_muse" on storage.objects
  for insert with check (
    auth.role() = 'authenticated'
    and bucket_id in ('board-images', 'avatars', 'videos')
    and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy "storage_update_muse" on storage.objects
  for update using ((storage.foldername(name))[1] = auth.uid()::text);
create policy "storage_delete_muse" on storage.objects
  for delete using ((storage.foldername(name))[1] = auth.uid()::text);
