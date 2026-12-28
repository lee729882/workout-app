// 하루 운동을 한 줄로: "하체 8개", "상체 6개, 걷고 뛰기 20분", "런닝머신 30분"
import { KIND_LABEL, isWorkout, type DayPlan } from '../data/plan'
import { movesFor, repsOf } from '../data/routines'

export function workoutTitle(plan: DayPlan) {
  const n = movesFor(plan).length
  if (plan.kind === 'upper' || plan.kind === 'upperWalk') return `상체 ${n}개${plan.kind === 'upperWalk' ? ', 걷고 뛰기 20분' : ''}`
  if (plan.kind === 'lower' || plan.kind === 'lowerWalk') return `하체 ${n}개${plan.kind === 'lowerWalk' ? ', 걷고 뛰기 20분' : ''}`
  if (!isWorkout(plan.kind)) return KIND_LABEL[plan.kind]
  const min = plan.cardio?.[0]?.match(/(\d+)분/)?.[1]
  return `${KIND_LABEL[plan.kind]}${min ? ` ${min}분` : ''}`
}

export function workoutMeta(plan: DayPlan) {
  const where = plan.place === 'parents' ? '본가에서' : plan.place === 'home' ? '집에서' : ''
  const mins = plan.kind === 'upperWalk' || plan.kind === 'lowerWalk' ? 40 : 30
  return [movesFor(plan).length > 0 && `${repsOf(plan)}회씩 3세트`, `${where} ${mins}분쯤`.trim()].filter(Boolean).join(' · ')
}

export interface Leg { run: boolean; min: number }

/** 런닝머신 설명 글에서 걷기·뛰기 순서를 뽑아요 (막대그림용). 못 읽으면 빈 목록 */
export function legsOf(lines: string[] = []): Leg[] {
  const legs: Leg[] = []
  const mins = (a?: string, b?: string) => Number(a ?? 0) + Number(b ?? 0) / 60
  for (const line of lines) {
    const loop = line.match(/(걷기|뛰기) (?:(\d+)분)? ?(?:(\d+)초)? ?\+ (걷기|뛰기) (?:(\d+)분)? ?(?:(\d+)초)? ?× (\d+)번(?: → 걷기 (\d+)분)?/)
    if (loop) {
      for (let i = 0; i < Number(loop[7]); i++) {
        legs.push({ run: loop[1] === '뛰기', min: mins(loop[2], loop[3]) }, { run: loop[4] === '뛰기', min: mins(loop[5], loop[6]) })
      }
      if (loop[8]) legs.push({ run: false, min: Number(loop[8]) })
      continue
    }
    const warm = line.match(/(?:준비|정리): 걷기 (\d+)분/)
    if (warm) legs.push({ run: false, min: Number(warm[1]) })
  }
  return legs.some((l) => l.run) ? legs : []
}
