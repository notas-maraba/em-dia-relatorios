-- Fictitious deletion checks only. This entire transaction must roll back.
begin;
create temporary table em_dia_removal_test_originals(row_type text,row_data jsonb) on commit drop;
alter table pg_temp.em_dia_removal_test_originals enable row level security;
insert into em_dia_removal_test_originals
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

create function pg_temp.removal_expect_error(p_query text,p_code text) returns void
language plpgsql security invoker set search_path='' as $$
declare v_failed boolean:=false;
begin
  begin execute p_query;
  exception when others then if sqlstate<>p_code then raise; end if;v_failed:=true;end;
  assert v_failed,'Expected SQLSTATE '||p_code||' was not raised';
end;
$$;
do $$ begin execute format('grant usage on schema %I to authenticated,anon',pg_my_temp_schema()::regnamespace::text);end; $$;
grant execute on function pg_temp.removal_expect_error(text,text) to authenticated,anon;

do $$
declare
  v_admin uuid:=gen_random_uuid();v_super uuid:=gen_random_uuid();v_publisher uuid:=gen_random_uuid();v_other uuid:=gen_random_uuid();
  v_a uuid:=gen_random_uuid();v_b uuid:=gen_random_uuid();v_receipt uuid:=gen_random_uuid();
  v_month text:=to_char(statement_timestamp() at time zone 'America/Sao_Paulo','YYYY-MM');
  v_person jsonb;v_state jsonb;v_other_state jsonb;v_before jsonb;v_result jsonb;v_id text;v_code text;v_profiles jsonb;
