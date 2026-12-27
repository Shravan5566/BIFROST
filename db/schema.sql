-- BIFROST FH-3 Supabase / PostgreSQL + PostGIS Schema
-- Idempotent script: safe to paste and run in Supabase SQL Editor.

create extension if not exists postgis;

-- 1. Disaster Events
create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  event_type text check (event_type in ('flood', 'fire')),
  start_date date not null,
  end_date date not null,
  district text not null,
  area_geojson jsonb,
  created_at timestamptz default now()
);

-- 2. Synthetic Claimants
create table if not exists claimants (
  id uuid primary key default gen_random_uuid(),
  name_synthetic text not null,
  phone_masked text not null,
  tenure_type text check (tenure_type in ('owner', 'tenant', 'sharecropper')),
  assisted_entry boolean default false,
  consent_recorded boolean not null default true,
  created_at timestamptz default now()
);

-- 3. PostGIS Farm Parcels
create table if not exists parcels (
  id uuid primary key default gen_random_uuid(),
  geom geometry(Polygon, 4326) not null,
  geojson jsonb not null,
  source text check (source in ('drawn', 'gps_walk', 'synthetic')),
  area_ha numeric generated always as (ST_Area(geom::geography) / 10000.0) stored,
  created_at timestamptz default now()
);

create index if not exists idx_parcels_geom on parcels using gist (geom);

-- 4. Claims
create table if not exists claims (
  id uuid primary key default gen_random_uuid(),
  claim_code text unique not null,
  event_id uuid references events(id),
  claimant_id uuid references claimants(id),
  parcel_id uuid references parcels(id),
  status text check (status in ('DRAFT', 'COLLECTING', 'SCORED', 'IN_REVIEW', 'DECIDED')) default 'DRAFT',
  completeness int default 0,
  band text default 'NEEDS FIELD HELP',
  evidence_state jsonb default '{}'::jsonb,
  flags jsonb default '[]'::jsonb,
  custom_weights jsonb,
  decision_outcome text,
  decision_reason text,
  decided_at timestamptz,
  created_at timestamptz default now()
);

-- 5. Geospatial & Document Evidence
create table if not exists evidence (
  id uuid primary key default gen_random_uuid(),
  claim_id uuid references claims(id) on delete cascade,
  kind text not null,
  value jsonb not null,
  source text not null,
  sha256 text not null,
  captured_at timestamptz default now()
);

-- 6. Single-Use Witness Invites
create table if not exists invites (
  id uuid primary key default gen_random_uuid(),
  claim_id uuid references claims(id) on delete cascade,
  role text check (role in ('neighbour', 'official')) not null,
  token_hash text unique not null,
  code_hash text not null,
  used boolean default false,
  expires_at timestamptz not null,
  created_at timestamptz default now()
);

-- 7. Witness Attestations
create table if not exists attestations (
  id uuid primary key default gen_random_uuid(),
  claim_id uuid references claims(id) on delete cascade,
  invite_id uuid references invites(id),
  role text not null,
  attester_name text not null,
  phone_hash text not null,
  relationship text not null,
  crop_before text not null,
  observation text not null,
  is_relative boolean not null,
  agrees boolean default true,
  assisted_entry boolean default false,
  created_at timestamptz default now()
);

-- 8. Sealed Draft Claim Packets
create table if not exists packets (
  id uuid primary key default gen_random_uuid(),
  claim_id uuid references claims(id) on delete cascade,
  version int not null,
  pdf_sha256 text not null,
  ledger_head text not null,
  storage_path text not null,
  created_at timestamptz default now()
);

-- 9. Tamper-Evident SHA-256 Hash-Chain Ledger
create table if not exists ledger (
  seq bigserial primary key,
  claim_id uuid references claims(id) on delete cascade,
  event_canonical text not null,
  prev_hash text not null,
  hash text not null unique,
  created_at timestamptz default now()
);

-- RPC 1: Insert parcel and check >10% geometric overlap against existing parcels
create or replace function save_parcel_and_check_overlap(
  p_geojson jsonb,
  p_source text
)
returns table (
  parcel_id uuid,
  area_ha numeric,
  overlapping_parcel_ids uuid[]
)
language plpgsql
as $$
declare
  v_geom_json jsonb;
  v_new_geom geometry(Polygon, 4326);
  v_overlaps uuid[];
  v_parcel_id uuid;
  v_area_ha numeric;
begin
  v_geom_json := coalesce(p_geojson->'geometry', p_geojson);
  v_new_geom := ST_SetSRID(ST_GeomFromGeoJSON(v_geom_json::text), 4326);

  select coalesce(array_agg(p.id), '{}'::uuid[])
  into v_overlaps
  from parcels p
  where ST_Intersects(p.geom, v_new_geom)
    and ST_Area(ST_Intersection(p.geom, v_new_geom)::geography) > 0.10 * ST_Area(v_new_geom::geography);

  insert into parcels (geom, geojson, source)
  values (v_new_geom, p_geojson, p_source)
  returning id, parcels.area_ha
  into v_parcel_id, v_area_ha;

  return query select v_parcel_id, v_area_ha, v_overlaps;
end;
$$;

-- RPC 2: Fetch the latest ledger hash, or 64 zeros (GENESIS) when empty
create or replace function get_latest_ledger_hash()
returns text
language sql
stable
as $$
  select coalesce(
    (select hash from ledger order by seq desc limit 1),
    repeat('0', 64)
  );
$$;

-- Enable Row-Level Security on all 9 tables (zero public policies: backend service_role only)
alter table events enable row level security;
alter table claimants enable row level security;
alter table parcels enable row level security;
alter table claims enable row level security;
alter table evidence enable row level security;
alter table invites enable row level security;
alter table attestations enable row level security;
alter table packets enable row level security;
alter table ledger enable row level security;

-- REMINDER: In Supabase Dashboard -> Storage, create a PRIVATE bucket named `claim-packets`.
