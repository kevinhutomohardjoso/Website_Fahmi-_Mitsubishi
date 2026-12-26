-- Jalankan di proyek Supabase baru, lalu buat user admin di Auth
-- dan jalankan: insert into admins values ('ID_USER_ADMIN');

create table if not exists admins (
  user_id uuid primary key references auth.users on delete cascade
);

create table if not exists profile (
  id int primary key default 1 check (id = 1),
  sales_name text,
  photo_url text,
  bio text,
  whatsapp text,
  socials jsonb not null default '{}',
  service_area text,
  dealer_name text,
  dealer_address text,
  maps_url text,
  official_account text,
  logo_url text,
  favicon_url text,
  color_primary text,
  color_primary_dark text,
  seo_title text,
  seo_description text,
  share_image_url text,
  wa_messages jsonb not null default '{}',
  monthly_target int
);
insert into profile (id) values (1) on conflict (id) do nothing;

create table if not exists sections (
  key text primary key,
  title text,
  subtitle text,
  body text,
  image_url text,
  button_label text,
  button_link text,
  visible boolean not null default true,
  sort int not null default 0
);
insert into sections (key, sort) values
  ('header', 0),
  ('hero', 1),
  ('promo', 2),
  ('featured', 3),
  ('cars', 4),
  ('benefits', 5),
  ('gallery', 6),
  ('testimonials', 7),
  ('credit', 8),
  ('trade_in', 9),
  ('faq', 10),
  ('antifraud', 11),
  ('contact', 12),
  ('location', 13),
  ('footer', 14)
on conflict (key) do nothing;

create table if not exists brands (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  logo_url text,
  archived boolean not null default false
);

create table if not exists cars (
  id uuid primary key default gen_random_uuid(),
  brand_id uuid not null references brands,
  name text not null,
  category text,
  description text,
  brochure_url text,
  specs jsonb not null default '[]',
  status text not null default 'ready' check (status in ('ready', 'indent', 'promo', 'terjual')),
  featured boolean not null default false,
  visible boolean not null default true,
  sort int not null default 0
);

create table if not exists variants (
  id uuid primary key default gen_random_uuid(),
  car_id uuid not null references cars on delete cascade,
  name text not null,
  price bigint not null check (price >= 0),
  price_region text,
  price_updated_at date not null default current_date,
  sort int not null default 0
);

create table if not exists colors (
  id uuid primary key default gen_random_uuid(),
  car_id uuid not null references cars on delete cascade,
  name text not null,
  hex text,
  photo_url text,
  sort int not null default 0
);

create table if not exists car_photos (
  id uuid primary key default gen_random_uuid(),
  car_id uuid not null references cars on delete cascade,
  section text not null check (section in ('eksterior', 'interior', 'keamanan', 'performa')),
  url text not null,
  title text,
  caption text,
  variant_note text,
  is_cover boolean not null default false,
  sort int not null default 0
);

create table if not exists gallery (
  id uuid primary key default gen_random_uuid(),
  url text not null,
  caption text,
  car_name text,
  brand_name text,
  city text,
  taken_on date,
  visible boolean not null default true,
  sort int not null default 0
);

create table if not exists testimonials (
  id uuid primary key default gen_random_uuid(),
  buyer_name text,
  body text,
  image_url text,
  visible boolean not null default true,
  sort int not null default 0
);

create table if not exists benefits (
  id uuid primary key default gen_random_uuid(),
  icon text,
  title text not null,
  body text,
  visible boolean not null default true,
  sort int not null default 0
);
alter table benefits add column if not exists icon text;

create table if not exists faqs (
  id uuid primary key default gen_random_uuid(),
  question text not null,
  answer text not null,
  visible boolean not null default true,
  sort int not null default 0
);

create table if not exists credit_docs (
  id uuid primary key default gen_random_uuid(),
  applicant text not null check (applicant in ('perorangan', 'karyawan', 'wiraswasta', 'perusahaan')),
  item text not null,
  sort int not null default 0
);

