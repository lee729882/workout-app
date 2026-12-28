export type Grade = 'common' | 'rare' | 'legend'

export interface Reward {
  id: string
  name: string
  desc: string
  grade: Grade
  /** 뽑힐 가중치. 실제 확률 = weight ÷ 전체 합계 */
  weight: number
  /** 쿠폰 왼쪽에 크게 적히는 말 */
  stub: string
  /** 꽝: 쿠폰 대신 포인트를 돌려줌 */
  refund?: number
  /** false 면 상점에서 뺀 상품 (이미 받은 쿠폰 표시용으로만 남아요) */
  active?: boolean
}

export const BOX_PRICE = 30
/** 이 횟수째에는 레어 이상 확정 */
export const PITY = 10
export const POINTS_PER_WORKOUT = 10
/** 운동이 없는 날 추가로 운동하면 */
export const EXTRA_POINTS = 30
export const WEEKLY_BONUS = 10
export const WEEKLY_GOAL = 3

// 기본값. 클라우드 모드에서는 Supabase rewards 표(관리자가 수정)를 읽어요.
// supabase/update-v7.sql 과 같은 구성
export const REWARDS: Reward[] = [
  { id: 'miss', name: '꽝', desc: '10P 돌려받기', grade: 'common', weight: 50, stub: '꽝', refund: 10 },
  { id: 'game30', name: '게임하기권 30분', desc: '눈치 안 보고 게임 30분', grade: 'common', weight: 25, stub: '게임 30m' },
  { id: 'stream30', name: '방송하기권 30분', desc: '하고 싶은 날 방송 30분', grade: 'common', weight: 25, stub: '방송 30m' },
  { id: 'course', name: '데이트 코스 짜오기권', desc: '상대가 하루 데이트 코스를 다 짜와요', grade: 'rare', weight: 15, stub: '코스' },
  { id: 'food', name: '먹고 싶은 맛집 가기권', desc: '가고 싶던 맛집에 같이 가요', grade: 'rare', weight: 15, stub: '맛집' },
  { id: 'letter', name: '손편지 받기권', desc: '정성 가득 손편지 한 통', grade: 'rare', weight: 15, stub: '편지' },
  { id: 'date', name: '연차 데이트권', desc: '원하는 날 연차 쓰고 하루 종일 데이트', grade: 'legend', weight: 4, stub: '데이트' },
  { id: 'trip', name: '1박 여행 계획권', desc: '같이 갈 1박 여행을 계획해요', grade: 'legend', weight: 2, stub: '여행' },
  { id: 'wish', name: '소원권', desc: '신님이 들어줄 수 있는 소원 하나', grade: 'legend', weight: 1, stub: '소원' },
  // 상점에서 뺀 상품 (예전에 받은 쿠폰 표시용)
  { id: 'game120', name: '게임하기권 2시간', desc: '눈치 안 보고 게임 2시간', grade: 'rare', weight: 0, stub: '게임 2h', active: false },
  { id: 'stream', name: '방송하기권 2시간', desc: '하고 싶은 날 방송 2시간', grade: 'rare', weight: 0, stub: '방송 2h', active: false },
]

export const isActive = (r: Reward) => r.active !== false

export const REWARD_BY_ID: Record<string, Reward> = Object.fromEntries(REWARDS.map((r) => [r.id, r]))

export const GRADE_LABEL: Record<Grade, string> = { common: '일반', rare: '레어', legend: '전설' }
/** 위에 흰 글씨를 올리는 진한 색 */
export const GRADE_COLOR: Record<Grade, string> = { common: '#5B6965', rare: '#3F63B8', legend: '#8A5A00' }

const total = (list: Reward[]) => list.reduce((s, r) => s + r.weight, 0)

/** 실제 확률(%)을 소수 한 자리로 */
export function percent(weight: number, list: Reward[]) {
  const t = total(list)
  return t ? Math.round((weight / t) * 1000) / 10 : 0
}

export function gradeOdds(grade: Grade, list: Reward[]) {
  return percent(total(list.filter((r) => r.grade === grade)), list)
}

/** pity = 지금까지 레어 이상 없이 연 횟수 */
export function roll(pity: number, list: Reward[] = REWARDS, rand = Math.random): Reward {
  const guaranteed = pity + 1 >= PITY
  const live = list.filter((r) => isActive(r) && r.weight > 0)
  const pool = guaranteed && live.some((r) => r.grade !== 'common') ? live.filter((r) => r.grade !== 'common') : live
  let x = rand() * total(pool)
  for (const r of pool) {
    x -= r.weight
    if (x < 0) return r
  }
  return pool[pool.length - 1]
}
