-- 업데이트 v11: 쉬는 시간이 바뀌어서 OX 퀴즈의 휴식 문제를 새 내용으로 고쳐요.
-- SQL Editor 에 통째로 붙여 넣고 Run. 여러 번 실행해도 괜찮아요.

update quiz
   set question = '같은 동작 세트 사이에는 20초만 쉰다',
       answer = true,
       explain = '세트 사이 20초, 다음 동작으로 넘어갈 때 30초 쉬어요.'
 where id = 18;

select 'ok' as result;
