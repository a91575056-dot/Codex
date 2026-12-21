begin;

-- Internal audit only. No transaction, account balance or basis points are changed.
create table fintrack_private.budget_moves (
  user_id uuid not null references auth.users(id) on delete cascade,
  request_id uuid not null,
  source_rule uuid not null,
  destinations jsonb not null,
  amount_minor bigint not null check (amount_minor > 0),
  created_at timestamptz not null default now(),
  primary key (user_id, request_id)
);
alter table fintrack_private.budget_moves enable row level security;
revoke all on fintrack_private.budget_moves from public, anon, authenticated;

create function fintrack_private.move_category_budget(
  p_source uuid, p_request uuid, p_expected bigint, p_destinations jsonb
) returns bigint
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  d date := (now() at time zone 'Europe/Chisinau')::date;
  src public.envelope_rules;
  plan public.envelope_plans;
  old_move fintrack_private.budget_moves;
  normalized jsonb;
  requested numeric;
  input_count int;
  target_count int;
  valid_amounts boolean;
  funded numeric;
  spent numeric;
  available numeric;
begin
  if uid is null then
    raise exception 'Autentificare necesară.' using errcode='28000';
  end if;
  if p_source is null or p_request is null or p_expected is null
     or p_expected not between 1 and 1000000000000
     or jsonb_typeof(p_destinations) is distinct from 'array' then
    raise exception 'Date invalide.' using errcode='22023';
  end if;
  if jsonb_array_length(p_destinations) not between 1 and 19 then
    raise exception 'Alege între 1 și 19 categorii.' using errcode='22023';
  end if;

  select * into src from public.envelope_rules r where r.id=p_source and r.user_id=uid;
  if not found then raise exception 'Buget inaccesibil.' using errcode='42501'; end if;
  -- Same lock as income allocation, settings, and investment confirmation.
  select * into plan from public.envelope_plans p where p.id=src.plan_id and p.user_id=uid for update;
  if not found or plan.start_on>d then
    raise exception 'Buget inaccesibil.' using errcode='42501';
  end if;
  select * into src from public.envelope_rules r where r.id=p_source and r.user_id=uid;

  select jsonb_agg(jsonb_build_object('id',i.id,'amount_minor',i.amount_minor) order by i.id),
         sum(i.amount_minor), count(*),
         bool_and(coalesce(i.id<>p_source and i.amount_minor between 1 and 1000000000000,false))
    into normalized,requested,input_count,valid_amounts
  from jsonb_to_recordset(p_destinations) as i(id uuid,amount_minor bigint);
  if not coalesce(valid_amounts,false) or requested is null or requested>p_expected then
    raise exception 'Distribuție invalidă.' using errcode='22023';
  end if;
  if (select count(distinct i.id) from jsonb_to_recordset(normalized) as i(id uuid))<>input_count then
    raise exception 'Categorii duplicate.' using errcode='22023';
  end if;
  select count(*) into target_count from jsonb_to_recordset(normalized) as i(id uuid)
    join public.envelope_rules r on r.id=i.id and r.user_id=uid
      and r.plan_id=plan.id and (r.reconciled_on is null or r.reconciled_on<=d);
  if target_count<>input_count or (src.reconciled_on is not null and src.reconciled_on>d) then
    raise exception 'Categoriile trebuie să fie ale tale și în aceeași monedă.' using errcode='42501';
  end if;

  select * into old_move from fintrack_private.budget_moves m where m.user_id=uid and m.request_id=p_request;
  if found then
    if old_move.source_rule<>p_source or old_move.destinations<>normalized then
      raise exception 'Cererea există cu alte date.' using errcode='23505';
    end if;
    return old_move.amount_minor;
  end if;

  select coalesce(sum(f.amount_minor),0) into funded
    from public.envelope_funding f
    join public.transactions t on t.id=f.transaction_id and t.user_id=uid
    join public.accounts a on a.id=t.account_id and a.user_id=uid and a.currency=plan.currency
    where f.user_id=uid and f.rule_id=src.id and t.kind='income' and t.occurred_on between plan.start_on and d;
  select coalesce(sum(t.amount_minor),0) into spent
    from public.transactions t
    join public.accounts a on a.id=t.account_id and a.user_id=uid and a.currency=plan.currency
    where t.user_id=uid and t.kind='expense' and t.occurred_on between plan.start_on and d and t.created_at>=plan.created_at
      and (t.category_id=src.category_id or (src.is_fallback and not exists (
        select 1 from public.envelope_rules r where r.plan_id=plan.id and r.user_id=uid and r.category_id=t.category_id
      )));
  available := funded-spent+case when src.reconciled_on<=d then src.reconciliation_minor else 0 end;
  if available<>p_expected or available<requested then
    raise exception 'Disponibilul s-a schimbat.' using errcode='40001';
  end if;

  insert into fintrack_private.budget_moves(user_id,request_id,source_rule,destinations,amount_minor)
    values(uid,p_request,p_source,normalized,requested::bigint);
  with deltas as (
    select p_source as id, -requested::bigint as delta
    union all
    select i.id, i.amount_minor from jsonb_to_recordset(normalized) as i(id uuid, amount_minor bigint)
  )
  update public.envelope_rules r set
    reconciliation_minor=case when r.reconciled_on is null then 0 else r.reconciliation_minor end + x.delta,
    reconciled_on=coalesce(r.reconciled_on,d)
  from deltas x where r.id=x.id and r.user_id=uid and r.plan_id=plan.id;
  return requested::bigint;
end;
$$;

revoke all on function fintrack_private.move_category_budget(uuid,uuid,bigint,jsonb) from public, anon, authenticated;
grant execute on function fintrack_private.move_category_budget(uuid,uuid,bigint,jsonb) to authenticated;

-- This parsed wrapper references the private function by identity without
-- granting access to the unexposed schema or its tables.
create function public.move_category_budget(
  p_source uuid, p_request uuid, p_expected bigint, p_destinations jsonb
) returns bigint
language sql security invoker set search_path = ''
return fintrack_private.move_category_budget(p_source,p_request,p_expected,p_destinations);

revoke all on function public.move_category_budget(uuid,uuid,bigint,jsonb) from public, anon, authenticated;
grant execute on function public.move_category_budget(uuid,uuid,bigint,jsonb) to authenticated;

commit;
