begin;

alter table public.accounts
  add column reconciliation_minor bigint not null default 0,
  add column reconciled_on date;
revoke insert,update on public.accounts from authenticated;
grant insert(id,user_id,name,opening_balance_minor,currency,account_type,created_at),
  update(id,user_id,name,opening_balance_minor,currency,account_type,created_at)
  on public.accounts to authenticated;

alter table public.envelope_rules
  add column reconciliation_minor bigint not null default 0,
  add column reconciled_on date;
alter table public.envelope_plans add column reconciled_on date;

-- Enable this one-off correction only for the intended profile.
create table public.mdl_reconciliation_permissions (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.mdl_reconciliation_permissions enable row level security;
revoke all on public.mdl_reconciliation_permissions from public,anon,authenticated;
grant select on public.mdl_reconciliation_permissions to authenticated;
create policy mdl_reconciliation_read_own on public.mdl_reconciliation_permissions
  for select to authenticated using (user_id=(select auth.uid()));

create function public.reconcile_mdl(
  p_cash uuid, p_card uuid, p_expected_cash bigint, p_expected_card bigint,
  p_expected_percentages jsonb
) returns boolean
language plpgsql security definer set search_path='' as $$
declare
  uid uuid := auth.uid();
  today date := (now() at time zone 'Europe/Chisinau')::date;
  target constant bigint := 1351500;
  plan public.envelope_plans;
  accounts_changed integer;
begin
  if uid is null or not exists (
    select 1 from public.mdl_reconciliation_permissions where user_id=uid
  ) then
    raise exception 'Autentificare necesară.' using errcode='28000';
  end if;
  select * into plan from public.envelope_plans
    where user_id=uid and currency='MDL' for update;
  if not found or plan.reconciled_on is not null or plan.start_on>today then
    raise exception 'Corecția nu este disponibilă.' using errcode='22023';
  end if;

  -- Lock the selected accounts against changes to their names, types and currencies.
  perform 1 from public.accounts where user_id=uid and id in (p_cash,p_card)
    order by id for no key update;
  with balances as (
    select a.id, a.opening_balance_minor
      + coalesce((select sum(case when t.kind='income' then t.amount_minor else -t.amount_minor end)
        from public.transactions t where t.user_id=uid and t.account_id=a.id and t.occurred_on<=today),0)
      + coalesce((select sum(case when t.to_account_id=a.id then t.amount_minor else -t.amount_minor end)
        from public.transfers t where t.user_id=uid and t.occurred_on<=today
          and a.id in (t.from_account_id,t.to_account_id)),0)
      + coalesce((select sum(
        (case when l.direction='borrowed' then l.amount_minor else -l.amount_minor end)
        * ((l.account_id=a.id and not l.opening_loan and l.occurred_on<=today)::int
          - coalesce((l.settled_account_id=a.id and l.settled_on<=today)::int,0)))
        from public.loans l where l.user_id=uid and a.id in (l.account_id,l.settled_account_id)),0) as balance
    from public.accounts a where a.user_id=uid and a.currency='MDL' and a.reconciled_on is null
      and ((a.id=p_cash and a.account_type='cash') or (a.id=p_card and a.account_type='card'))
  ), rules as (
    select r.*, target*r.basis_points/10000 as base, target*r.basis_points%10000 as remainder
    from public.envelope_rules r where r.user_id=uid and r.plan_id=plan.id
  ), verified as (
    select 1 from balances
    having count(*)=2 and max(balance) filter (where id=p_cash)=p_expected_cash
      and max(balance) filter (where id=p_card)=p_expected_card
      and (select sum(basis_points)=10000 and jsonb_object_agg(id,basis_points)=p_expected_percentages from rules)
  ), shares as (
    select id, base + (row_number() over (order by remainder desc,sort_order,id)
      <= target-sum(base) over ())::int as amount from rules
  ), funding as (
    select f.rule_id,sum(f.amount_minor) as amount from public.envelope_funding f
    join rules r on r.id=f.rule_id
    join public.transactions t on t.id=f.transaction_id and t.user_id=f.user_id
    join public.accounts a on a.id=t.account_id and a.user_id=t.user_id
    where f.user_id=uid and t.kind='income' and a.currency='MDL'
      and t.occurred_on between plan.start_on and today
    group by f.rule_id
  ), spending as (
    select coalesce((select r.id from rules r where r.category_id=t.category_id),
      (select r.id from rules r where r.is_fallback)) as rule_id, sum(t.amount_minor) as amount
    from public.transactions t join public.accounts a on a.id=t.account_id and a.user_id=t.user_id
    where t.user_id=uid and t.kind='expense' and a.currency='MDL'
      and t.occurred_on between plan.start_on and today and t.created_at>=plan.created_at
    group by 1
  ), adjusted_rules as (
  update public.envelope_rules r
    set reconciliation_minor=shares.amount-coalesce(funding.amount,0)+coalesce(spending.amount,0),
      reconciled_on=today
    from shares left join funding on funding.rule_id=shares.id left join spending on spending.rule_id=shares.id
    where r.id=shares.id and r.user_id=uid and exists (select 1 from verified)
    returning r.id
  )
  update public.accounts a set reconciliation_minor=(case a.id when p_cash then 0 else target end)-b.balance,
    reconciled_on=today from balances b
    where a.user_id=uid and a.id=b.id and exists (select 1 from verified);
  get diagnostics accounts_changed = row_count;
  if accounts_changed<>2 then
    raise exception 'Datele s-au schimbat. Verifică din nou soldurile și procentele.' using errcode='40001';
  end if;
  update public.envelope_plans set reconciled_on=today where id=plan.id and user_id=uid;
  return true;
end;
$$;
revoke all on function public.reconcile_mdl(uuid,uuid,bigint,bigint,jsonb) from public,anon,authenticated;
grant execute on function public.reconcile_mdl(uuid,uuid,bigint,bigint,jsonb) to authenticated;

create or replace function public.confirm_envelope_investment(p_rule_id uuid,p_account_id uuid,p_request_id uuid,p_expected_available bigint) returns jsonb
language plpgsql security invoker set search_path='' as $$
declare uid uuid:=auth.uid();r public.envelope_rules;p public.envelope_plans;t public.transactions;funded numeric;spent numeric;available bigint;inserted_id uuid;today date:=(now() at time zone 'Europe/Chisinau')::date;
begin
 if uid is null then raise exception 'Autentificare necesară.' using errcode='28000';end if;
 if p_rule_id is null or p_account_id is null or p_request_id is null or p_expected_available is null or p_expected_available not between 1 and 1000000000000 then raise exception 'Date invalide.' using errcode='22023';end if;
 select * into r from public.envelope_rules where id=p_rule_id and user_id=uid and envelope_kind='investment';
 if not found then raise exception 'Buget indisponibil.' using errcode='42501';end if;
 -- Same lock used by income funding/configuration; an incoming salary cannot be consumed accidentally.
 select * into p from public.envelope_plans where id=r.plan_id and user_id=uid for update;
 if not found or not exists(select 1 from public.accounts where id=p_account_id and user_id=uid and currency=p.currency) then raise exception 'Alege un cont propriu în moneda bugetului.' using errcode='42501';end if;
 select * into r from public.envelope_rules where id=p_rule_id and user_id=uid;
 select * into t from public.transactions where id=p_request_id and user_id=uid;
 if found then
  if t.kind<>'expense' or t.account_id<>p_account_id or t.category_id<>r.category_id or t.amount_minor<>p_expected_available or t.description<>'Investiție confirmată din buget' then raise exception 'Cererea există cu alte date.' using errcode='23505';end if;
  return jsonb_build_object('transaction_id',t.id,'amount_minor',t.amount_minor,'currency',p.currency,'replayed',true);
 end if;
 select coalesce(sum(f.amount_minor),0) into funded from public.envelope_funding f
 join public.transactions x on x.id=f.transaction_id and x.user_id=f.user_id
 join public.accounts a on a.id=x.account_id and a.user_id=x.user_id
 where f.rule_id=r.id and f.user_id=uid and x.kind='income' and a.currency=p.currency and x.occurred_on between p.start_on and today;
 select coalesce(sum(x.amount_minor),0) into spent from public.transactions x
 join public.accounts a on a.id=x.account_id and a.user_id=x.user_id
 where x.user_id=uid and x.kind='expense' and x.category_id=r.category_id and a.currency=p.currency
 and x.occurred_on between p.start_on and today and x.created_at>=p.created_at;
 available:=funded-spent+case when r.reconciled_on<=today then r.reconciliation_minor else 0 end;
 if available<=0 or available<>p_expected_available then raise exception 'Disponibilul s-a schimbat. Reîncarcă pagina și verifică suma.' using errcode='40001';end if;
 insert into public.transactions(id,user_id,account_id,category_id,kind,description,amount_minor,payment_method,occurred_on)
 values(p_request_id,uid,p_account_id,r.category_id,'expense','Investiție confirmată din buget',available,'unspecified',today)
 on conflict(id) do nothing returning id into inserted_id;
 if inserted_id is null then raise exception 'Cererea există deja. Verifică tranzacțiile.' using errcode='23505';end if;
 return jsonb_build_object('transaction_id',inserted_id,'amount_minor',available,'currency',p.currency,'replayed',false);
end;$$;

create or replace function public.widget_budget_snapshot(p_token text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare d public.widget_devices; pid uuid; today date:=(now() at time zone 'Europe/Chisinau')::date;
 rows jsonb; source text;
begin
 if p_token is null or p_token !~ '^ft_wg_[a-f0-9]{64}$' then raise exception 'Widget neautorizat.' using errcode='28000'; end if;
 select * into d from public.widget_devices where token_hash=encode(sha256(convert_to(p_token,'UTF8')),'hex') for update;
 if not found or d.expires_at<=now() or (auth.uid() is not null and auth.uid()<>d.user_id) then raise exception 'Widget neautorizat.' using errcode='28000'; end if;
 if d.rate_window_at<=now()-interval '1 minute' then d.rate_window_at:=now();d.rate_count:=0;end if;
 if d.rate_count>=20 then raise exception 'Prea multe cereri.' using errcode='53300';end if;
 update public.widget_devices set rate_window_at=d.rate_window_at,rate_count=d.rate_count+1,last_used_at=now() where id=d.id;
 select p.id into pid from public.envelope_plans p where p.user_id=d.user_id and p.currency='MDL' and exists(select 1 from public.envelope_rules r where r.plan_id=p.id and r.user_id=d.user_id);
 if pid is not null then
  source:='allocations';
  with rules as (
   select r.*,c.name,p.start_on,p.created_at plan_created,p.enabled from public.envelope_rules r
   join public.categories c on c.id=r.category_id and c.user_id=d.user_id
   join public.envelope_plans p on p.id=r.plan_id and p.user_id=d.user_id
   where r.plan_id=pid and r.user_id=d.user_id
  ), funding as (
   select f.rule_id,sum(f.amount_minor) amount from public.envelope_funding f
   join public.transactions t on t.id=f.transaction_id and t.user_id=d.user_id
   join public.accounts a on a.id=t.account_id and a.user_id=d.user_id and a.currency='MDL'
   join rules r on r.id=f.rule_id
   where f.user_id=d.user_id and t.kind='income' and t.occurred_on between r.start_on and today group by f.rule_id
  ), spending as (
   select coalesce((select r.id from rules r where r.category_id=t.category_id),(select r.id from rules r where r.is_fallback)) rule_id,sum(t.amount_minor) amount
   from public.transactions t join public.accounts a on a.id=t.account_id and a.user_id=d.user_id and a.currency='MDL'
   join public.envelope_plans p on p.id=pid and p.user_id=d.user_id
   where t.user_id=d.user_id and t.kind='expense' and t.occurred_on between p.start_on and today and t.created_at>=p.created_at
   group by 1
  ) select coalesce(jsonb_agg(jsonb_build_object('id',r.id,'name',r.name,'limit_minor',coalesce(f.amount,0)+case when r.reconciled_on<=today then r.reconciliation_minor else 0 end,'spent_minor',coalesce(s.amount,0),'enabled',r.enabled) order by r.sort_order,r.id),'[]'::jsonb)
  into rows from rules r left join funding f on f.rule_id=r.id left join spending s on s.rule_id=r.id;
 else
  source:='monthly';
  select coalesce(jsonb_agg(jsonb_build_object('id',b.id,'name',c.name,'limit_minor',b.limit_minor,'spent_minor',coalesce((
   select sum(t.amount_minor) from public.transactions t join public.accounts a on a.id=t.account_id and a.user_id=d.user_id and a.currency='MDL'
   where t.user_id=d.user_id and t.kind='expense' and t.category_id=b.category_id and t.occurred_on between b.month_start and today
  ),0),'enabled',true) order by c.name,b.id),'[]'::jsonb)
  into rows from public.budgets b join public.categories c on c.id=b.category_id and c.user_id=d.user_id
  where b.user_id=d.user_id and b.month_start=date_trunc('month',today)::date;
 end if;
 return jsonb_build_object('currency','MDL','source',source,'as_of',today,'updated_at',now(),'budgets',rows);
end;$$;

commit;
