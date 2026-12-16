-- FURA PAY — схема бази (окремий проєкт Supabase, НЕ проєкт FURA CRM)
-- Запустити один раз: Supabase → SQL Editor → вставити → Run

-- 1. Профілі користувачів (реєстрація лише за запрошенням)
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text not null default '',
  role text not null default 'accountant' check (role in ('admin','accountant')),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', ''))
  on conflict (id) do nothing;
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users for each row execute function public.handle_new_user();

create or replace function public.is_active_user() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and active)
$$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.profiles where id = auth.uid() and active and role = 'admin')
$$;

-- 2. Угоди, платежі, історія
create table public.deals (
  id uuid primary key default gen_random_uuid(),
  carrier text not null check (length(trim(carrier)) > 0),
  number text check (number is null or length(trim(number)) > 0), -- № угоди необов'язковий
  created_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (carrier, number)
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid not null references public.deals(id) on delete cascade,
  type text not null check (type in ('Оплата','Передоплата','Доплата')),
  pct numeric(7,4) check (pct is null or (pct > 0 and pct <= 100)), -- % необов'язковий
  invoices int not null default 1 check (invoices between 1 and 99), -- кількість рахунків
  pay_date date not null,
  check (type <> 'Оплата' or pct is null or pct = 100)
);
create index payments_deal_idx on public.payments (deal_id);
create index payments_date_idx on public.payments (pay_date);

create table public.history (
  id bigint generated always as identity primary key,
  action text not null,
  detail text,
  user_id uuid default auth.uid(),
  user_name text,
  created_at timestamptz not null default now()
);

-- 3. Доступ (RLS): бачать лише активні запрошені користувачі.
-- Запис угод — тільки через функції save_deal / delete_deal нижче.
alter table public.profiles enable row level security;
alter table public.deals    enable row level security;
alter table public.payments enable row level security;
alter table public.history  enable row level security;

create policy "profiles: own or admin" on public.profiles for select to authenticated
  using (id = auth.uid() or public.is_admin());
create policy "profiles: admin updates" on public.profiles for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

create policy "deals: active read"    on public.deals    for select to authenticated using (public.is_active_user());
create policy "payments: active read" on public.payments for select to authenticated using (public.is_active_user());
create policy "history: active read"  on public.history  for select to authenticated using (public.is_active_user());

-- 4. Збереження угоди з платежами (одним кроком) + запис в історію
create or replace function public.save_deal(p_id uuid, p_carrier text, p_number text, p_payments jsonb)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_old text; v_new text; v_sum numeric; v_name text; v_label text;
begin
  if not public.is_active_user() then raise exception 'Немає доступу'; end if;
  p_carrier := trim(coalesce(p_carrier, '')); p_number := nullif(trim(coalesce(p_number, '')), '');
  if p_carrier = '' then raise exception 'Вкажіть перевізника'; end if;
  v_label := coalesce('№ ' || p_number, 'без номера');
  if jsonb_typeof(p_payments) <> 'array' or jsonb_array_length(p_payments) = 0 then
    raise exception 'Додайте хоча б один платіж';
  end if;
  select coalesce(sum(nullif(x->>'pct', '')::numeric), 0) into v_sum from jsonb_array_elements(p_payments) x;
  if v_sum > 100 then raise exception 'Угода %: разом більше 100%%', v_label; end if;

  select coalesce(nullif(full_name, ''), email) into v_name from public.profiles where id = auth.uid();

  if p_id is null then
    insert into public.deals (carrier, number) values (p_carrier, p_number) returning id into v_id;
  else
    select string_agg(type || coalesce(' ' || pct::float8 || '%', '') || case when invoices > 1 then ' (' || invoices || ' рах.)' else '' end || ' — ' || to_char(pay_date, 'DD.MM.YYYY'), '; ' order by pay_date)
      into v_old from public.payments where deal_id = p_id;
    update public.deals set carrier = p_carrier, number = p_number, updated_at = now()
      where id = p_id returning id into v_id;
    if v_id is null then raise exception 'Угоду не знайдено'; end if;
    delete from public.payments where deal_id = v_id;
  end if;

  insert into public.payments (deal_id, type, pct, invoices, pay_date)
    select v_id, x->>'type', nullif(x->>'pct', '')::numeric, coalesce(nullif(x->>'invoices', '')::int, 1), (x->>'date')::date
    from jsonb_array_elements(p_payments) x;

  select string_agg(type || coalesce(' ' || pct::float8 || '%', '') || case when invoices > 1 then ' (' || invoices || ' рах.)' else '' end || ' — ' || to_char(pay_date, 'DD.MM.YYYY'), '; ' order by pay_date)
    into v_new from public.payments where deal_id = v_id;

  insert into public.history (action, detail, user_id, user_name) values (
    case when p_id is null then 'Додано угоду ' else 'Змінено угоду ' end || v_label,
    p_carrier || case when p_id is null then ' | ' || v_new
                      else ' | Було: ' || coalesce(v_old, '—') || ' | Стало: ' || v_new end,
    auth.uid(), v_name);
  return v_id;
exception when unique_violation then
  raise exception 'Угода % уже існує для цього перевізника', v_label;
end $$;

create or replace function public.delete_deal(p_id uuid) returns void
language plpgsql security definer set search_path = public as $$
declare v_number text; v_carrier text; v_name text;
begin
  if not public.is_active_user() then raise exception 'Немає доступу'; end if;
  delete from public.deals where id = p_id returning number, carrier into v_number, v_carrier;
  if v_carrier is null then raise exception 'Угоду не знайдено'; end if;
  select coalesce(nullif(full_name, ''), email) into v_name from public.profiles where id = auth.uid();
  insert into public.history (action, detail, user_id, user_name)
    values ('Видалено угоду ' || coalesce('№ ' || v_number, 'без номера'), v_carrier, auth.uid(), v_name);
end $$;

-- 5. Права (Supabase з 30.10.2025 не видає їх новим таблицям автоматично)
grant select, insert, update, delete on public.profiles, public.deals, public.payments, public.history to authenticated, service_role;
grant usage, select on sequence public.history_id_seq to authenticated, service_role;

revoke execute on function public.save_deal(uuid, text, text, jsonb), public.delete_deal(uuid),
  public.is_active_user(), public.is_admin() from public, anon;
grant execute on function public.save_deal(uuid, text, text, jsonb), public.delete_deal(uuid),
  public.is_active_user(), public.is_admin() to authenticated, service_role;

-- 6. ПІСЛЯ того як створите свого користувача (див. README), зробіть себе адміністратором:
-- update public.profiles set role = 'admin', full_name = 'Мокейчук Роман' where email = 'ВАШ_EMAIL';
