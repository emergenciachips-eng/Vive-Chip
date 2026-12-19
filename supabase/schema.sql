-- =====================================================================
-- Vive Chip · Esquema para Supabase (PostgreSQL) con RLS
-- Pégalo completo en Supabase → SQL Editor → Run. Es re-ejecutable.
-- Principios:
--   · Nadie anónimo lee tablas: la vista pública usa UNA función (public_device) que
--     devuelve solo el registro pedido y solo si el chip está activo.
--   · El usuario solo ve/edita lo suyo. Activar un chip y generar folios solo se hace por funciones.
-- =====================================================================
begin;

-- ---------- 1. TABLAS ----------
create table if not exists public.admins (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.folio_counters (            -- contador por prefijo (folios secuenciales)
  prefix     text primary key,
  last_value bigint not null
);

create table if not exists public.devices (                   -- un folio = un chip/QR = /p/<id>
  id           text primary key check (id ~ '^[A-Z]{2,6}-[A-Z0-9]{3,16}$'),
  owner_id     uuid references auth.users(id) on delete set null,
  is_active    boolean not null default false,
  batch_label  text,
  created_at   timestamptz not null default now(),
  activated_at timestamptz,
  constraint devices_active_needs_owner check ((is_active and owner_id is not null) or (not is_active and owner_id is null))
);
create index if not exists devices_owner_idx on public.devices(owner_id);

create table if not exists public.medical_profiles (          -- ficha médica (1 por chip)
  device_id          text primary key references public.devices(id) on delete cascade,
  owner_id           uuid not null references auth.users(id) on delete cascade,
  full_name          text not null default '' check (char_length(full_name) <= 120),
  photo_url          text check (photo_url is null or char_length(photo_url) <= 500),
  blood_type         text check (blood_type is null or blood_type in ('A+','A-','B+','B-','AB+','AB-','O+','O-')),
  allergies          text check (char_length(allergies) <= 600),
  chronic_conditions text check (char_length(chronic_conditions) <= 600),
  medications        text check (char_length(medications) <= 600),
  insurance          text check (char_length(insurance) <= 300),
  updated_at         timestamptz not null default now()
);
create index if not exists medical_profiles_owner_idx on public.medical_profiles(owner_id);

create table if not exists public.emergency_contacts (        -- hasta 3 por ficha
  id           uuid primary key default gen_random_uuid(),
  device_id    text not null references public.medical_profiles(device_id) on delete cascade,
  position     smallint not null check (position between 1 and 3),
  full_name    text not null check (char_length(full_name) between 1 and 100),
  relationship text check (char_length(relationship) <= 60),
  phone        text not null check (phone ~ '^[+0-9 ()-]{6,24}$'),
  unique (device_id, position)
);

create table if not exists public.emergency_events (          -- alertas enviadas desde la vista pública
  id         bigint generated always as identity primary key,
  device_id  text not null references public.devices(id) on delete cascade,
  lat        double precision not null check (lat between -90 and 90),
  lng        double precision not null check (lng between -180 and 180),
  accuracy_m real,
  created_at timestamptz not null default now()
);
create index if not exists emergency_events_device_idx on public.emergency_events(device_id, created_at desc);

-- ---------- 2. FUNCIONES AUXILIARES ----------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admins a where a.user_id = (select auth.uid()))
$$;

create or replace function public.owns_device(p_id text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.devices d where d.id = p_id and d.owner_id = (select auth.uid()))
$$;

create or replace function public.touch_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists trg_profiles_touch on public.medical_profiles;
create trigger trg_profiles_touch before update on public.medical_profiles
  for each row execute function public.touch_updated_at();

-- Si un usuario borra su cuenta: su ficha y contactos se eliminan (cascada), también el historial de alertas
-- (contiene ubicaciones) y el chip queda libre. Así quien lo active después no ve nada del dueño anterior.
create or replace function public.reset_devices_on_user_delete() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.emergency_events where device_id in (select id from public.devices where owner_id = old.id);
  update public.devices set is_active = false, owner_id = null, activated_at = null where owner_id = old.id;
  return old;
end $$;
drop trigger if exists trg_reset_devices on auth.users;
create trigger trg_reset_devices before delete on auth.users
  for each row execute function public.reset_devices_on_user_delete();

