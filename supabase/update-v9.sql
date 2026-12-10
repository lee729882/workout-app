-- 업데이트 v9: 관리자가 오늘의 게임을 "한 번 더" 할 수 있게 초기화
-- 한 번 줄 때마다 딱 1번 더 할 수 있어요. 그 1번을 다 하기 전에는 또 줄 수 없어요.
-- SQL Editor 에 통째로 붙여 넣고 Run. 여러 번 실행해도 괜찮아요. (v8 다음)

-- 하루에 여러 판 기록할 수 있게 (지금까지 기록은 그대로)
alter table game_plays drop constraint if exists game_plays_pkey;
alter table game_plays add column if not exists id bigserial;
do $$ begin
  alter table game_plays add primary key (id);
exception when invalid_table_definition or duplicate_object then null; end $$;
create index if not exists game_plays_date on game_plays (date);

-- 날짜별로 관리자가 준 "한 번 더" 횟수
create table if not exists game_resets (
  date date primary key,
  count int not null default 0
);
alter table game_resets enable row level security;
drop policy if exists "members read" on game_resets;
create policy "members read" on game_resets for select using (is_member());
grant select on game_resets to authenticated;
do $$ begin
  alter publication supabase_realtime add table game_resets;
exception when duplicate_object then null; end $$;

-- 관리자: 한 번 더 주기
create or replace function reset_game() returns void
language plpgsql security definer set search_path = public as $$
declare
  today date := (now() at time zone 'Asia/Seoul')::date;
  played int := (select count(*) from game_plays where date = today);
  allowed int := 1 + coalesce((select count from game_resets where date = today), 0);
begin
  if my_role() is distinct from 'admin' then raise exception '관리자만 할 수 있어요'; end if;
  if played < allowed then raise exception '운동러가 아직 오늘 게임을 다 안 했어요'; end if;
  insert into game_resets (date, count) values (today, 1)
  on conflict (date) do update set count = game_resets.count + 1;
end $$;

-- 오늘의 문제: 판마다 다른 문제가 나와요
create or replace function today_quiz() returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('topic', q.topic, 'question', q.question)
    from quiz q
   order by q.id
  offset (abs((now() at time zone 'Asia/Seoul')::date - date '2026-01-01')
          + (select count(*) from game_plays where date = (now() at time zone 'Asia/Seoul')::date))
         % greatest((select count(*) from quiz), 1)
   limit 1
$$;

create or replace function play_game(p_game text, p_choice text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  today date := (now() at time zone 'Asia/Seoul')::date;
  played int;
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
  played := (select count(*) from game_plays where date = today);
  if played >= 1 + coalesce((select count from game_resets where date = today), 0) then
    raise exception '오늘 게임은 이미 했어요';
  end if;
  select g.prizes into prizes from game_config g where g.game = p_game;
  if prizes is null then raise exception '없는 게임이에요'; end if;

  if p_game = 'ox' then
    select * into q from quiz order by id
     offset (abs(today - date '2026-01-01') + played) % greatest((select count(*) from quiz), 1) limit 1;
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

revoke execute on function reset_game, today_quiz, play_game from anon, public;
grant execute on function reset_game, today_quiz, play_game to authenticated;

select 'ok' as result;
