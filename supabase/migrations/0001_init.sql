-- MUSE — initial schema, RLS policies, storage setup
-- Run via: supabase db push  (or paste into the Supabase SQL editor)

-- ============================================================
-- TABLES
-- ============================================================

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text unique not null,
  display_name text,
  avatar_url text,
  bio text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.boards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null,
  slug text not null,
  description text,
  cover_url text,
  category text not null default 'Other',
  is_public boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.items (
  id uuid primary key default gen_random_uuid(),
  board_id uuid not null references public.boards (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null check (type in ('image', 'link', 'note', 'palette', 'video', 'canvas')),
  title text,
  description text,
  image_url text,
  external_url text,
  content text,
  colors jsonb not null default '[]'::jsonb,
  metadata jsonb not null default '{}'::jsonb,
  position integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.saved_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  item_id uuid not null references public.items (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, item_id)
);

-- ============================================================
-- INDEXES
-- ============================================================

create index if not exists boards_user_id_idx  on public.boards (user_id);
create index if not exists boards_public_idx   on public.boards (is_public);
create unique index if not exists boards_slug_uidx on public.boards (slug);
create index if not exists items_board_id_idx  on public.items (board_id);
create index if not exists items_user_id_idx   on public.items (user_id);
create index if not exists saved_user_id_idx   on public.saved_items (user_id);

-- ============================================================
-- TRIGGERS
-- ============================================================

-- Keep updated_at fresh
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

create trigger profiles_updated before update on public.profiles
  for each row execute function public.set_updated_at();
create trigger boards_updated before update on public.boards
  for each row execute function public.set_updated_at();
create trigger items_updated before update on public.items
  for each row execute function public.set_updated_at();

-- Auto-create profile on signup with a unique username derived from the email
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare
  base text := lower(regexp_replace(split_part(new.email, '@', 1), '[^a-z0-9]', '', 'g'));
  candidate text;
  n int := 0;
begin
  if base = '' then base := 'muse'; end if;
  candidate := base;
  while exists (select 1 from public.profiles where username = candidate) loop
    n := n + 1;
    candidate := base || n;
  end loop;
  insert into public.profiles (id, username, display_name)
  values (new.id, candidate, coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)));
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Slug availability check that sees across all boards despite RLS.
create or replace function public.slug_taken(p_slug text, p_board_id uuid)
returns boolean language sql security definer stable set search_path = public as $$
  select exists (
    select 1 from public.boards
    where slug = p_slug and (p_board_id is null or id <> p_board_id)
  );
$$;
grant execute on function public.slug_taken(text, uuid) to authenticated, anon;

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

alter table public.profiles    enable row level security;
alter table public.boards      enable row level security;
alter table public.items       enable row level security;
alter table public.saved_items enable row level security;

-- PROFILES: everyone reads public info; only owner writes
create policy "profiles_select" on public.profiles
  for select using (true);
create policy "profiles_insert" on public.profiles
  for insert with check (auth.uid() = id);
create policy "profiles_update" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "profiles_delete" on public.profiles
  for delete using (auth.uid() = id);

-- BOARDS: public readable by anyone, private only by owner
create policy "boards_select" on public.boards
  for select using (is_public or auth.uid() = user_id);
create policy "boards_insert" on public.boards
  for insert with check (auth.uid() = user_id);
create policy "boards_update" on public.boards
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "boards_delete" on public.boards
  for delete using (auth.uid() = user_id);

-- ITEMS: visible when the parent board is visible; writable by the owner only
create policy "items_select" on public.items
  for select using (
    exists (select 1 from public.boards b
            where b.id = items.board_id
              and (b.is_public or b.user_id = auth.uid()))
  );
create policy "items_insert" on public.items
  for insert with check (
    auth.uid() = user_id
    and exists (select 1 from public.boards b
                where b.id = items.board_id and b.user_id = auth.uid())
  );
create policy "items_update" on public.items
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "items_delete" on public.items
  for delete using (auth.uid() = user_id);

-- SAVED_ITEMS: strictly private to each user
create policy "saved_select" on public.saved_items
  for select using (auth.uid() = user_id);
create policy "saved_insert" on public.saved_items
  for insert with check (auth.uid() = user_id);
create policy "saved_delete" on public.saved_items
  for delete using (auth.uid() = user_id);

-- ============================================================
-- STORAGE
-- ============================================================
-- shortcut: buckets are public so images on private boards stay at
-- unguessable URLs rather than signed URLs; upgrade to private
-- buckets + signed URLs if that is not acceptable.

insert into storage.buckets (id, name, public)
  values ('board-images', 'board-images', true),
         ('avatars', 'avatars', true)
  on conflict (id) do nothing;

create policy "storage_read" on storage.objects
  for select using (bucket_id in ('board-images', 'avatars'));
create policy "storage_insert" on storage.objects
  for insert with check (
    auth.role() = 'authenticated'
    and bucket_id in ('board-images', 'avatars')
    and (storage.foldername(name))[1] = auth.uid()::text
  );
create policy "storage_update" on storage.objects
  for update using ((storage.foldername(name))[1] = auth.uid()::text);
create policy "storage_delete" on storage.objects
  for delete using ((storage.foldername(name))[1] = auth.uid()::text);

-- File size limit (5 MB) via bucket policy
update storage.buckets
set file_size_limit = '5242880',
    allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif','image/avif']
where id in ('board-images', 'avatars');
