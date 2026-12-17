// 세트별 체크를 day_checks.items(숫자 목록)에 저장하는 방법
// - 예전 방식: 동작 번호(0, 1, 2…) = 그 동작 3세트를 다 한 것
// - 새 방식: 100 + 동작번호×3 + 세트번호(0~2)
export const SETS = 3
const BASE = 100

export const setKey = (move: number, set: number) => BASE + move * SETS + set

export const isSetDone = (items: number[], move: number, set: number) => items.includes(setKey(move, set)) || items.includes(move)

export function setsDone(items: number[], moveCount: number) {
  let n = 0
  for (let m = 0; m < moveCount; m++) for (let s = 0; s < SETS; s++) if (isSetDone(items, m, s)) n++
  return n
}

/** 운동 순서: 한 동작을 3세트 다 하고 다음 동작으로 */
export function workoutSteps(moveCount: number) {
  const steps: { move: number; set: number }[] = []
  for (let m = 0; m < moveCount; m++) for (let s = 0; s < SETS; s++) steps.push({ move: m, set: s })
  return steps
}
