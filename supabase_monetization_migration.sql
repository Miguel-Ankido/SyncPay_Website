-- ============================================================================
-- SyncPay — Arquitetura de Monetização Custo Zero, Planos, Cortesias VIP & Admin
-- Idempotente: seguro para executar no SQL Editor do Supabase.
-- Compatível 100% com o painel Web (SyncPay_Website) e Mobile (SmartFinance).
-- ============================================================================

-- 1. Tabela de Administradores (controle de acesso ao /admin e RPCs)
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.admin_users enable row level security;

-- Usuário autenticado só lê a própria linha para o frontend saber se exibe o menu /admin.
-- Nenhuma permissão de INSERT / UPDATE / DELETE via client.
drop policy if exists "admin_users_select_own" on public.admin_users;
create policy "admin_users_select_own"
  on public.admin_users for select
  to authenticated
  using (auth.uid() = user_id);

-- Mantém compatibilidade de public.is_admin() com admin_users e profiles.role
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer set search_path = public
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = auth.uid()
  )
  or exists (
    select 1
    from public.profiles
    where id = auth.uid() and role = 'admin'
  );
$$;

-- 2. Tabela de Assinaturas dos Usuários (Free, Pro, Ultra)
create table if not exists public.user_subscriptions (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan_tier text not null default 'free' check (plan_tier in ('free', 'pro', 'ultra')),
  plan_source text not null default 'free' check (plan_source in ('free', 'checkout', 'admin_grant')),
  plan_expires_at timestamptz null,
  granted_note text null,
  updated_at timestamptz not null default timezone('utc', now())
);

create index if not exists idx_user_subscriptions_plan_tier on public.user_subscriptions(plan_tier);
create index if not exists idx_user_subscriptions_plan_source on public.user_subscriptions(plan_source);

alter table public.user_subscriptions enable row level security;

-- Usuário comum só pode ler a própria assinatura; proibido INSERT/UPDATE/DELETE via client.
drop policy if exists "user_subscriptions_select_own" on public.user_subscriptions;
create policy "user_subscriptions_select_own"
  on public.user_subscriptions for select
  to authenticated
  using (auth.uid() = user_id);

-- Garante linha inicial 'free' para contas já existentes em auth.users
insert into public.user_subscriptions (user_id, plan_tier, plan_source)
select id, 'free', 'free'
from auth.users
on conflict (user_id) do nothing;

-- Habilita Realtime para refletir upgrades/cortesias imediatamente no app e na web
do $$
begin
  alter publication supabase_realtime add table public.user_subscriptions;
exception when duplicate_object then null;
end $$;