-- ---------- 3. FUNCIONES DE NEGOCIO (RPC) ----------
-- 3.1 Generar lote de folios (solo admin). style: 'random' (recomendado) | 'sequential' (ID-1001, ID-1002…)
create or replace function public.admin_generate_batch(
  p_count int default 10, p_prefix text default 'ID', p_style text default 'random', p_label text default null
) returns table (device_id text)
language plpgsql security definer set search_path = '' as $$
declare v_prefix text := upper(trim(p_prefix)); v_last bigint; v_id text; i int; tries int;
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  if p_count is null or p_count < 1 or p_count > 1000 then raise exception 'p_count debe estar entre 1 y 1000'; end if;
  if v_prefix !~ '^[A-Z]{2,6}$' then raise exception 'prefijo no válido (2-6 letras)'; end if;
  if p_style not in ('random','sequential') then raise exception 'style debe ser random o sequential'; end if;

  if p_style = 'sequential' then
    insert into public.folio_counters(prefix, last_value) values (v_prefix, 1000 + p_count)
      on conflict (prefix) do update set last_value = public.folio_counters.last_value + p_count
      returning last_value into v_last;
    for i in 1..p_count loop
      v_id := v_prefix || '-' || (v_last - p_count + i);
      insert into public.devices(id, batch_label) values (v_id, p_label);
      device_id := v_id; return next;
    end loop;
  else
    for i in 1..p_count loop
      tries := 0;
      loop
        v_id := v_prefix || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
        insert into public.devices(id, batch_label) values (v_id, p_label) on conflict (id) do nothing;
        exit when found;
        tries := tries + 1; if tries > 10 then raise exception 'no se pudo generar un folio único'; end if;
      end loop;
      device_id := v_id; return next;
    end loop;
  end if;
end $$;

-- 3.2 Vincular un chip inactivo a la cuenta autenticada (atómico: dos personas no pueden activar el mismo)
create or replace function public.claim_device(p_id text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_id text := upper(trim(p_id)); v_rows int;
begin
  if v_uid is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  update public.devices set owner_id = v_uid, is_active = true, activated_at = now()
   where id = v_id and is_active = false and owner_id is null;
  get diagnostics v_rows = row_count;
  if v_rows = 0 then return false; end if;
  insert into public.medical_profiles(device_id, owner_id) values (v_id, v_uid) on conflict (device_id) do nothing;
  return true;
end $$;

-- 3.3 Vista pública: devuelve null si no existe; {is_active:false} si no está activo; ficha + contactos si está activo.
create or replace function public.public_device(p_id text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_id text := upper(trim(p_id)); v_dev public.devices%rowtype; v_p public.medical_profiles%rowtype; v_contacts jsonb;
begin
  select * into v_dev from public.devices where id = v_id;
  if not found then return null; end if;
  if not v_dev.is_active then return jsonb_build_object('is_active', false); end if;
  select * into v_p from public.medical_profiles where device_id = v_id;
  select coalesce(jsonb_agg(jsonb_build_object('full_name', c.full_name, 'relationship', c.relationship, 'phone', c.phone) order by c.position), '[]'::jsonb)
    into v_contacts from public.emergency_contacts c where c.device_id = v_id;
  return jsonb_build_object('is_active', true,
    'profile', jsonb_build_object('full_name', v_p.full_name, 'photo_url', v_p.photo_url, 'blood_type', v_p.blood_type, 'allergies', v_p.allergies,
                                  'chronic_conditions', v_p.chronic_conditions, 'medications', v_p.medications, 'insurance', v_p.insurance),
    'contacts', v_contacts);
end $$;

-- 3.4 Registrar una alerta con ubicación (desde la vista pública). Antispam: 1 cada 30 s por chip.
create or replace function public.log_emergency_event(p_id text, p_lat double precision, p_lng double precision, p_accuracy real default null)
returns boolean language plpgsql security definer set search_path = '' as $$
declare v_id text := upper(trim(p_id));
begin
  if p_lat is null or p_lng is null or p_lat not between -90 and 90 or p_lng not between -180 and 180 then return false; end if;
  if not exists (select 1 from public.devices where id = v_id and is_active) then return false; end if;
  if exists (select 1 from public.emergency_events where device_id = v_id and created_at > now() - interval '30 seconds') then return false; end if;
  insert into public.emergency_events(device_id, lat, lng, accuracy_m) values (v_id, p_lat, p_lng, p_accuracy);
  return true;
end $$;

-- 3.5 Estadísticas por lote (solo admin): cuántos folios hay y cuántos están activados.
create or replace function public.admin_batch_stats()
returns table (batch_label text, total bigint, activated bigint, last_created timestamptz)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if;
  return query
    select coalesce(d.batch_label, '(sin lote)'), count(*), count(*) filter (where d.is_active), max(d.created_at)
      from public.devices d group by 1 order by 4 desc limit 100;
end $$;

-- 3.6 Borrar mi cuenta: elimina al usuario de Auth. Sus fichas y contactos se borran en cascada
--     y sus chips quedan libres (trigger trg_reset_devices). Solo puede borrarse a sí mismo.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid();
begin
  if v_uid is null then raise exception 'not authenticated' using errcode = '28000'; end if;
  delete from auth.users where id = v_uid;
end $$;

-- ---------- 4. ROW LEVEL SECURITY ----------
alter table public.admins            enable row level security;
alter table public.folio_counters    enable row level security;
alter table public.devices           enable row level security;
alter table public.medical_profiles  enable row level security;
alter table public.emergency_contacts enable row level security;
alter table public.emergency_events  enable row level security;

drop policy if exists "admins: ver el propio registro" on public.admins;
create policy "admins: ver el propio registro" on public.admins for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists "devices: dueño ve los suyos" on public.devices;
create policy "devices: dueño ve los suyos" on public.devices for select to authenticated using (owner_id = (select auth.uid()));
drop policy if exists "devices: admin ve todos" on public.devices;
create policy "devices: admin ve todos" on public.devices for select to authenticated using (public.is_admin());
-- (sin políticas de insert/update/delete: solo se modifican con claim_device y admin_generate_batch)

drop policy if exists "profiles: dueño ve" on public.medical_profiles;
create policy "profiles: dueño ve" on public.medical_profiles for select to authenticated using (owner_id = (select auth.uid()));
drop policy if exists "profiles: dueño crea" on public.medical_profiles;
create policy "profiles: dueño crea" on public.medical_profiles for insert to authenticated
  with check (owner_id = (select auth.uid()) and public.owns_device(device_id));
drop policy if exists "profiles: dueño edita" on public.medical_profiles;
create policy "profiles: dueño edita" on public.medical_profiles for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()) and public.owns_device(device_id));

