-- Remove only an unused, mistaken card. Existing data is never migrated or deleted here.
lock table public.em_dia_states,public.em_dia_members,public.em_dia_groups,
  public.em_dia_group_members,em_dia_private.publisher_links,
  em_dia_private.report_revisions,em_dia_private.daily_hours,
  em_dia_private.legacy_group_links,em_dia_private.service_timers,
  em_dia_private.annual_progress,em_dia_private.offline_receipts,
  em_dia_private.account_profiles in share mode nowait;
create temporary table em_dia_removal_preservation(row_type text not null,row_data jsonb not null) on commit drop;
alter table pg_temp.em_dia_removal_preservation enable row level security;
insert into em_dia_removal_preservation
select 'states' row_type,to_jsonb(s) row_data from public.em_dia_states s
union all select 'members',to_jsonb(m) from public.em_dia_members m
union all select 'groups',to_jsonb(g) from public.em_dia_groups g
union all select 'memberships',to_jsonb(gm) from public.em_dia_group_members gm
union all select 'links',to_jsonb(l) from em_dia_private.publisher_links l
union all select 'revisions',to_jsonb(r) from em_dia_private.report_revisions r
union all select 'diaries',to_jsonb(d) from em_dia_private.daily_hours d
union all select 'legacy',to_jsonb(ll) from em_dia_private.legacy_group_links ll
union all select 'timers',to_jsonb(t) from em_dia_private.service_timers t
union all select 'annual',to_jsonb(a) from em_dia_private.annual_progress a
union all select 'receipts',to_jsonb(o) from em_dia_private.offline_receipts o
union all select 'profiles',to_jsonb(a) from em_dia_private.account_profiles a;