begin
  assert not has_function_privilege('anon','public.delete_em_dia_publisher(uuid,text,bigint,uuid,text,uuid)','EXECUTE');
  assert not has_function_privilege('service_role','public.delete_em_dia_publisher(uuid,text,bigint,uuid,text,uuid)','EXECUTE');
  assert not has_function_privilege('em_dia_writer','em_dia_private.delete_publisher(uuid,text,bigint,uuid,text,uuid)','EXECUTE');
  assert has_function_privilege('authenticated','public.delete_em_dia_publisher(uuid,text,bigint,uuid,text,uuid)','EXECUTE');
  assert (select p.prosecdef and pg_get_userbyid(p.proowner)='em_dia_workflow' and p.proconfig=array['search_path=""']
    from pg_proc p where p.oid='em_dia_private.delete_publisher(uuid,text,bigint,uuid,text,uuid)'::regprocedure);
  assert (select not p.prosecdef and p.proconfig=array['search_path=""']
    from pg_proc p where p.oid='public.delete_em_dia_publisher(uuid,text,bigint,uuid,text,uuid)'::regprocedure);
  insert into auth.users(id,email,role,aud,created_at,updated_at)
    select u,'fixture-removal-'||u::text||'@example.invalid','authenticated','authenticated',now(),now()
    from unnest(array[v_admin,v_super,v_publisher,v_other]) u;
  insert into public.em_dia_members(user_id,is_admin,access_role) values
    (v_admin,true,'admin'),(v_super,false,'superintendent'),(v_publisher,false,'publisher'),(v_other,false,'superintendent');
  insert into public.em_dia_groups(id,name,created_by) values
    (v_a,'Fixture removal A '||v_a,v_admin),(v_b,'Fixture removal B '||v_b,v_admin);
  insert into public.em_dia_group_members(group_id,user_id) values
    (v_a,v_admin),(v_a,v_super),(v_a,v_publisher),(v_b,v_other);
  v_person:=jsonb_build_object('id','unused','name','Fictitious unused publisher','startMonth',v_month,
    'endMonth',null,'notes','FICTITIOUS_CARD_NOTE','roles','[]'::jsonb);
  v_state:=jsonb_build_object('app','em-dia-relatorios','version',1,'revision',1,'updatedAt',now(),
    'lastBackupAt',null,'settings',jsonb_build_object('congregation','Fixture','group','Fixture A','reminder','FICTITIOUS_REMINDER'),
    'people','[]'::jsonb,'reports','{}'::jsonb,'reminders','{}'::jsonb,'activeMonth',v_month,'sourceNote','FICTITIOUS_SOURCE');
  foreach v_id in array array['unused','other','report','reminder','linked_publisher','linked_manager','accepted','pending','ignored','diary','timer','annual','receipt'] loop
    v_state:=jsonb_set(v_state,'{people}',(v_state->'people')||jsonb_build_array(v_person||jsonb_build_object('id',v_id,'name','Fictitious '||v_id)));
  end loop;
  v_state:=jsonb_set(v_state,'{reports}',jsonb_build_object(v_month,jsonb_build_object('report',jsonb_build_object(
    'received',false,'kind','publisher','participated',null,'hours',null,'studies',null,'notes','FICTITIOUS_REPORT_NOTE','receivedDate',null,'updatedAt',null))));
  v_state:=jsonb_set(v_state,'{reminders}',jsonb_build_object(v_month,jsonb_build_object('reminder',jsonb_build_object('at',now(),'count',1))));
  v_other_state:=v_state||jsonb_build_object('people',jsonb_build_array(v_person),'reports','{}'::jsonb,'reminders','{}'::jsonb);
  insert into public.em_dia_states(group_id,owner_id,state,revision,updated_at) values(v_a,null,v_state,1,now()),(v_b,null,v_other_state,1,now());
  insert into em_dia_private.publisher_links(user_id,group_id,person_id) values
    (v_publisher,v_a,'linked_publisher'),(v_super,v_a,'linked_manager');
  insert into em_dia_private.report_revisions(group_id,person_id,user_id,month,status,version,proposed_report)
    select v_a,x,v_publisher,v_month,x,1,jsonb_build_object('kind','publisher','participated',true,'hours',null,'studies',0)
    from unnest(array['accepted','pending','ignored']) x;
  -- Even empty rows are history and must not be cascaded.
  insert into em_dia_private.daily_hours(group_id,person_id,month,entries,launches,version) values(v_a,'diary',v_month,'{}','[]',1);
  insert into em_dia_private.service_timers(group_id,person_id,version,status) values(v_a,'timer',1,'idle');
  insert into em_dia_private.annual_progress(group_id,person_id,service_year,version) values(v_a,'annual',left(v_month,4)::integer,1);
  insert into em_dia_private.offline_receipts(actor_id,operation_id,kind,group_id,person_id,payload_hash,confirmation)
    values(v_publisher,v_receipt,'month_condition',v_a,'receipt',sha256(convert_to('fixture-removal','UTF8')),'{"revision":1}');
  v_before:=v_state;
  perform set_config('request.jwt.claim.sub',v_super::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',v_super,'role','authenticated','user_metadata',jsonb_build_object('role','admin'))::text,true);
  set local role authenticated;
  -- Expected actor, current management role/default group, and real group scope are all mandatory.
  perform pg_temp.removal_expect_error(format('select public.delete_em_dia_publisher(%L,%L,1,%L,%L,%L)',v_a,'unused',v_admin,'superintendent',v_a),'42501');
  perform pg_temp.removal_expect_error(format('select public.delete_em_dia_publisher(%L,%L,1,%L,%L,%L)',v_a,'unused',v_super,'admin',v_a),'42501');
  perform pg_temp.removal_expect_error(format('select public.delete_em_dia_publisher(%L,%L,1,%L,%L,%L)',v_a,'unused',v_super,'superintendent',v_b),'42501');
  perform pg_temp.removal_expect_error(format('select public.delete_em_dia_publisher(%L,%L,1,%L,%L,%L)',v_b,'unused',v_super,'superintendent',v_a),'42501');
  perform pg_temp.removal_expect_error(format('select public.delete_em_dia_publisher(%L,%L,2,%L,%L,%L)',v_a,'unused',v_super,'superintendent',v_a),'40001');
  perform pg_temp.removal_expect_error(format('select public.delete_em_dia_publisher(%L,%L,1,%L,%L,%L)',v_a,'missing',v_super,'superintendent',v_a),'PT404');
  perform pg_temp.removal_expect_error(format('select public.delete_em_dia_publisher(%L,%L,1,%L,%L,%L)',v_a,'__proto__',v_super,'superintendent',v_a),'22023');
  foreach v_id in array array['report','reminder','linked_publisher','linked_manager','accepted','pending','ignored','diary','timer','annual','receipt'] loop
    perform pg_temp.removal_expect_error(format('select public.delete_em_dia_publisher(%L,%L,1,%L,%L,%L)',v_a,v_id,v_super,'superintendent',v_a),'PT422');
  end loop;
  reset role;
  assert (select state=v_before and revision=1 from public.em_dia_states where group_id=v_a);
  perform set_config('request.jwt.claim.sub',v_publisher::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',v_publisher,'role','authenticated')::text,true);
  set local role authenticated;
  perform pg_temp.removal_expect_error(format('select public.delete_em_dia_publisher(%L,%L,1,%L,%L,%L)',v_a,'unused',v_publisher,'publisher',v_a),'42501');
  reset role;
  perform set_config('request.jwt.claim.sub','',true);
  perform set_config('request.jwt.claims','{"role":"anon"}',true);
  set local role anon;
  perform pg_temp.removal_expect_error(format('select public.delete_em_dia_publisher(%L,%L,1,%L,%L,%L)',v_a,'unused',v_super,'superintendent',v_a),'42501');
  reset role;
  perform set_config('request.jwt.claim.sub',v_super::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',v_super,'role','authenticated')::text,true);
  set local role authenticated;
  v_result:=public.delete_em_dia_publisher(v_a,'unused',1,v_super,'superintendent',v_a);
  assert v_result=jsonb_build_object('group_id',v_a,'person_id','unused','revision',2,'deleted',true);
  -- A lost-response retry cannot delete another card or bump the group twice.
  perform pg_temp.removal_expect_error(format('select public.delete_em_dia_publisher(%L,%L,1,%L,%L,%L)',v_a,'unused',v_super,'superintendent',v_a),'40001');
  perform pg_temp.removal_expect_error(format('select public.delete_em_dia_publisher(%L,%L,2,%L,%L,%L)',v_a,'unused',v_super,'superintendent',v_a),'PT404');
  reset role;
  select state into v_state from public.em_dia_states where group_id=v_a;
  assert (v_state-'people'-'revision'-'updatedAt')=(v_before-'people'-'revision'-'updatedAt');
  assert v_state->'people'=(select jsonb_agg(p.value order by p.ordinality) from jsonb_array_elements(v_before->'people') with ordinality p where p.value->>'id'<>'unused');
  assert (select revision=2 from public.em_dia_states where group_id=v_a);
  assert (select state=v_other_state and revision=1 from public.em_dia_states where group_id=v_b);
  assert exists(select 1 from em_dia_private.publisher_links where user_id=v_super and person_id='linked_manager');
  assert exists(select 1 from em_dia_private.offline_receipts where actor_id=v_publisher and operation_id=v_receipt);
  assert (select count(*)=3 from em_dia_private.report_revisions where group_id=v_a);
  assert exists(select 1 from em_dia_private.daily_hours where group_id=v_a and person_id='diary');
  assert exists(select 1 from em_dia_private.service_timers where group_id=v_a and person_id='timer' and status='idle');
  assert exists(select 1 from em_dia_private.annual_progress where group_id=v_a and person_id='annual');
  -- Administrator may consult another group while its default membership stays unchanged.
  perform set_config('request.jwt.claim.sub',v_admin::text,true);
  perform set_config('request.jwt.claims',jsonb_build_object('sub',v_admin,'role','authenticated')::text,true);
  set local role authenticated;
  v_result:=public.delete_em_dia_publisher(v_b,'unused',1,v_admin,'admin',v_a);
  assert v_result->>'deleted'='true' and (v_result->>'revision')::bigint=2;
  reset role;
  assert (select jsonb_array_length(state->'people')=0 and revision=2 from public.em_dia_states where group_id=v_b);
  assert (select group_id=v_a from public.em_dia_group_members where user_id=v_admin);
  assert (select access_role='superintendent' from public.em_dia_members where user_id=v_super);
end;
$$;

-- Every pre-existing row across all twelve private datasets remains identical.
do $$ begin
  assert not exists(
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
    select row_type,row_data from pg_temp.em_dia_removal_test_originals except all select row_type,row_data from current_rows
  ),'The removal test changed an existing private row';
end; $$;
rollback;
select 'publisher_removal_security_ok' as result;
