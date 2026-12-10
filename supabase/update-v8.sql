-- 업데이트 v8: 출석 도장판 + 하루 1번 미니 게임 + 무료 박스·할인권
-- SQL Editor 에 통째로 붙여 넣고 Run. 여러 번 실행해도 괜찮아요. (v6, v7 다음에 실행)

-- ───────── 표 ─────────
create table if not exists attendance (
  date date not null,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  pass boolean not null default false,          -- 깜빡 면제권으로 채운 날
  at timestamptz not null default now(),
  primary key (date, user_id)
);

create table if not exists user_streak (
  id int primary key default 1 check (id = 1),
  count int not null default 0,                 -- 연속 출석 일수 (운동러)
  last date,
  pass_month text                               -- 면제권을 쓴 달 'YYYY-MM'
);
insert into user_streak (id) values (1) on conflict do nothing;

create table if not exists game_config (
  game text primary key,                        -- scratch, wheel, card, ox
  prizes jsonb not null                         -- [{label, points, weight, kind}]
);

create table if not exists game_plays (
  date date primary key,                        -- 하루 1번
  game text not null,
  label text not null,
  points int not null,
  detail jsonb,
  at timestamptz not null default now()
);

create table if not exists quiz (
  id int primary key,
  topic text not null,
  question text not null,
  answer boolean not null,
  explain text not null
);

-- ───────── 기본값 ─────────
-- @@DATA START@@
-- (자동 생성: scripts/make-daily-sql.mjs)
insert into settings (key, value) values
  ('attend_points', 2),
  ('both_attend_bonus', 1),
  ('streak_goal', 7),
  ('box_discount', 10),
  ('free_box_count', 0),
  ('box_discount_count', 0)
on conflict (key) do nothing;

insert into game_config (game, prizes) values
  ('scratch', '[{"label":"1P","points":1,"weight":40},{"label":"3P","points":3,"weight":35},{"label":"5P","points":5,"weight":20},{"label":"20P","points":20,"weight":5}]'::jsonb),
  ('wheel', '[{"label":"10P","points":10,"weight":1},{"label":"1P","points":1,"weight":1},{"label":"3P","points":3,"weight":1},{"label":"1P","points":1,"weight":1},{"label":"5P","points":5,"weight":1},{"label":"2P","points":2,"weight":1},{"label":"할인권","points":0,"weight":1,"kind":"discount"},{"label":"2P","points":2,"weight":1}]'::jsonb),
  ('card', '[{"label":"꽝","points":0,"weight":1},{"label":"2P","points":2,"weight":1},{"label":"5P","points":5,"weight":1}]'::jsonb),
  ('ox', '[{"label":"정답","points":3,"weight":1},{"label":"오답","points":1,"weight":1}]'::jsonb)
on conflict (game) do nothing;

delete from quiz;
insert into quiz (id, topic, question, answer, explain) values
  (1, '🦵 스쿼트', '앉을 때 무릎은 발끝 방향으로 향해야 한다', true, '무릎이 안쪽으로 모이면 다치기 쉬워요. 발끝과 같은 방향으로!'),
  (2, '🦵 스쿼트', '무게 중심은 발가락 쪽에 두는 게 좋다', false, '무게는 뒤꿈치에! 의자에 앉듯 엉덩이를 뒤로 빼요.'),
  (3, '💪 아령 컬', '반동을 써서 빠르게 올려야 효과가 크다', false, '팔꿈치를 옆구리에 붙이고 반동 없이 올려요.'),
  (4, '💪 아령 컬', '내릴 때는 3초 동안 천천히 내린다', true, '천천히 내릴 때 팔뚝에 더 힘이 들어가요.'),
  (5, '💪 숄더 프레스', '허리를 뒤로 젖히면서 밀어 올린다', false, '배에 힘을 줘서 허리가 젖혀지지 않게 해요.'),
  (6, '💪 아령 로우', '등을 둥글게 말고 당긴다', false, '등은 곧게 펴고, 상체를 45도 숙여요.'),
  (7, '💪 아령 로우', '당길 때 날개뼈를 모은다', true, '아령을 배꼽 쪽으로 당기며 날개뼈를 꼭 모아요.'),
  (8, '💪 킥백', '팔꿈치는 옆구리 높이에 고정한다', true, '팔꿈치는 고정하고 팔만 뒤로 쭉 펴요.'),
  (9, '🍑 글루트 브릿지', '올라갔을 때 허리를 최대한 꺾어야 한다', false, '허리는 과하게 꺾지 말고, 엉덩이를 1초 조여요.'),
  (10, '🍑 글루트 브릿지', '뒤꿈치로 바닥을 밀어서 올라간다', true, '뒤꿈치로 밀어야 엉덩이에 힘이 들어가요.'),
  (11, '🦵 뒤로 런지', '양 무릎이 90도가 될 때까지 내려간다', true, '힘들면 의자나 벽을 잡아도 괜찮아요.'),
  (12, '🐶 버드독', '같은 쪽 팔과 다리를 함께 뻗는다', false, '반대쪽 팔과 다리를 뻗어요. 오른팔이면 왼다리!'),
  (13, '🐶 버드독', '뻗은 자세에서 2초 버틴다', true, '허리가 흔들리지 않게 천천히 2초 버텨요.'),
  (14, '💪 무릎 푸쉬업', '머리부터 무릎까지 일직선을 유지한다', true, '엉덩이가 들리거나 처지지 않게 일직선으로!'),
  (15, '💪 레터럴 레이즈', '아령은 어깨보다 높이 들어야 한다', false, '어깨 높이까지만! 어깨가 으쓱 올라가지 않게.'),
  (16, '🦵 스모 스쿼트', '발은 어깨보다 좁게 모은다', false, '발은 어깨보다 넓게, 발끝은 바깥으로 벌려요.'),
  (17, '🏃 런닝머신', '말은 할 수 있는데 노래는 힘든 정도가 적당하다', true, '그 정도가 딱 좋은 걷기·달리기 속도예요.'),
  (18, '⏱ 휴식', '세트 사이에는 1분 쉰다', true, '동작 사이 30초, 세트 사이 1분 쉬어요.');
