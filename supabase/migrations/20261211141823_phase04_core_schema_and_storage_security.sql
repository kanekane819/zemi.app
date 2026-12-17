-- Phase 04: core schema and security for tourism content.
-- This migration defines schema only. It does not import existing spot data.
-- Keep this bucket private. Signed URLs remain usable until expiry even if a spot
-- is unpublished, so do not issue long-lived public-facing signed URLs.

create schema private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to anon, authenticated;

create table public.spots (
  id text primary key,
  name text not null,
  city_id text not null,
  city_name text not null,
  summary text not null,
  keywords text[] not null default '{}'::text[],
  stay_min_minutes integer,
  stay_recommended_minutes integer,
  stay_max_minutes integer,
  opening_hours text,
  closed_days text,
  last_entry_time text,
  temporary_closure text,
  seasonal_hours jsonb,
  price text,
  address text,
  latitude numeric,
  longitude numeric,
  info_source text,
  official_url text,
  phone text,
  parking_info text,
  toilet_info text,
  accessibility_info text,
  rainy_day_suitable boolean,
  recommended_activity text,
  seasonal_highlights text,
  nearby_recommendations jsonb,
  local_pick boolean not null default false,
  image_tone text,
  status text not null default 'draft',
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint spots_status_check
    check (status in ('draft', 'published', 'private')),
  constraint spots_stay_nonnegative_check
    check (
      (stay_min_minutes is null or stay_min_minutes >= 0)
      and (stay_recommended_minutes is null or stay_recommended_minutes >= 0)
      and (stay_max_minutes is null or stay_max_minutes >= 0)
    ),
  constraint spots_stay_order_check
    check (
      (stay_min_minutes is null or stay_recommended_minutes is null or stay_min_minutes <= stay_recommended_minutes)
      and (stay_recommended_minutes is null or stay_max_minutes is null or stay_recommended_minutes <= stay_max_minutes)
      and (stay_min_minutes is null or stay_max_minutes is null or stay_min_minutes <= stay_max_minutes)
    ),
  constraint spots_coordinates_pair_check
    check ((latitude is null) = (longitude is null)),
  constraint spots_latitude_range_check
    check (latitude is null or latitude between -90 and 90),
  constraint spots_longitude_range_check
    check (longitude is null or longitude between -180 and 180)
);

create table public.genres (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  description text,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now()
);

create table public.tags (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now()
);

create table public.spot_genres (
  spot_id text not null references public.spots (id) on delete cascade,
  genre_id uuid not null references public.genres (id) on delete restrict,
  primary key (spot_id, genre_id)
);

create table public.spot_tags (
  spot_id text not null references public.spots (id) on delete cascade,
  tag_id uuid not null references public.tags (id) on delete restrict,
  primary key (spot_id, tag_id)
);

create table public.spot_relations (
  spot_id text not null references public.spots (id) on delete cascade,
  related_spot_id text not null references public.spots (id) on delete cascade,
  primary key (spot_id, related_spot_id),
  constraint spot_relations_no_self_reference_check
    check (spot_id <> related_spot_id)
);

create table public.spot_photos (
  id uuid primary key default gen_random_uuid(),
  spot_id text not null references public.spots (id) on delete cascade,
  photo_source text not null,
  storage_path text unique,
  external_url text,
  caption text,
  capture_date date,
  capture_period text,
  sort_order integer not null default 0,
  is_primary boolean not null default false,
  source_url text,
  provider text,
  photographer text,
  rights_holder text,
  license_name text,
  permission_note text,
  created_at timestamptz not null default pg_catalog.now(),
  updated_at timestamptz not null default pg_catalog.now(),
  constraint spot_photos_source_check
    check (
      (photo_source = 'storage' and storage_path is not null and external_url is null)
      or (photo_source = 'external_url' and storage_path is null and external_url is not null)
    ),
  constraint spot_photos_capture_precision_check
    check (capture_date is null or capture_period is null),
  constraint spot_photos_sort_order_check
    check (sort_order >= 0)
);

create unique index spot_photos_one_primary_per_spot_idx
  on public.spot_photos (spot_id)
  where is_primary;

create table public.admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  is_active boolean not null default true,
  created_at timestamptz not null default pg_catalog.now()
);

-- Index foreign-key columns not already covered by the leading column of a key.
create index spot_genres_genre_id_idx on public.spot_genres (genre_id);
create index spot_tags_tag_id_idx on public.spot_tags (tag_id);
create index spot_relations_related_spot_id_idx on public.spot_relations (related_spot_id);
create index spot_photos_spot_id_sort_order_idx on public.spot_photos (spot_id, sort_order);
create index spots_status_city_idx on public.spots (status, city_id);

create function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := pg_catalog.now();
  return new;
end;
$$;

revoke all on function private.set_updated_at() from public, anon, authenticated, service_role;

create trigger spots_set_updated_at
  before update on public.spots
  for each row execute function private.set_updated_at();
create trigger genres_set_updated_at
  before update on public.genres
  for each row execute function private.set_updated_at();