-- 3. Tabela de Cortesias Pré-autorizadas por E-mail (antes do cadastro)
create table if not exists public.vip_email_grants (
  id uuid primary key default gen_random_uuid(),
  email text unique not null check (email = lower(btrim(email))),
  plan_tier text not null check (plan_tier in ('pro', 'ultra')),
  plan_expires_at timestamptz null,
  granted_note text null,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.vip_email_grants enable row level security;
-- Sem policies para anon/authenticated: acesso exclusivo via RPCs SECURITY DEFINER de admin.

-- 4. Trigger automática no cadastro (aplica cortesia VIP se o e-mail estiver pré-autorizado)
create or replace function public.handle_new_user_subscription()
returns trigger
language plpgsql
security definer set search_path = public
as $$
declare
  v_email text;
  v_vip public.vip_email_grants%rowtype;
begin
  v_email := lower(btrim(coalesce(new.email, '')));

  if v_email <> '' then
    select *
    into v_vip
    from public.vip_email_grants
    where email = v_email
    limit 1;
  end if;

  if found then
    insert into public.user_subscriptions (
      user_id,
      plan_tier,
      plan_source,
      plan_expires_at,
      granted_note,
      updated_at
    ) values (
      new.id,
      v_vip.plan_tier,
      'admin_grant',
      v_vip.plan_expires_at,
      v_vip.granted_note,
      timezone('utc', now())
    )
    on conflict (user_id) do update
      set plan_tier = excluded.plan_tier,
          plan_source = excluded.plan_source,
          plan_expires_at = excluded.plan_expires_at,
          granted_note = excluded.granted_note,
          updated_at = timezone('utc', now());

    delete from public.vip_email_grants where id = v_vip.id;
  else
    insert into public.user_subscriptions (
      user_id,
      plan_tier,
      plan_source,
      updated_at
    ) values (
      new.id,
      'free',
      'free',
      timezone('utc', now())
    )
    on conflict (user_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_subscription on auth.users;
create trigger on_auth_user_created_subscription
  after insert on auth.users
  for each row execute procedure public.handle_new_user_subscription();

-- 5. Funções RPC Seguras (SECURITY DEFINER) exclusivas para administradores em admin_users

-- 5.1 Listar usuários com plano atual, origem, validade e nota
create or replace function public.admin_list_users(
  search_email text default null,
  filter_plan text default null
)
returns table (
  user_id uuid,
  email text,
  created_at timestamptz,
  plan_tier text,
  plan_source text,
  plan_expires_at timestamptz,
  granted_note text,
  updated_at timestamptz,
  effective_plan text
)
language plpgsql
security definer set search_path = public, auth
as $$
declare
  v_search text := lower(btrim(coalesce(search_email, '')));
  v_filter text := lower(btrim(coalesce(filter_plan, '')));
  v_now timestamptz := timezone('utc', now());
begin
  if not exists (
    select 1 from public.admin_users where admin_users.user_id = auth.uid()
  ) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  return query
  with merged as (
    select
      u.id as user_id,
      coalesce(u.email, '')::text as email,
      u.created_at,
      coalesce(s.plan_tier, 'free')::text as plan_tier,
      coalesce(s.plan_source, 'free')::text as plan_source,
      s.plan_expires_at,
      s.granted_note,
      coalesce(s.updated_at, u.created_at) as updated_at,
      case
        when coalesce(s.plan_tier, 'free') in ('pro', 'ultra')
          and (s.plan_expires_at is null or s.plan_expires_at > v_now)
          then s.plan_tier
        else 'free'
      end::text as effective_plan
    from auth.users u
    left join public.user_subscriptions s on s.user_id = u.id
  )
  select
    m.user_id,
    m.email,
    m.created_at,
    m.plan_tier,
    m.plan_source,
    m.plan_expires_at,
    m.granted_note,
    m.updated_at,
    m.effective_plan
  from merged m
  where
    (v_search = '' or lower(m.email) like '%' || v_search || '%')
    and (
      v_filter = ''
      or v_filter = 'all'
      or (v_filter in ('admin_grant', 'courtesy', 'cortesias') and m.plan_source = 'admin_grant' and m.effective_plan in ('pro', 'ultra'))
      or (v_filter in ('free', 'pro', 'ultra') and m.effective_plan = v_filter)
    )
  order by m.created_at desc;
end;
$$;

-- 5.2 Promover, rebaixar ou pré-autorizar plano VIP por e-mail
create or replace function public.admin_set_user_plan(
  target_email text,
  new_plan text,
  expires_at timestamptz default null,
  note text default null
)
returns jsonb
language plpgsql
security definer set search_path = public, auth
as $$
declare
  v_email text := lower(btrim(coalesce(target_email, '')));
  v_plan text := lower(btrim(coalesce(new_plan, '')));
  v_note text := nullif(btrim(coalesce(note, '')), '');
  v_user_id uuid;
  v_source text;
  v_expires timestamptz;
  v_now timestamptz := timezone('utc', now());
begin
  if not exists (
    select 1 from public.admin_users where admin_users.user_id = auth.uid()
  ) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  if v_email = '' or position('@' in v_email) = 0 then
    raise exception 'Informe um e-mail válido.';
  end if;

  if v_plan not in ('free', 'pro', 'ultra') then
    raise exception 'Plano inválido. Use free, pro ou ultra.';
  end if;

  select u.id
  into v_user_id
  from auth.users u
  where lower(btrim(u.email)) = v_email
  limit 1;

  if v_user_id is not null then
    v_source := case when v_plan = 'free' then 'free' else 'admin_grant' end;
    v_expires := case when v_plan = 'free' then null else expires_at end;

    insert into public.user_subscriptions (
      user_id,
      plan_tier,
      plan_source,
      plan_expires_at,
      granted_note,
      updated_at
    ) values (
      v_user_id,
      v_plan,
      v_source,
      v_expires,
      v_note,
      v_now
    )
    on conflict (user_id) do update
      set plan_tier = excluded.plan_tier,
          plan_source = excluded.plan_source,
          plan_expires_at = excluded.plan_expires_at,
          granted_note = excluded.granted_note,
          updated_at = excluded.updated_at;

    delete from public.vip_email_grants where email = v_email;

    return jsonb_build_object(
      'status', 'updated_user',
      'user_id', v_user_id,
      'email', v_email,
      'plan_tier', v_plan,
      'plan_source', v_source,
      'plan_expires_at', v_expires,
      'granted_note', v_note
    );
  end if;

  if v_plan in ('pro', 'ultra') then
    insert into public.vip_email_grants (
      email,
      plan_tier,
      plan_expires_at,
      granted_note,
      created_by,
      created_at
    ) values (
      v_email,
      v_plan,
      expires_at,
      v_note,
      auth.uid(),
      v_now
    )
    on conflict (email) do update
      set plan_tier = excluded.plan_tier,
          plan_expires_at = excluded.plan_expires_at,
          granted_note = excluded.granted_note,
          created_by = excluded.created_by,
          created_at = excluded.created_at;

    return jsonb_build_object(
      'status', 'vip_preauthorized',
      'email', v_email,
      'plan_tier', v_plan,
      'plan_expires_at', expires_at,
      'granted_note', v_note
    );
  end if;

  -- Caso o e-mail não exista em auth.users e o plano pedido seja 'free', remove eventual VIP pendente
  delete from public.vip_email_grants where email = v_email;
  if found then
    return jsonb_build_object(
      'status', 'vip_removed',
      'email', v_email,
      'plan_tier', 'free'
    );
  end if;

  raise exception 'E-mail não cadastrado ainda. Para pré-autorizar antes do cadastro, selecione Pro ou Ultra.';
end;
$$;

-- 5.3 Listar e-mails VIP pré-autorizados aguardando cadastro
create or replace function public.admin_list_vip_grants()
returns table (
  id uuid,
  email text,
  plan_tier text,
  plan_expires_at timestamptz,
  granted_note text,
  created_by uuid,
  created_at timestamptz
)
language plpgsql
security definer set search_path = public
as $$
begin
  if not exists (
    select 1 from public.admin_users where admin_users.user_id = auth.uid()
  ) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  return query
  select
    g.id,
    g.email,
    g.plan_tier,
    g.plan_expires_at,
    g.granted_note,
    g.created_by,
    g.created_at
  from public.vip_email_grants g
  order by g.created_at desc;
end;
$$;

-- 5.4 Remover uma pré-autorização VIP
create or replace function public.admin_remove_vip_grant(target_email text)
returns boolean
language plpgsql
security definer set search_path = public
as $$
declare
  v_email text := lower(btrim(coalesce(target_email, '')));
begin
  if not exists (
    select 1 from public.admin_users where admin_users.user_id = auth.uid()
  ) then
    raise exception 'forbidden' using errcode = '42501';
  end if;

  delete from public.vip_email_grants where email = v_email;
  return found;
end;
$$;

-- Permissões estritas das funções RPC
revoke all on function public.admin_list_users(text, text) from public;
revoke all on function public.admin_set_user_plan(text, text, timestamptz, text) from public;
revoke all on function public.admin_list_vip_grants() from public;
revoke all on function public.admin_remove_vip_grant(text) from public;

grant execute on function public.admin_list_users(text, text) to authenticated;
grant execute on function public.admin_set_user_plan(text, text, timestamptz, text) to authenticated;
grant execute on function public.admin_list_vip_grants() to authenticated;
grant execute on function public.admin_remove_vip_grant(text) to authenticated;

-- ============================================================================
-- EXEMPLO: Cadastrar o primeiro administrador diretamente no SQL Editor do Supabase
-- (Substitua 'seu-email@exemplo.com' pelo seu e-mail já cadastrado no Auth)
-- ============================================================================
-- insert into public.admin_users (user_id, email)
-- select id, lower(btrim(email))
-- from auth.users
-- where lower(btrim(email)) = lower(btrim('miguel.dev@test.com'))
-- on conflict (user_id) do update set email = excluded.email;
