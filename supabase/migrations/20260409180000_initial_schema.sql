-- Load Vault: orgs, profiles, loads, documents + RLS + storage
-- Apply in Supabase Dashboard → SQL Editor (new query → Run), or via Supabase CLI: supabase db push

-- ---------------------------------------------------------------------------
-- Tables
-- ---------------------------------------------------------------------------
create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'My fleet',
  created_at timestamptz not null default now()
);

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  org_id uuid not null references public.organizations (id) on delete restrict,
  email text,
  role text not null default 'owner' check (role in ('owner', 'member')),
  created_at timestamptz not null default now()
);

create index profiles_org_id_idx on public.profiles (org_id);

create table public.loads (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null references public.organizations (id) on delete cascade,
  broker_name text,
  reference text,
  pickup_date date,
  delivery_date date,
  truck_unit text,
  trailer_unit text,
  missing_pod boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null
);

create index loads_org_id_idx on public.loads (org_id);
create index loads_created_at_idx on public.loads (created_at desc);

create table public.documents (
  id uuid primary key default gen_random_uuid(),
  load_id uuid not null references public.loads (id) on delete cascade,
  storage_path text not null,
  doc_type text not null
    check (
      doc_type in (
        'rate_con',
        'bol',
        'pod',
        'fuel',
        'lumper',
        'other'
      )
    ),
  original_filename text,
  sort_order int not null default 0,
  note text,
  created_at timestamptz not null default now(),
  created_by uuid references auth.users (id) on delete set null,
  unique (load_id, storage_path)
);

create index documents_load_id_idx on public.documents (load_id);

-- ---------------------------------------------------------------------------
-- updated_at on loads
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger loads_set_updated_at
  before update on public.loads
  for each row
  execute procedure public.set_updated_at();

-- ---------------------------------------------------------------------------
-- New user → organization + profile
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  new_org_id uuid;
  display_name text;
begin
  display_name := coalesce(
    new.raw_user_meta_data ->> 'full_name',
    split_part(coalesce(new.email, 'user'), '@', 1),
    'My fleet'
  );

  insert into public.organizations (name)
  values (display_name)
  returning id into new_org_id;

  insert into public.profiles (id, org_id, email, role)
  values (new.id, new_org_id, new.email, 'owner');

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute procedure public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.organizations enable row level security;
alter table public.profiles enable row level security;
alter table public.loads enable row level security;
alter table public.documents enable row level security;

-- Organizations: members can read their org
create policy "organizations_select_member"
  on public.organizations
  for select
  to authenticated
  using (
    id in (select org_id from public.profiles where id = auth.uid())
  );

create policy "organizations_update_owner"
  on public.organizations
  for update
  to authenticated
  using (
    id in (
      select org_id from public.profiles
      where id = auth.uid() and role = 'owner'
    )
  )
  with check (
    id in (
      select org_id from public.profiles
      where id = auth.uid() and role = 'owner'
    )
  );

-- Profiles: read own row; update own row
create policy "profiles_select_own"
  on public.profiles
  for select
  to authenticated
  using (id = auth.uid());

create policy "profiles_update_own"
  on public.profiles
  for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Loads: full CRUD within org
create policy "loads_select_org"
  on public.loads
  for select
  to authenticated
  using (
    org_id in (select org_id from public.profiles where id = auth.uid())
  );

create policy "loads_insert_org"
  on public.loads
  for insert
  to authenticated
  with check (
    org_id in (select org_id from public.profiles where id = auth.uid())
    and (created_by is null or created_by = auth.uid())
  );

create policy "loads_update_org"
  on public.loads
  for update
  to authenticated
  using (
    org_id in (select org_id from public.profiles where id = auth.uid())
  )
  with check (
    org_id in (select org_id from public.profiles where id = auth.uid())
  );

create policy "loads_delete_org"
  on public.loads
  for delete
  to authenticated
  using (
    org_id in (select org_id from public.profiles where id = auth.uid())
  );

-- Documents: via parent load org
create policy "documents_select_org"
  on public.documents
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.loads l
      join public.profiles p on p.org_id = l.org_id and p.id = auth.uid()
      where l.id = documents.load_id
    )
  );

create policy "documents_insert_org"
  on public.documents
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.loads l
      join public.profiles p on p.org_id = l.org_id and p.id = auth.uid()
      where l.id = documents.load_id
    )
    and (created_by is null or created_by = auth.uid())
  );

create policy "documents_update_org"
  on public.documents
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.loads l
      join public.profiles p on p.org_id = l.org_id and p.id = auth.uid()
      where l.id = documents.load_id
    )
  )
  with check (
    exists (
      select 1
      from public.loads l
      join public.profiles p on p.org_id = l.org_id and p.id = auth.uid()
      where l.id = documents.load_id
    )
  );

create policy "documents_delete_org"
  on public.documents
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.loads l
      join public.profiles p on p.org_id = l.org_id and p.id = auth.uid()
      where l.id = documents.load_id
    )
  );

-- ---------------------------------------------------------------------------
-- Storage: private bucket for load files
-- Path convention: {org_id}/{load_id}/{object_id}_{filename}
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'load-documents',
  'load-documents',
  false,
  52428800, -- 50 MB per object; tighten MIME list in dashboard if you want
  null
)
on conflict (id) do nothing;

-- First path segment must be user's org_id (as text)
create policy "storage_load_documents_select"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'load-documents'
    and (storage.foldername(name))[1] in (
      select org_id::text from public.profiles where id = auth.uid()
    )
  );

create policy "storage_load_documents_insert"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'load-documents'
    and (storage.foldername(name))[1] in (
      select org_id::text from public.profiles where id = auth.uid()
    )
  );

create policy "storage_load_documents_update"
  on storage.objects
  for update
  to authenticated
  using (
    bucket_id = 'load-documents'
    and (storage.foldername(name))[1] in (
      select org_id::text from public.profiles where id = auth.uid()
    )
  )
  with check (
    bucket_id = 'load-documents'
    and (storage.foldername(name))[1] in (
      select org_id::text from public.profiles where id = auth.uid()
    )
  );

create policy "storage_load_documents_delete"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'load-documents'
    and (storage.foldername(name))[1] in (
      select org_id::text from public.profiles where id = auth.uid()
    )
  );