drop policy if exists "contacts: dueño gestiona" on public.emergency_contacts;
create policy "contacts: dueño gestiona" on public.emergency_contacts for all to authenticated
  using (public.owns_device(device_id)) with check (public.owns_device(device_id));

drop policy if exists "events: dueño ve las alertas de su chip" on public.emergency_events;
create policy "events: dueño ve las alertas de su chip" on public.emergency_events for select to authenticated using (public.owns_device(device_id));

-- ---------- 5. PERMISOS (mínimo necesario) ----------
revoke all on public.admins, public.folio_counters, public.devices, public.medical_profiles, public.emergency_contacts, public.emergency_events from anon, authenticated;
grant select on public.admins, public.devices, public.emergency_events to authenticated;
grant select, insert, update on public.medical_profiles to authenticated;
grant select, insert, update, delete on public.emergency_contacts to authenticated;

revoke all on function public.admin_generate_batch(int, text, text, text), public.claim_device(text), public.public_device(text),
  public.log_emergency_event(text, double precision, double precision, real), public.is_admin(), public.owns_device(text),
  public.admin_batch_stats(), public.delete_my_account() from public, anon, authenticated;
grant execute on function public.public_device(text), public.log_emergency_event(text, double precision, double precision, real) to anon, authenticated;
grant execute on function public.claim_device(text), public.admin_generate_batch(int, text, text, text), public.is_admin(), public.owns_device(text),
  public.admin_batch_stats(), public.delete_my_account() to authenticated;

-- ---------- 6. STORAGE: fotos de perfil (lectura pública, escritura solo en la carpeta del dueño) ----------
insert into storage.buckets (id, name, public) values ('profile-photos', 'profile-photos', true) on conflict (id) do nothing;
drop policy if exists "photos: lectura pública" on storage.objects;
create policy "photos: lectura pública" on storage.objects for select using (bucket_id = 'profile-photos');
drop policy if exists "photos: dueño sube" on storage.objects;
create policy "photos: dueño sube" on storage.objects for insert to authenticated
  with check (bucket_id = 'profile-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "photos: dueño reemplaza" on storage.objects;
create policy "photos: dueño reemplaza" on storage.objects for update to authenticated
  using (bucket_id = 'profile-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
drop policy if exists "photos: dueño borra" on storage.objects;
create policy "photos: dueño borra" on storage.objects for delete to authenticated
  using (bucket_id = 'profile-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

commit;

-- ---------- 7. TU PRIMER ADMIN (ejecútalo una vez, tras registrarte con tu correo) ----------
-- insert into public.admins(user_id) select id from auth.users where email = 'tu@correo.com';
-- ---------- 8. GENERAR FOLIOS DE PRUEBA ----------
-- select * from public.admin_generate_batch(10, 'ID', 'random', 'lote-1');        -- ID-3F9A1C07BE…
-- select * from public.admin_generate_batch(10, 'ID', 'sequential', 'lote-2');    -- ID-1001, ID-1002…