create table if not exists promos (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  body text,
  image_url text,
  starts_on date not null default current_date,
  ends_on date not null check (ends_on >= starts_on)
);

create table if not exists leads (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text,
  car_id uuid references cars on delete set null,
  source text,
  status text not null default 'baru' check (status in ('baru', 'follow_up', 'deal', 'batal')),
  cancel_reason text,
  notes text,
  follow_up_on date,
  created_at timestamptz not null default now()
);

create table if not exists sales (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references leads on delete set null,
  brand_name text not null,
  car_name text not null,
  variant_name text,
  color_name text,
  dealer_name text,
  sold_on date not null default current_date
);

create table if not exists events (
  id bigint generated always as identity primary key,
  type text not null check (type in ('page_view', 'car_view', 'wa_click', 'form_open', 'form_submit')),
  car_id uuid references cars on delete set null,
  session_id text check (length(session_id) <= 64),
  source text check (length(source) <= 30),
  created_at timestamptz not null default now()
);
create index if not exists events_time on events (created_at, type);

-- Hak akses & RLS
create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public
as $$ select exists (select 1 from admins where user_id = auth.uid()) $$;

do $$
declare t text;
begin
  foreach t in array array['admins','profile','sections','brands','cars','variants','colors',
    'car_photos','gallery','testimonials','benefits','faqs','credit_docs','promos',
    'leads','sales','events'] loop
    execute format('alter table %I enable row level security', t);
    execute format('grant select, insert, update, delete on %I to authenticated', t);
    if t <> 'admins' then
      execute format('drop policy if exists admin_all on %I', t);
      execute format('create policy admin_all on %I for all to authenticated
        using (is_admin()) with check (is_admin())', t);
    end if;
  end loop;
end $$;

-- Admin bisa membaca status admin dirinya sendiri
drop policy if exists admin_self_read on admins;
create policy admin_self_read on admins for select to authenticated
  using (user_id = auth.uid());

grant select on profile, sections, brands, cars, variants, colors, car_photos,
  gallery, testimonials, benefits, faqs, credit_docs, promos to anon;
grant insert on events to anon;

drop policy if exists public_read on profile;
create policy public_read on profile for select to anon using (true);

drop policy if exists public_read on sections;
create policy public_read on sections for select to anon using (visible);

drop policy if exists public_read on brands;
create policy public_read on brands for select to anon using (not archived);

drop policy if exists public_read on cars;
create policy public_read on cars for select to anon
  using (visible and exists (select 1 from brands b where b.id = brand_id and not b.archived));

drop policy if exists public_read on variants;
create policy public_read on variants for select to anon
  using (exists (select 1 from cars c where c.id = car_id and c.visible));

drop policy if exists public_read on colors;
create policy public_read on colors for select to anon
  using (exists (select 1 from cars c where c.id = car_id and c.visible));

drop policy if exists public_read on car_photos;
create policy public_read on car_photos for select to anon
  using (exists (select 1 from cars c where c.id = car_id and c.visible));

drop policy if exists public_read on gallery;
create policy public_read on gallery for select to anon using (visible);

drop policy if exists public_read on testimonials;
create policy public_read on testimonials for select to anon using (visible);

drop policy if exists public_read on benefits;
create policy public_read on benefits for select to anon using (visible);

drop policy if exists public_read on faqs;
create policy public_read on faqs for select to anon using (visible);

drop policy if exists public_read on credit_docs;
create policy public_read on credit_docs for select to anon using (true);

drop policy if exists public_read on promos;
create policy public_read on promos for select to anon
  using ((now() at time zone 'Asia/Jakarta')::date between starts_on and ends_on);

drop policy if exists public_insert on events;
create policy public_insert on events for insert to anon with check (true);

-- Penyimpanan foto dan brosur
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;

drop policy if exists media_admin on storage.objects;
create policy media_admin on storage.objects for all to authenticated
  using (bucket_id = 'media' and public.is_admin())
  with check (bucket_id = 'media' and public.is_admin());
