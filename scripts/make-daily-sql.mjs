// src/data/daily.ts 의 게임 상품표·OX 문제를 SQL 로 만들어 supabase/update-v8.sql 의 데이터 부분을 채워요.
// 실행: npx esbuild scripts/make-daily-sql.mjs --bundle --platform=node --format=esm --outfile=<임시파일> && node <임시파일>
import { readFileSync, writeFileSync } from 'node:fs'
import { DEFAULT_DAILY, DEFAULT_GAMES, QUIZ } from '../src/data/daily.ts'

const q = (s) => `'${String(s).replace(/'/g, "''")}'`
const path = 'supabase/update-v8.sql'

const data = [
  '-- (자동 생성: scripts/make-daily-sql.mjs)',
  'insert into settings (key, value) values',
  Object.entries(DEFAULT_DAILY).map(([k, v]) => `  (${q(k)}, ${v})`).join(',\n') + ',',
  "  ('free_box_count', 0),\n  ('box_discount_count', 0)",
  'on conflict (key) do nothing;',
  '',
  'insert into game_config (game, prizes) values',
  Object.entries(DEFAULT_GAMES).map(([g, p]) => `  (${q(g)}, ${q(JSON.stringify(p))}::jsonb)`).join(',\n'),
  'on conflict (game) do nothing;',
  '',
  'delete from quiz;',
  'insert into quiz (id, topic, question, answer, explain) values',
  QUIZ.map((x, i) => `  (${i + 1}, ${q(x.topic)}, ${q(x.question)}, ${x.answer}, ${q(x.explain)})`).join(',\n') + ';',
].join('\n')

const sql = readFileSync(path, 'utf8').replace(/-- @@DATA START@@[\s\S]*-- @@DATA END@@/, `-- @@DATA START@@\n${data}\n-- @@DATA END@@`)
writeFileSync(path, sql)
console.log('done')