create function em_dia_private.delete_publisher(p_group_id uuid,p_person_id text,
  p_expected_revision bigint,p_expected_actor_id uuid,p_expected_role text,
  p_expected_default_group_id uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  v_actor uuid:=em_dia_private.current_user_id();v_profile jsonb;
  v_row public.em_dia_states;v_next jsonb;v_count integer;
  v_now timestamptz:=statement_timestamp();
begin
  if v_actor is null or p_expected_actor_id is null or v_actor<>p_expected_actor_id then
    raise exception using errcode='42501',message='The expected manager account is required.';
  end if;
  -- Account changes take account locks before state locks. Match that order;
  -- competing card links, transfers, reports and diary writes lock this state.
  perform em_dia_private.lock_accounts(array[v_actor]);
  v_profile:=em_dia_private.get_access_profile();
  if v_profile->>'role' not in ('admin','superintendent')
    or p_expected_role is distinct from v_profile->>'role'
    or p_expected_default_group_id is distinct from (v_profile->>'group_id')::uuid
    or not em_dia_private.can_access_group(p_group_id) then
    raise exception using errcode='42501',message='The expected group management access is required.';
  end if;
  if p_person_id is null or p_person_id !~ '^[a-zA-Z0-9_-]{1,100}$'
    or p_person_id in ('__proto__','constructor','prototype')
    or p_expected_revision is null or p_expected_revision<1 or p_expected_revision>=9007199254740991 then
    raise exception using errcode='22023',message='Invalid card or expected revision.';
  end if;
  select * into v_row from public.em_dia_states s where s.group_id=p_group_id for update;
  if not found or v_row.revision<>p_expected_revision then
    raise exception using errcode='40001',message='The group changed. Reload before deleting.';
  end if;
  select count(*) into v_count from jsonb_array_elements(v_row.state->'people') p where p->>'id'=p_person_id;
  if v_count=0 then raise exception using errcode='PT404',message='Publisher card not available.'; end if;
  if v_count<>1 or jsonb_typeof(v_row.state->'reports') is distinct from 'object'
    or jsonb_typeof(v_row.state->'reminders') is distinct from 'object' then
    raise exception using errcode='22023',message='Invalid current group state.';
  end if;
  -- Presence of a key is history even if its value looks empty or unreceived.
  -- No report, reminder, account, note, diary, timer, revision or receipt is cascaded.
  if exists(select 1 from jsonb_each(v_row.state->'reports') e where e.value ? p_person_id)
    or exists(select 1 from jsonb_each(v_row.state->'reminders') e where e.value ? p_person_id)
    or exists(select 1 from em_dia_private.publisher_links l where l.group_id=p_group_id and l.person_id=p_person_id)
    or exists(select 1 from em_dia_private.report_revisions r where r.group_id=p_group_id and r.person_id=p_person_id)
    or exists(select 1 from em_dia_private.daily_hours d where d.group_id=p_group_id and d.person_id=p_person_id)
    or exists(select 1 from em_dia_private.service_timers t where t.group_id=p_group_id and t.person_id=p_person_id)
    or exists(select 1 from em_dia_private.annual_progress a where a.group_id=p_group_id and a.person_id=p_person_id)
    or exists(select 1 from em_dia_private.offline_receipts o where o.group_id=p_group_id and o.person_id=p_person_id) then
    raise exception using errcode='PT422',message='Publisher history or account exists. End tracking instead.';
  end if;
  v_next:=jsonb_set(v_row.state,'{people}',coalesce((
    select jsonb_agg(p.value order by p.ordinality)
    from jsonb_array_elements(v_row.state->'people') with ordinality p
    where p.value->>'id'<>p_person_id),'[]'::jsonb),false)
    ||jsonb_build_object('revision',v_row.revision+1,'updatedAt',v_now);
  -- Keep all existing state/link/month-condition guards, including for unrelated cards.
  perform em_dia_private.assert_state_links(p_group_id,v_next);
  update public.em_dia_states s set state=v_next,revision=s.revision+1,updated_at=v_now
    where s.group_id=p_group_id and s.revision=p_expected_revision;
  if not found then raise exception using errcode='40001',message='The group changed. Reload before deleting.'; end if;
  return jsonb_build_object('group_id',p_group_id,'person_id',p_person_id,'revision',p_expected_revision+1,'deleted',true);
end;
$$;
grant create on schema em_dia_private to em_dia_workflow;
alter function em_dia_private.delete_publisher(uuid,text,bigint,uuid,text,uuid) owner to em_dia_workflow;
revoke create on schema em_dia_private from em_dia_workflow;
revoke execute on function em_dia_private.delete_publisher(uuid,text,bigint,uuid,text,uuid)
  from public,anon,authenticated,service_role,em_dia_writer;
grant execute on function em_dia_private.delete_publisher(uuid,text,bigint,uuid,text,uuid) to authenticated;
create function public.delete_em_dia_publisher(p_group_id uuid,p_person_id text,
  p_expected_revision bigint,p_expected_actor_id uuid,p_expected_role text,
  p_expected_default_group_id uuid) returns jsonb
language sql security invoker set search_path='' as $$
  select em_dia_private.delete_publisher(p_group_id,p_person_id,p_expected_revision,
    p_expected_actor_id,p_expected_role,p_expected_default_group_id);
$$;
revoke execute on function public.delete_em_dia_publisher(uuid,text,bigint,uuid,text,uuid)
  from public,anon,authenticated,service_role;
grant execute on function public.delete_em_dia_publisher(uuid,text,bigint,uuid,text,uuid) to authenticated;

do $$
begin
  if exists(
    with current_rows as (
select 'states' row_type,to_jsonb(s) row_data from public.em_dia_states s
union all select 'members',to_jsonb(m) from public.em_dia_members m
union all select 'groups',to_jsonb(g) from public.em_dia_groups g
union all select 'memberships',to_jsonb(gm) from public.em_dia_group_members gm
union all select 'links',to_jsonb(l) from em_dia_private.publisher_links l
union all select 'revisions',to_jsonb(r) from em_dia_private.report_revisions r
union all select 'diaries',to_jsonb(d) from em_dia_private.daily_hours d
union all select 'legacy',to_jsonb(ll) from em_dia_private.legacy_group_links ll
union all select 'timers',to_jsonb(t) from em_dia_private.service_timers t
union all select 'annual',to_jsonb(a) from em_dia_private.annual_progress a
union all select 'receipts',to_jsonb(o) from em_dia_private.offline_receipts o
union all select 'profiles',to_jsonb(a) from em_dia_private.account_profiles a
    )
    select 1 from (
      (select row_type,row_data from pg_temp.em_dia_removal_preservation except all select row_type,row_data from current_rows)
      union all
      (select row_type,row_data from current_rows except all select row_type,row_data from pg_temp.em_dia_removal_preservation)
    ) differences
  ) then raise exception 'The empty-card removal migration changed existing records.'; end if;
end;
$$;
