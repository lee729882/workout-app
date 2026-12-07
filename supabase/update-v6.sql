-- 업데이트 v6: 쉬는 날 추가 운동 (+30P)
-- 운동이 없는 날에 완료 요청을 보내고 승인되면 30P. 주 3회 보너스에는 안 들어가요.
-- SQL Editor 에 통째로 붙여 넣고 Run. 여러 번 실행해도 괜찮아요.

insert into settings values ('extra_workout_points', 30)
on conflict (key) do update set value = excluded.value;

-- 관리자: 운동 승인/반려 (운동 없는 날이면 추가 운동으로 30P)
create or replace function review_request(req_id uuid, approve boolean, note text default '')
returns void language plpgsql security definer set search_path = public as $$
declare
  q workout_requests;
  extra boolean;
  wk date;
  n int;
begin
  if my_role() is distinct from 'admin' then raise exception '관리자만 할 수 있어요'; end if;
  select * into q from workout_requests where id = req_id for update;
  if q.id is null or q.status <> 'pending' then raise exception '이미 처리된 요청이에요'; end if;
  extra := not has_workout_on(q.date);

  -- 포인트를 먼저 넣어야 승인 알림에 몇 P인지 같이 보낼 수 있어요
  if approve then
    insert into point_ledger (amount, reason, request_id)
    values (
      (select value from settings where key = case when extra then 'extra_workout_points' else 'points_per_workout' end),
      case when extra then '추가 운동 ' else '운동 완료 ' end || to_char(q.date, 'FMMM/FMDD'),
      req_id
    );
  end if;

  update workout_requests
     set status = case when approve then 'approved' else 'rejected' end,
         comment = nullif(trim(note), ''),
         reviewed_at = now()
   where id = req_id;

  if approve and not extra then
    wk := q.date - extract(dow from q.date)::int;  -- 그 주 일요일
    select count(distinct r.date) into n from workout_requests r
     where r.status = 'approved' and r.date between wk and wk + 6 and has_workout_on(r.date);
    if n = (select value from settings where key = 'weekly_goal') then
      insert into point_ledger (amount, reason)
      values ((select value from settings where key = 'weekly_bonus'), '주 ' || n || '회 달성 보너스');
    end if;
  end if;
end $$;

-- 알림: 추가 운동인지, 몇 P를 받았는지 같이 보내요
create or replace function notify_push() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  cfg jsonb := (select jsonb_object_agg(key, value) from app_config);
  rec jsonb := case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end;
  subs jsonb;
  reward jsonb;
  plan jsonb;
  extra boolean;
  points int;
begin
  if cfg ->> 'push_url' is null then return coalesce(new, old); end if;

  select jsonb_build_object(
    'user',  coalesce(jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth)) filter (where p.role = 'user'), '[]'),
    'admin', coalesce(jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth)) filter (where p.role = 'admin'), '[]')
  ) into subs
  from push_subscriptions s join profiles p on p.id = s.user_id;

  if tg_table_name = 'coupons' then
    select jsonb_build_object('name', name, 'grade', grade) into reward from rewards where id = rec ->> 'reward_id';
  end if;
  if tg_table_name = 'workout_moves' then
    select to_jsonb(p) into plan from plan_days p where p.date = (rec ->> 'from_date')::date;
  end if;
  if tg_table_name = 'workout_requests' then
    extra := not has_workout_on((rec ->> 'date')::date);
    select amount into points from point_ledger where request_id = (rec ->> 'id')::uuid limit 1;
  end if;

  perform net.http_post(
    url := cfg ->> 'push_url',
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-hook-secret', cfg ->> 'push_hook_secret'),
    body := jsonb_build_object(
      'table', tg_table_name,
      'type', tg_op,
      'record', rec,
      'old_record', case when tg_op in ('UPDATE', 'DELETE') then to_jsonb(old) end,
      'reward', reward,
      'plan', plan,
      'extra', extra,
      'points', points,
      'actor', (select role from profiles where id = auth.uid()),
      'subs', subs,
      'vapid', jsonb_build_object('public', cfg ->> 'vapid_public', 'private', cfg ->> 'vapid_private', 'subject', cfg ->> 'vapid_subject')
    )
  );
  return coalesce(new, old);
end $$;

select key, value from settings where key = 'extra_workout_points';