-- @@DATA END@@

-- ───────── 권한 ─────────
alter table attendance enable row level security;
alter table user_streak enable row level security;
alter table game_config enable row level security;
alter table game_plays enable row level security;
alter table quiz enable row level security;           -- 정답이 보이면 안 되니 읽기 정책 없음

drop policy if exists "members read" on attendance;
create policy "members read" on attendance for select using (is_member());
drop policy if exists "members read" on user_streak;
create policy "members read" on user_streak for select using (is_member());
drop policy if exists "members read" on game_config;
create policy "members read" on game_config for select using (is_member());
drop policy if exists "admin edits" on game_config;
create policy "admin edits" on game_config for update using (my_role() = 'admin') with check (my_role() = 'admin');
drop policy if exists "members read" on game_plays;
create policy "members read" on game_plays for select using (is_member());
-- 관리자는 출석·게임 숫자를 바꿀 수 있어요
drop policy if exists "admin edits daily" on settings;
create policy "admin edits daily" on settings for update
  using (my_role() = 'admin' and key in ('attend_points', 'both_attend_bonus', 'streak_goal', 'box_discount'))
  with check (my_role() = 'admin' and key in ('attend_points', 'both_attend_bonus', 'streak_goal', 'box_discount'));

grant select on attendance, user_streak, game_config, game_plays to authenticated;
grant update on game_config, settings to authenticated;
revoke all on quiz from anon, authenticated;

do $$ begin
  alter publication supabase_realtime add table attendance, user_streak, game_plays, game_config;
exception when duplicate_object then null; end $$;

-- ───────── 출석 ─────────
create or replace function check_in() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  today date := (now() at time zone 'Asia/Seoul')::date;
  me text := my_role();
  s user_streak;
  before int;
  goal int := greatest((select value from settings where key = 'streak_goal'), 1);
  pts int := 0;
  bonus int := (select value from settings where key = 'both_attend_bonus');
  both_in boolean;
  free boolean := false;
  pass_used boolean := false;
begin
  if me is null then raise exception '로그인이 필요해요'; end if;
  perform pg_advisory_xact_lock(7298823);
  if exists (select 1 from attendance where date = today and user_id = auth.uid()) then
    return jsonb_build_object('already', true);
  end if;
  insert into attendance (date, user_id) values (today, auth.uid());

  both_in := exists (
    select 1 from attendance a join profiles p on p.id = a.user_id
     where a.date = today and not a.pass and p.role = case when me = 'user' then 'admin' else 'user' end
  );

  if me = 'user' then
    pts := (select value from settings where key = 'attend_points');
    insert into point_ledger (amount, reason) values (pts, '출석 ' || to_char(today, 'FMMM/FMDD'));

    select * into s from user_streak where id = 1 for update;
    before := s.count;
    if s.last = today - 1 then
      s.count := s.count + 1;
    elsif s.last = today - 2 and coalesce(s.pass_month, '') <> to_char(today, 'YYYY-MM') then
      -- 하루 빠졌는데 이번 달 면제권이 남아 있으면 그날을 채우고 이어가요
      insert into attendance (date, user_id, pass) values (today - 1, auth.uid(), true) on conflict do nothing;
      s.count := s.count + 2;
      s.pass_month := to_char(today, 'YYYY-MM');
      pass_used := true;
    else
      s.count := 1;
      before := 0;
    end if;
    if s.count / goal > before / goal then
      update settings set value = value + 1 where key = 'free_box_count';
      free := true;
    end if;
    update user_streak set count = s.count, last = today, pass_month = s.pass_month where id = 1;
  end if;

  if both_in and bonus > 0 then
    insert into point_ledger (amount, reason) values (bonus, '둘 다 출석 ' || to_char(today, 'FMMM/FMDD'));
    if me = 'user' then pts := pts + bonus; end if;
  end if;

  return jsonb_build_object('already', false, 'points', pts, 'both', both_in, 'streak', coalesce(s.count, 0), 'free_box', free, 'pass_used', pass_used);
end $$;

