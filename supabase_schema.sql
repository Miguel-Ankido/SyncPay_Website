-- ============================================================================
-- SyncPay / SmartFinance — Schema de Referência & Row Level Security (Supabase)
-- Idempotente: seguro para executar mesmo se algumas tabelas já existirem.
-- ============================================================================

-- 1. Lista de espera iOS (Landing Page)
create table if not exists public.waitlist (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.waitlist enable row level security;

drop policy if exists "waitlist_public_insert" on public.waitlist;
create policy "waitlist_public_insert"
  on public.waitlist for insert
  to anon, authenticated
  with check (true);

-- 2. Perfis de utilizadores (Auth + Renda Mensal Opcional)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'user' check (role in ('user', 'admin')),
  name text,
  avatar_url text,
  monthly_income numeric(12, 2),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

alter table public.profiles add column if not exists name text;
alter table public.profiles add column if not exists avatar_url text;
alter table public.profiles add column if not exists monthly_income numeric(12, 2);
alter table public.profiles add column if not exists updated_at timestamptz not null default timezone('utc', now());

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, role, name, monthly_income)
  values (
    new.id,
    'user',
    coalesce(new.raw_user_meta_data->>'display_name', new.raw_user_meta_data->>'name'),
    nullif(new.raw_user_meta_data->>'monthly_income', '')::numeric
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- 3. Contas / Carteiras Financeiras
create table if not exists public.accounts (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  type text not null check (type in ('CHECKING', 'CREDIT_CARD', 'INVESTMENT', 'CASH')),
  color text,
  icon text,
  initial_balance numeric(14, 2) not null default 0,
  is_active boolean not null default true,
  updated_at timestamptz not null default timezone('utc', now()),
  is_deleted boolean not null default false
);

create index if not exists idx_accounts_user_id on public.accounts(user_id);

alter table public.accounts enable row level security;

drop policy if exists "accounts_select_own" on public.accounts;
create policy "accounts_select_own"
  on public.accounts for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "accounts_insert_own" on public.accounts;
create policy "accounts_insert_own"
  on public.accounts for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "accounts_update_own" on public.accounts;
create policy "accounts_update_own"
  on public.accounts for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "accounts_delete_own" on public.accounts;
create policy "accounts_delete_own"
  on public.accounts for delete
  to authenticated
  using (auth.uid() = user_id);

-- 4. Transações (Receitas & Despesas - Compatível com Sync Mobile Android)
create table if not exists public.transactions (
  id uuid primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  account_id uuid references public.accounts(id) on delete set null,
  category_id text,
  amount numeric(14, 2) not null check (amount >= 0),
  type text not null check (type in ('INCOME', 'EXPENSE')),
  payment_method text not null default 'PIX' check (payment_method in ('PIX', 'DEBIT', 'CREDIT', 'TRANSFER', 'CASH')),
  merchant text,
  description text,
  date timestamptz not null default timezone('utc', now()),
  is_business boolean not null default false,
  installment_group_id uuid,
  installment_number integer check (installment_number is null or installment_number >= 1),
  installment_total integer check (installment_total is null or installment_total >= 1),
  installment_total_amount numeric(14, 2) check (installment_total_amount is null or installment_total_amount >= 0),
  updated_at timestamptz not null default timezone('utc', now()),
  is_deleted boolean not null default false
);

alter table public.transactions add column if not exists installment_group_id uuid;
alter table public.transactions add column if not exists installment_number integer;
alter table public.transactions add column if not exists installment_total integer;
alter table public.transactions add column if not exists installment_total_amount numeric(14, 2);

create index if not exists idx_transactions_user_date on public.transactions(user_id, date desc);
create index if not exists idx_transactions_installment_group on public.transactions(user_id, installment_group_id);

alter table public.transactions enable row level security;

drop policy if exists "transactions_select_own" on public.transactions;
create policy "transactions_select_own"
  on public.transactions for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "transactions_insert_own" on public.transactions;
create policy "transactions_insert_own"
  on public.transactions for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "transactions_update_own" on public.transactions;
create policy "transactions_update_own"
  on public.transactions for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "transactions_delete_own" on public.transactions;
create policy "transactions_delete_own"
  on public.transactions for delete
  to authenticated
  using (auth.uid() = user_id);

-- 5. Orçamentos / Limites por Categoria
create table if not exists public.budgets (
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id text not null,
  limit_amount numeric(14, 2) not null default 0 check (limit_amount >= 0),
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, category_id)
);

alter table public.budgets enable row level security;

drop policy if exists "budgets_select_own" on public.budgets;
create policy "budgets_select_own"
  on public.budgets for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "budgets_insert_own" on public.budgets;
create policy "budgets_insert_own"
  on public.budgets for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "budgets_update_own" on public.budgets;
