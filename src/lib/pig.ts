// 돼지 성장: 승인된 운동 횟수로 자라고, 많이 한 운동에 따라 몸이 달라져요.
// 쉬거나 못 해도 작아지지 않아요.
import type { DayPlan } from '../data/plan'
import type { WorkoutRequest } from './types'

/** 단계마다 필요한 승인 횟수 */
export const STAGES = [
  { name: '아기 돼지', from: 0 },
  { name: '어린이 돼지', from: 5 },
  { name: '청소년 돼지', from: 15 },
  { name: '헬스 돼지', from: 30 },
  { name: '전설의 돼지', from: 50 },
]
/** 팔·다리·심장 동그라미 하나에 필요한 횟수 (5개면 가득) */
const PER_DOT = 3

export type Build = 'n' | 'arm' | 'leg' | 'run'

export interface PigState {
  count: number
  /** 1 ~ 5 */
  stage: number
  name: string
  /** 다음 단계까지 0 ~ 1 (다 컸으면 1) */
  progress: number
  build: Build
  dots: { arm: number; leg: number; run: number }
}

export function pigOf(requests: WorkoutRequest[], planOn: (d: string) => DayPlan | undefined): PigState {
  const done = [...new Set(requests.filter((r) => r.status === 'approved').map((r) => r.date))]
  const n = { arm: 0, leg: 0, run: 0 }
  for (const d of done) {
    const k = planOn(d)?.kind
    if (k === 'upper' || k === 'upperWalk') n.arm++
    if (k === 'lower' || k === 'lowerWalk') n.leg++
    if (k === 'treadmill' || k === 'cardio' || k === 'upperWalk' || k === 'lowerWalk') n.run++
  }
  const count = done.length
  let i = 0
  while (i + 1 < STAGES.length && count >= STAGES[i + 1].from) i++
  const next = STAGES[i + 1]
  // 가장 많이 한 운동이 확실히 앞설 때만 몸에 티가 나요
  const top = (['arm', 'leg', 'run'] as const).filter((k) => n[k] === Math.max(n.arm, n.leg, n.run))
  const dot = (v: number) => (v ? Math.min(5, Math.max(1, Math.floor(v / PER_DOT))) : 0)
  return {
    count,
    stage: i + 1,
    name: STAGES[i].name,
    progress: next ? (count - STAGES[i].from) / (next.from - STAGES[i].from) : 1,
    build: i > 0 && top.length === 1 && n[top[0]] >= 3 ? top[0] : 'n',
    dots: { arm: dot(n.arm), leg: dot(n.leg), run: dot(n.run) },
  }
}