create trigger tags_set_updated_at
  before update on public.tags
  for each row execute function private.set_updated_at();
create trigger spot_photos_set_updated_at
  before update on public.spot_photos
  for each row execute function private.set_updated_at();

-- The function can only answer whether the current Auth user is an active admin.
-- Its owner (postgres in the Supabase migration context) can read admins despite RLS.
-- It uses no dynamic SQL and an empty search_path to prevent object shadowing.
create function private.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
set row_security = off
as $$
  select exists (
    select 1
    from public.admins as admin_row
    where admin_row.user_id = (select auth.uid())
      and (select auth.uid()) is not null
      and admin_row.is_active
  );
$$;

alter function private.is_admin() owner to postgres;
revoke all on function private.is_admin() from public, anon, authenticated, service_role;
grant execute on function private.is_admin() to anon, authenticated;

alter table public.spots enable row level security;
alter table public.genres enable row level security;
alter table public.tags enable row level security;
alter table public.spot_genres enable row level security;
alter table public.spot_tags enable row level security;
alter table public.spot_relations enable row level security;
alter table public.spot_photos enable row level security;
alter table public.admins enable row level security;

-- Published rows are readable without login. Active admins can preview/manage all states.
create policy spots_read_published_or_admin
  on public.spots for select to anon, authenticated
  using (status = 'published' or (select private.is_admin()));
create policy spots_manage_admin
  on public.spots for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy genres_read_active_or_admin
  on public.genres for select to anon, authenticated
  using (is_active or (select private.is_admin()));
create policy genres_manage_admin
  on public.genres for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy tags_read_active_or_admin
  on public.tags for select to anon, authenticated
  using (is_active or (select private.is_admin()));
create policy tags_manage_admin
  on public.tags for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy spot_genres_read_published_or_admin
  on public.spot_genres for select to anon, authenticated
  using (
    (select private.is_admin())
    or exists (
      select 1 from public.spots as spot
      where spot.id = spot_id and spot.status = 'published'
    )
  );
create policy spot_genres_manage_admin
  on public.spot_genres for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy spot_tags_read_published_or_admin
  on public.spot_tags for select to anon, authenticated
  using (
    (select private.is_admin())
    or exists (
      select 1 from public.spots as spot
      where spot.id = spot_id and spot.status = 'published'
    )
  );
create policy spot_tags_manage_admin
  on public.spot_tags for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy spot_relations_read_published_or_admin
  on public.spot_relations for select to anon, authenticated
  using (
    (select private.is_admin())
    or (
      exists (
        select 1 from public.spots as source_spot
        where source_spot.id = spot_id and source_spot.status = 'published'
      )
      and exists (
        select 1 from public.spots as target_spot
        where target_spot.id = related_spot_id and target_spot.status = 'published'
      )
    )
  );
create policy spot_relations_manage_admin
  on public.spot_relations for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy spot_photos_read_published_or_admin
  on public.spot_photos for select to anon, authenticated
  using (
    (select private.is_admin())
    or exists (
      select 1 from public.spots as spot
      where spot.id = spot_id and spot.status = 'published'
    )
  );
create policy spot_photos_manage_admin
  on public.spot_photos for all to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

-- admins intentionally has no client-facing policies or grants.

-- The project disables automatic Data API grants, so expose only needed privileges.
grant usage on schema public to anon, authenticated;

revoke all on table
  public.spots, public.genres, public.tags, public.spot_genres,
  public.spot_tags, public.spot_relations, public.spot_photos, public.admins
  from public, anon, authenticated;
revoke all on table public.admins from service_role;

grant select on table
  public.spots, public.genres, public.tags, public.spot_genres,
  public.spot_tags, public.spot_relations, public.spot_photos
  to anon, authenticated;

grant insert, update, delete on table
  public.spots, public.genres, public.tags, public.spot_genres,
  public.spot_tags, public.spot_relations, public.spot_photos
  to authenticated;

insert into storage.buckets (id, name, public)
values ('spot-photos', 'spot-photos', false)
on conflict (id) do update set public = false;

-- Private bucket: downloads are checked against current publication state.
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
          and photo.storage_path = name
          and spot.status = 'published'
      )
    )
  );

create policy spot_photos_storage_insert_admin
  on storage.objects for insert to authenticated
  with check (bucket_id = 'spot-photos' and (select private.is_admin()));

create policy spot_photos_storage_update_admin
  on storage.objects for update to authenticated
  using (bucket_id = 'spot-photos' and (select private.is_admin()))
  with check (bucket_id = 'spot-photos' and (select private.is_admin()));

create policy spot_photos_storage_delete_admin
  on storage.objects for delete to authenticated
  using (bucket_id = 'spot-photos' and (select private.is_admin()));

comment on table public.spots is
  'Tourism spots. Existing string IDs are retained; stay time values remain nullable until confirmed.';
comment on column public.spot_photos.capture_period is
  'Free-form approximate capture period (for example, a year or season) when an exact date is unknown.';
comment on table public.admins is
  'Trusted allowlist of Supabase Auth user IDs. Manage through a trusted administrative path, never the client Data API.';