create policy "budgets_update_own"
  on public.budgets for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "budgets_delete_own" on public.budgets;
create policy "budgets_delete_own"
  on public.budgets for delete
  to authenticated
  using (auth.uid() = user_id);

-- 6. Preferências de Notificações e Alertas do Usuário
create table if not exists public.notification_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  alert_installments_enabled boolean not null default true,
  alert_limit_enabled boolean not null default true,
  limit_alert_threshold integer not null default 80 check (limit_alert_threshold between 50 and 100),
  local_push_enabled boolean not null default true,
  updated_at timestamptz not null default timezone('utc', now())
);

alter table public.notification_preferences enable row level security;

drop policy if exists "notification_preferences_select_own" on public.notification_preferences;
create policy "notification_preferences_select_own"
  on public.notification_preferences for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "notification_preferences_insert_own" on public.notification_preferences;
create policy "notification_preferences_insert_own"
  on public.notification_preferences for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "notification_preferences_update_own" on public.notification_preferences;
create policy "notification_preferences_update_own"
  on public.notification_preferences for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "notification_preferences_delete_own" on public.notification_preferences;
create policy "notification_preferences_delete_own"
  on public.notification_preferences for delete
  to authenticated
  using (auth.uid() = user_id);

-- 7. Habilita Supabase Realtime nas tabelas financeiras (opcional, ignora erro se já estiver)
do $$
begin
  alter publication supabase_realtime add table public.transactions;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.accounts;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.budgets;
exception when duplicate_object then null;
end $$;

do $$
begin
  alter publication supabase_realtime add table public.notification_preferences;
exception when duplicate_object then null;
end $$;

-- ============================================================================
-- 8. RBAC Administrativo, Telemetria Zero-PII e Saúde dos Dispositivos
-- ============================================================================
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

drop policy if exists "waitlist_admin_read" on public.waitlist;
create policy "waitlist_admin_read"
  on public.waitlist for select
  to authenticated
  using (public.is_admin());

create table if not exists public.system_health_metrics (
  id bigint generated always as identity primary key,
  parser_name text not null,
  success_rate numeric(5, 2) not null check (success_rate between 0 and 100),
  blocked_security_events integer not null default 0 check (blocked_security_events >= 0),
  average_latency_ms integer not null default 0 check (average_latency_ms >= 0),
  recorded_at timestamptz not null default timezone('utc', now())
);

alter table public.system_health_metrics enable row level security;

drop policy if exists "health_metrics_admin_read" on public.system_health_metrics;
create policy "health_metrics_admin_read"
  on public.system_health_metrics for select
  to authenticated
  using (public.is_admin());

create table if not exists public.device_health_reports (
  id bigint generated always as identity primary key,
  sqlite_healthy boolean not null,
  pending_sync_transactions integer not null check (pending_sync_transactions >= 0),
  app_version text,
  recorded_at timestamptz not null default timezone('utc', now())
);

alter table public.device_health_reports enable row level security;

drop policy if exists "device_health_admin_read" on public.device_health_reports;
create policy "device_health_admin_read"
  on public.device_health_reports for select
  to authenticated
  using (public.is_admin());

create or replace function public.report_device_health(
  p_sqlite_healthy boolean,
  p_pending_sync_transactions integer,
  p_app_version text default null
)
returns void
language plpgsql
security definer set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'authentication required';
  end if;

  if p_pending_sync_transactions < 0 then
    raise exception 'pending transaction count cannot be negative';
  end if;

  insert into public.device_health_reports (
    sqlite_healthy,
    pending_sync_transactions,
    app_version
  ) values (
    p_sqlite_healthy,
    p_pending_sync_transactions,
    nullif(left(p_app_version, 64), '')
  );
end;
$$;

create or replace function public.admin_system_overview()
returns table (
  total_users bigint,
  total_cloud_transactions bigint
)
language plpgsql
security definer set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'administrator role required';
  end if;

  return query
  select
    (select count(*) from public.profiles),
    (select count(*) from public.transactions where is_deleted = false);
end;
$$;

create or replace function public.admin_ping()
returns timestamptz
language plpgsql
security definer set search_path = public
as $$
begin
  if not public.is_admin() then
    raise exception 'administrator role required';
  end if;

  return timezone('utc', now());
end;
$$;

revoke all on function public.is_admin() from public;
revoke all on function public.report_device_health(boolean, integer, text) from public;
revoke all on function public.admin_system_overview() from public;
revoke all on function public.admin_ping() from public;

grant execute on function public.is_admin() to authenticated;
grant execute on function public.report_device_health(boolean, integer, text) to authenticated;
grant execute on function public.admin_system_overview() to authenticated;
grant execute on function public.admin_ping() to authenticated;

-- Para promover sua conta dev/admin no SQL Editor do Supabase:
-- update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'miguel.dev@test.com');
