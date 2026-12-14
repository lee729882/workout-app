-- 업데이트 v10: 12/20 부터 런닝머신을 걷기(6)·뛰기(8) 인터벌로 바꾼 내용을 DB 계획(plan_days)에도 넣어요.
-- 앱 화면은 코드에서 바로 바뀌고, 이건 밤 12시 운동 알림 문구용이에요.
-- SQL Editor 에 통째로 붙여 넣고 Run. 여러 번 실행해도 괜찮아요.

update plan_days set cardio = array['인터벌 28분 · 목표 심박 120~140', '① 준비: 걷기 5분', '② 걷기 2분 + 뛰기 1분 × 6번', '③ 정리: 걷기 5분', '속도: 걷기 6 · 뛰기 8'] where date = '2026-12-20';
update plan_days set cardio = array['걷기·뛰기 20분 · 걷기 6 · 뛰기 8', '걷기 2분 + 뛰기 1분 × 6번 → 걷기 2분'] where date = '2026-12-24';
update plan_days set cardio = array['인터벌 30분 · 목표 심박 120~140', '① 준비: 걷기 5분', '② 뛰기 1분 30초 + 걷기 1분 30초 × 7번', '③ 정리: 걷기 4분', '속도: 걷기 6 · 뛰기 8'] where date = '2026-12-25';
update plan_days set cardio = array['걷기·뛰기 20분 · 걷기 6 · 뛰기 8', '걷기 2분 + 뛰기 1분 × 6번 → 걷기 2분'] where date = '2026-12-28';
update plan_days set cardio = array['인터벌 30분 · 목표 심박 125~145', '① 준비: 걷기 5분', '② 뛰기 2분 + 걷기 1분 × 7번', '③ 정리: 걷기 4분', '속도: 걷기 6 · 뛰기 8'] where date = '2026-12-29';

select 'ok' as result;
