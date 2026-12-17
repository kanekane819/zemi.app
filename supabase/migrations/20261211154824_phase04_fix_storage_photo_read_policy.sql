-- Correct the public photo read policy without changing admin write policies.
-- Qualify the outer storage object name so the subquery is correlated to the
-- exact object being requested, rather than resolving to spots.name.

drop policy if exists spot_photos_storage_read_published_or_admin
  on storage.objects;

create policy spot_photos_storage_read_published_or_admin
  on storage.objects for select to anon, authenticated
  using (
    bucket_id = 'spot-photos'
    and (
      (select private.is_admin())
      or exists (
        select 1
        from public.spot_photos as photo
        join public.spots as spot on spot.id = photo.spot_id
        where photo.photo_source = 'storage'
          and photo.storage_path = storage.objects.name
          and spot.status = 'published'
      )
    )
  );