-- ───────── 오늘의 게임 ─────────
create or replace function today_quiz() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('topic', q.topic, 'question', q.question)
    from quiz q
   order by q.id
  offset abs((now() at time zone 'Asia/Seoul')::date - date '2026-01-01') % greatest((select count(*) from quiz), 1)
   limit 1
$$;

create or replace function play_game(p_game text, p_choice text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  today date := (now() at time zone 'Asia/Seoul')::date;
  prizes jsonb;
  pick jsonb;
  idx int := 0;
  total numeric;
  x numeric;
  q quiz;
  ok boolean;
  pts int;
  detail jsonb := '{}';
begin
  if my_role() is distinct from 'user' then raise exception '운동러만 할 수 있어요'; end if;
  perform pg_advisory_xact_lock(7298822);
  if exists (select 1 from game_plays where date = today) then raise exception '오늘 게임은 이미 했어요'; end if;
  select g.prizes into prizes from game_config g where g.game = p_game;
  if prizes is null then raise exception '없는 게임이에요'; end if;

  if p_game = 'ox' then
    select * into q from quiz order by id
     offset abs(today - date '2026-01-01') % greatest((select count(*) from quiz), 1) limit 1;
    ok := (p_choice = 'O') = q.answer;
    pick := prizes -> (case when ok then 0 else 1 end);
    detail := jsonb_build_object('correct', ok, 'answer', case when q.answer then 'O' else 'X' end, 'explain', q.explain);
  else
    select sum((p ->> 'weight')::numeric) into total from jsonb_array_elements(prizes) p;
    x := random() * total;
    for i in 0 .. jsonb_array_length(prizes) - 1 loop
      idx := i;
      x := x - (prizes -> i ->> 'weight')::numeric;
      exit when x < 0;
    end loop;
    pick := prizes -> idx;
    detail := jsonb_build_object('index', idx);
  end if;

  pts := coalesce((pick ->> 'points')::int, 0);
  if pts > 0 then
    insert into point_ledger (amount, reason) values (pts, '오늘의 게임 ' || (pick ->> 'label'));
  end if;
  if pick ->> 'kind' = 'discount' then
    update settings set value = value + 1 where key = 'box_discount_count';
  end if;
  insert into game_plays (date, game, label, points, detail) values (today, p_game, pick ->> 'label', pts, detail);
  return jsonb_build_object('label', pick ->> 'label', 'points', pts, 'kind', pick ->> 'kind') || detail;
end $$;

-- ───────── 랜덤박스: 무료 박스·할인권 ─────────
drop function if exists open_box();
create or replace function open_box(use_free boolean default false)
returns rewards language plpgsql security definer set search_path = public as $$
declare
  price int;
  lim int;
  cnt int;
  bal int;
  discounted boolean := false;
  guaranteed boolean;
  total int;
  x double precision;
  r rewards;
begin
  if my_role() is distinct from 'user' then raise exception '운동러만 열 수 있어요'; end if;
  perform pg_advisory_xact_lock(7298821);

  select value into price from settings where key = 'box_price';
  select value into lim from settings where key = 'pity_limit';
  select value into cnt from settings where key = 'pity_count';
  select coalesce(sum(amount), 0) into bal from point_ledger;

  if use_free then
    if coalesce((select value from settings where key = 'free_box_count'), 0) < 1 then raise exception '무료 박스가 없어요'; end if;
    update settings set value = value - 1 where key = 'free_box_count';
    price := 0;
  elsif coalesce((select value from settings where key = 'box_discount_count'), 0) > 0 then
    price := greatest(price - coalesce((select value from settings where key = 'box_discount'), 0), 0);
    discounted := true;
  end if;
  if bal < price then raise exception '포인트가 모자라요'; end if;
  if discounted then update settings set value = value - 1 where key = 'box_discount_count'; end if;

  guaranteed := cnt + 1 >= lim;
  select sum(weight) into total from rewards where active and (not guaranteed or grade <> 'common');
  x := random() * total;
  for r in select * from rewards where active and (not guaranteed or grade <> 'common') order by weight desc, id loop
    x := x - r.weight;
    exit when x < 0;
  end loop;

  if price > 0 then
    insert into point_ledger (amount, reason) values (-price, case when discounted then '랜덤박스 열기 (할인권)' else '랜덤박스 열기' end);
  end if;
  if r.refund is not null then
    insert into point_ledger (amount, reason) values (r.refund, '꽝! 포인트 돌려받기');
  else
    insert into coupons (reward_id) values (r.id);
  end if;
  update settings set value = case when r.grade = 'common' then cnt + 1 else 0 end where key = 'pity_count';
  return r;
end $$;

revoke execute on function check_in, today_quiz, play_game, open_box from anon, public;
grant execute on function check_in, today_quiz, play_game, open_box to authenticated;

-- ───────── 알림: 출석·게임 포인트는 알림을 보내지 않아요 ─────────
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
  if tg_table_name = 'point_ledger' and (rec ->> 'reason') ~ '^(출석|둘 다 출석|오늘의 게임)' then
    return coalesce(new, old);
  end if;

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

select 'ok' as result, (select count(*) from quiz) as quiz_count, (select count(*) from game_config) as games;
