-- LUMI ADMIN · CuerpoConsciente UC
-- Ejecutar en un PROYECTO NUEVO de Supabase, desde SQL Editor, con privilegios de propietario.
-- Este esquema guarda SOLO metadatos de participación y las reflexiones que un usuario comparta expresamente.
-- Nunca subir cartas, esferas o conversaciones completas sin una finalidad y consentimiento separados.

create extension if not exists pgcrypto;

create table if not exists public.admin_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Equipo Lumi',
  created_at timestamptz not null default now()
);

-- NOTA: este helper tiene privilegios para consultar únicamente la tabla administradora.
create or replace function public.is_lumi_admin()
returns boolean language sql stable security definer set search_path=''
as $$
  select exists(
    select 1 from public.admin_members a
    where a.user_id=auth.uid()
      and coalesce((auth.jwt()->>'is_anonymous')::boolean,false)=false
  );
$$;
revoke all on function public.is_lumi_admin() from public;
grant execute on function public.is_lumi_admin() to authenticated;

create table if not exists public.participants (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null unique references auth.users(id) on delete cascade,
  nickname text not null check (char_length(nickname) between 2 and 32),
  created_at timestamptz not null default now(),
  consent_at timestamptz,
  consent_version text,
  share_activity_data boolean not null default false,
  share_reflections boolean not null default false
);

create table if not exists public.participant_progress (
  participant_id uuid primary key references public.participants(id) on delete cascade,
  current_session integer not null default 1 check(current_session between 1 and 6),
  completed_sessions integer[] not null default '{}'::integer[]
    check(completed_sessions <@ array[1,2,3,4,5,6] and cardinality(completed_sessions)<=6),
  last_activity_at timestamptz,
  updated_at timestamptz not null default now()
);

create table if not exists public.activity_events (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.participants(id) on delete cascade,
  session_no integer not null check (session_no between 1 and 6),
  activity_key text not null check (char_length(activity_key) between 2 and 80),
  created_at timestamptz not null default now()
);
create index if not exists idx_lumi_events_date on public.activity_events(created_at desc);
create index if not exists idx_lumi_events_participant on public.activity_events(participant_id);

-- Este contenido solo puede enviarse si el estudiante OTORGA una autorización distinta.
-- La web de estudiantes no necesita llenar esta tabla para que el panel de avances funcione.
create table if not exists public.shared_reflections (
  id uuid primary key default gen_random_uuid(),
  participant_id uuid not null references public.participants(id) on delete cascade,
  session_no integer not null check(session_no between 1 and 6),
  prompt_label text not null check (char_length(prompt_label) between 2 and 120),
  response_text text not null check (char_length(response_text) between 1 and 1200),
  created_at timestamptz not null default now()
);

alter table public.admin_members enable row level security;
alter table public.participants enable row level security;
alter table public.participant_progress enable row level security;
alter table public.activity_events enable row level security;
alter table public.shared_reflections enable row level security;

-- Crear tablas por SQL no habilita automáticamente permisos de acceso REST.
grant select on public.admin_members to authenticated;
grant select,insert,update,delete on public.participants to authenticated;
grant select,insert,update on public.participant_progress to authenticated;
grant select,insert on public.activity_events to authenticated;
grant select,insert on public.shared_reflections to authenticated;
revoke all on public.admin_members, public.participants, public.participant_progress, public.activity_events, public.shared_reflections from anon;

-- Para usuarios que inician sesión anónimamente Supabase asigna role=authenticated.
-- Nunca confundir role=anon (SIN sesión) con Auth anonymous user (CON sesión).
create policy "admin_self_read" on public.admin_members for select to authenticated
using (auth.uid()=user_id and coalesce((auth.jwt()->>'is_anonymous')::boolean,false)=false);

create policy "participant_self_or_authorized_admin_read" on public.participants for select to authenticated
using (
  auth.uid()=auth_user_id
  or (public.is_lumi_admin() and consent_at is not null and share_activity_data=true)
);
create policy "participant_own_insert" on public.participants for insert to authenticated
with check (auth.uid()=auth_user_id);
create policy "participant_own_update" on public.participants for update to authenticated
using (auth.uid()=auth_user_id) with check (auth.uid()=auth_user_id);
create policy "participant_own_delete" on public.participants for delete to authenticated
using (auth.uid()=auth_user_id);

create policy "progress_self_or_admin_read" on public.participant_progress for select to authenticated
using (exists(
  select 1 from public.participants p
  where p.id=participant_id and
  (p.auth_user_id=auth.uid()
  or (public.is_lumi_admin() and p.consent_at is not null and p.share_activity_data))
));
create policy "progress_self_insert" on public.participant_progress for insert to authenticated
with check (exists(
  select 1 from public.participants p where p.id=participant_id
  and p.auth_user_id=auth.uid() and p.consent_at is not null and p.share_activity_data
));
create policy "progress_self_update" on public.participant_progress for update to authenticated
using (exists(select 1 from public.participants p where p.id=participant_id and p.auth_user_id=auth.uid()))
with check (exists(select 1 from public.participants p where p.id=participant_id and p.auth_user_id=auth.uid() and p.consent_at is not null and p.share_activity_data));

create policy "events_self_or_admin_read" on public.activity_events for select to authenticated
using (exists (
  select 1 from public.participants p where p.id=participant_id and
  (p.auth_user_id=auth.uid() or (public.is_lumi_admin() and p.consent_at is not null and p.share_activity_data))
));
create policy "events_own_insert" on public.activity_events for insert to authenticated
with check(exists(
  select 1 from public.participants p where p.id=participant_id
  and p.auth_user_id=auth.uid() and p.consent_at is not null and p.share_activity_data
));

create policy "reflections_self_or_authorized_admin" on public.shared_reflections for select to authenticated
using (exists(
  select 1 from public.participants p where p.id=participant_id
  and (p.auth_user_id=auth.uid() or
       (public.is_lumi_admin() and p.consent_at is not null and p.share_reflections=true))
));
create policy "reflections_opt_in_insert" on public.shared_reflections for insert to authenticated
with check(exists(
  select 1 from public.participants p where p.id=participant_id
  and p.auth_user_id=auth.uid() and p.consent_at is not null
  and p.share_reflections=true
));

-- PASO FINAL, MANUAL Y PRIVADO:
-- 1. Supabase Dashboard > Authentication > Users > Add user, crea tu cuenta admin con email y contraseña.
-- 2. Sustituye el email inferior por el de esa cuenta y ejecuta SOLO esta sentencia:
-- insert into public.admin_members(user_id, display_name)
-- select id,'Administradora Lumi' from auth.users where email='CORREO_ADMIN_REAL_AQUI'
-- on conflict(user_id) do nothing;
-- 3. Repite para la segunda administradora si corresponde.
-- No inserte roles administradores desde JavaScript ni desde la clave publicable.
