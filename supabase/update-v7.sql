-- 업데이트 v7: 연인 쿠폰으로 상품 개편 + 관리자 쿠폰 선물
-- SQL Editor 에 통째로 붙여 넣고 Run. 여러 번 실행해도 괜찮아요.
-- (update-v6.sql 을 아직 안 했다면 그것부터 실행해 주세요)

-- 2시간권은 상점에서 빼요. 이미 받은 쿠폰은 그대로 남아요.
update rewards set active = false where id in ('game120', 'stream');

insert into rewards (id, name, description, grade, weight, stub, refund) values
  ('miss',     '꽝',                  '10P 돌려받기',                          'common', 50, '꽝',      10),
  ('game30',   '게임하기권 30분',      '눈치 안 보고 게임 30분',                 'common', 25, '게임 30m', null),
  ('stream30', '방송하기권 30분',      '하고 싶은 날 방송 30분',                 'common', 25, '방송 30m', null),
  ('course',   '데이트 코스 짜오기권', '상대가 하루 데이트 코스를 다 짜와요',     'rare',   15, '코스',    null),
  ('food',     '먹고 싶은 맛집 가기권', '가고 싶던 맛집에 같이 가요',             'rare',   15, '맛집',    null),
  ('letter',   '손편지 받기권',        '정성 가득 손편지 한 통',                 'rare',   15, '편지',    null),
  ('date',     '연차 데이트권',        '원하는 날 연차 쓰고 하루 종일 데이트',     'legend',  4, '데이트',  null),
  ('trip',     '1박 여행 계획권',      '같이 갈 1박 여행을 계획해요',             'legend',  2, '여행',    null),
  ('wish',     '소원권',              '관리자가 들어줄 수 있는 소원 하나',        'legend',  1, '소원',    null)
on conflict (id) do update set
  name = excluded.name, description = excluded.description, grade = excluded.grade,
  weight = excluded.weight, stub = excluded.stub, refund = excluded.refund, active = true;

-- 관리자: 박스 없이 쿠폰 바로 선물하기
create or replace function gift_coupon(rid text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if my_role() is distinct from 'admin' then raise exception '관리자만 할 수 있어요'; end if;
  if not exists (select 1 from rewards where id = rid and refund is null) then raise exception '선물할 수 없는 상품이에요'; end if;
  insert into coupons (reward_id) values (rid);
end $$;
revoke execute on function gift_coupon from anon, public;
grant execute on function gift_coupon to authenticated;

-- 확인: 상점에 나오는 상품과 실제 확률
select grade, name, weight, round(weight * 100.0 / sum(weight) over (), 1) as "확률(%)"
  from rewards where active order by weight desc;
