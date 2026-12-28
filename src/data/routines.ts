import type { DayPlan } from './plan'

export interface Move {
  name: string
  weight: string
  tip: string
  /** 유튜브 검색어 (다른 영상을 더 찾아볼 때) */
  video: string
  /** 앱 안에서 바로 재생할 유튜브 영상 번호 */
  yt?: string
  /** 영상에서 동작을 보여주는 구간(초). 인트로·설명을 빼고 여기만 반복해요 */
  clip?: [number, number]
  bothSides?: boolean
  /** 횟수 대신 시간(초) 동안 하는 동작 (심박 올리는 동작) */
  secs?: number
}

export const UPPER: Move[] = [
  { name: '아령 숄더 프레스', yt: 'OMCJoZfKhxM', clip: [60, 82], weight: '1kg', tip: '서서 아령을 귀 옆에 두고 머리 위로 밀어 올린 뒤 천천히 내리기. 배에 힘을 줘서 허리가 젖혀지지 않게.', video: '덤벨 숄더프레스 자세 초보' },
  { name: '아령 로우', yt: '4wdhQf4oIy0', clip: [8, 43], weight: '2kg', tip: '무릎을 살짝 굽히고 엉덩이를 뒤로 빼서 상체를 45도 숙이기. 등을 편 채 아령을 배꼽 쪽으로 당기며 날개뼈 모으기.', video: '덤벨 벤트오버 로우 자세 초보' },
  { name: '아령 컬', weight: '2kg', tip: '팔꿈치를 옆구리에 붙이고 반동 없이 들어 올린 뒤 3초 동안 천천히 내리기.', video: '덤벨 컬 자세 초보' },
  { name: '머리 위로 팔 펴기', yt: 'S16elxfEYT8', clip: [65, 77], weight: '2kg 1개', tip: '아령 하나를 두 손으로 잡고 머리 위로. 팔꿈치는 귀 옆에 고정하고 머리 뒤로 내렸다 펴기. 의자에 앉아서 해도 OK.', video: '덤벨 오버헤드 트라이셉스 익스텐션 자세' },
  { name: '킥백', yt: 'QZJm8inorIo', clip: [7, 47], weight: '1kg', tip: '상체를 숙이고 팔꿈치를 옆구리 높이에 고정. 팔만 뒤로 쭉 펴고 1초 멈췄다 돌아오기.', video: '덤벨 킥백 자세 초보', bothSides: true },
]

export const LOWER: Move[] = [
  { name: '스쿼트', weight: '맨몸', tip: '발은 어깨너비, 발끝은 살짝 바깥. 의자에 앉듯 엉덩이를 뒤로 빼고, 무릎은 발끝 방향으로. 무게는 뒤꿈치에.', video: '맨몸 스쿼트 자세 초보 여자' },
  { name: '글루트 브릿지', weight: '맨몸', tip: '누워서 무릎 세우기. 뒤꿈치로 바닥을 밀어 엉덩이를 올리고, 위에서 1초 조이기. 허리를 과하게 꺾지 않기.', video: '글루트 브릿지 자세' },
  { name: '뒤로 런지', yt: 'oKrnWVfBsrg', clip: [8, 42], weight: '맨몸', tip: '한 발을 뒤로 크게 빼고 양 무릎이 90도가 될 때까지 내려갔다가 앞발로 밀고 돌아오기. 의자나 벽을 잡아도 OK.', video: '리버스 런지 자세 초보', bothSides: true },
  { name: '버드독', weight: '맨몸', tip: '네발 자세에서 반대쪽 팔과 다리를 쭉 뻗고 2초 버티기. 허리가 흔들리지 않게 천천히.', video: '버드독 운동 자세', bothSides: true },
]

// 근력만 하는 날(집)에 더하는 동작. 걷기와 같이 하는 날은 이미 40분이라 더하지 않아요.
// 체크는 동작 순서(번호)로 저장되니, 새 동작은 항상 맨 뒤에 붙여요.
export const UPPER_EXTRA: Move[] = [
  { name: '무릎 대고 푸쉬업', yt: 'z1QW9bd1Deg', clip: [42, 89], weight: '맨몸', tip: '무릎을 매트에 대고 손은 어깨보다 살짝 넓게. 머리부터 무릎까지 일직선을 유지하며 가슴을 내렸다 밀기. 힘들면 벽에 손을 대고 해도 OK.', video: '무릎 푸쉬업 자세 초보 여자' },
  { name: '사이드 레터럴 레이즈', weight: '1kg', tip: '팔꿈치를 살짝 굽히고 아령을 옆으로 어깨 높이까지만 들기. 어깨가 으쓱 올라가지 않게, 천천히 내리기.', video: '덤벨 사이드 레터럴 레이즈 자세 초보' },
]

export const LOWER_EXTRA: Move[] = [
  { name: '스모 스쿼트', yt: 'gWNlAKFOWvw', clip: [6, 48], weight: '맨몸', tip: '발을 어깨보다 넓게, 발끝은 바깥으로. 상체를 세운 채 무릎을 발끝 방향으로 벌리며 앉았다 일어나기.', video: '스모 스쿼트 자세 초보' },
  { name: '옆으로 누워 다리 들기', weight: '맨몸', tip: '옆으로 누워 골반을 세우고, 위쪽 다리를 천천히 들었다 내리기. 발끝은 정면, 몸이 뒤로 넘어가지 않게.', video: '사이드 레그레이즈 자세 초보', bothSides: true },
]

/** 이 날짜부터 동작을 늘려요 (그 전 기록은 그대로) */
export const EXTRA_FROM = '2026-11-26'

// 평균 심박이 100~110 이라 너무 가벼웠어요. 이 날짜부터는 강도를 올려요.
// - 온몸을 쓰는 동작(스쿼트 투 프레스, 고블릿 스쿼트)과 30초 심박 동작을 섞고
// - 한 동작 3세트를 이어서 하고, 세트 사이 20초 / 다음 동작으로 넘어갈 때 30초만 쉬어요
// 목표: 운동하는 동안 평균 심박 120~140
export const HARD_FROM = '2026-12-15'

const byName = (list: Move[], name: string) => list.find((m) => m.name === name)!

export const UPPER_HARD: Move[] = [
  { name: '스쿼트 투 프레스', yt: '42j0FiNOk7s', clip: [0, 6.7], weight: '2kg 양손', tip: '아령을 어깨 앞에 들고 스쿼트로 앉았다가, 일어나는 힘으로 머리 위까지 쭉 밀어 올리기. 앉기와 밀기를 한 동작처럼 이어서. 온몸을 써서 심박이 확 올라가요.', video: '덤벨 스러스터 자세 초보' },
  byName(UPPER, '아령 로우'),
  byName(UPPER_EXTRA, '무릎 대고 푸쉬업'),
  { name: '마운틴 클라이머', yt: 'FscNBbxpu58', clip: [124, 165], weight: '맨몸', secs: 30, tip: '팔을 펴고 엎드려 버티는 자세에서 무릎을 가슴 쪽으로 번갈아 빠르게 당기기. 엉덩이가 들리지 않게. 힘들면 천천히 걷듯이 해도 멈추지만 않으면 OK.', video: '마운틴 클라이머 자세 초보' },
  byName(UPPER, '머리 위로 팔 펴기'),
  byName(UPPER, '아령 숄더 프레스'),
  byName(UPPER, '킥백'),
  { name: '제자리 무릎 올리기', yt: 'javzqy30tKk', clip: [1, 43], weight: '맨몸', secs: 30, tip: '제자리에서 무릎을 배꼽 높이까지 번갈아 빠르게 올리고 팔도 힘차게 흔들기. 뛰지 않으니 층간소음 걱정 없어요.', video: '하이니즈 저충격 홈트' },
]

export const LOWER_HARD: Move[] = [
  { name: '고블릿 스쿼트', yt: 'lI6Z6VIhOR4', clip: [118, 139], weight: '2kg 1개', tip: '아령 하나를 가슴 앞에 세로로 들고 스쿼트. 팔꿈치가 무릎 안쪽을 스치도록 깊게 앉고, 뒤꿈치로 밀고 일어나기.', video: '고블릿 스쿼트 자세 초보' },
  { ...byName(LOWER, '뒤로 런지'), weight: '2kg 양손' },
  { name: '스케이터', yt: 'c2sZtl6pUYE', clip: [1, 25], weight: '맨몸', secs: 30, tip: '옆으로 크게 한 발씩 옮기며 스케이트 타듯 좌우로. 뒷발은 바닥에 살짝 대기만. 소음이 걱정되면 점프 없이 큰 사이드 스텝으로.', video: '스케이터 운동 저충격' },
  { name: '한 발 글루트 브릿지', yt: 'H_6RKjurkAw', clip: [6, 42], weight: '맨몸', bothSides: true, tip: '누워서 한쪽 다리는 쭉 펴서 들고, 바닥에 둔 발 뒤꿈치로 밀어 엉덩이 올리기. 위에서 1초 조이고 골반이 기울지 않게.', video: '싱글 레그 글루트 브릿지 자세' },
  { ...byName(LOWER_EXTRA, '스모 스쿼트'), weight: '2kg 1개' },
  byName(UPPER_HARD, '마운틴 클라이머'),
  { name: '사이드 런지', yt: 'GFiKfOuLQN4', clip: [2, 21.5], weight: '맨몸', bothSides: true, tip: '발을 넓게 벌리고 한쪽 무릎을 굽히며 엉덩이를 뒤로 빼서 앉기. 반대쪽 다리는 쭉 펴고, 굽힌 발로 밀어 돌아오기.', video: '사이드 런지 자세 초보' },
  { name: '버피 (점프 없이)', yt: 'X20cDQbbgZw', clip: [60, 76], weight: '맨몸', secs: 30, tip: '서서 손을 바닥에 → 한 발씩 뒤로 빼서 엎드려 버티기 → 한 발씩 다시 앞으로 → 일어서기. 30초 동안 할 수 있는 만큼만.', video: '점프 없는 버피 초보' },
]

/** 강도 올린 날인지 (옮긴 운동은 원래 날짜 기준) */
export const isHard = (plan: DayPlan) => (plan.origin ?? plan.date) >= HARD_FROM

/** 쉬는 시간(초): move = 다음 동작으로 넘어갈 때, set = 같은 동작 세트 사이 */
export const restFor = (plan: DayPlan) => (isHard(plan) ? { move: 30, set: 20 } : { move: 60, set: 30 })

/** 기간별 횟수: 11/25~12/13 10회, 12/14~12/23 11회, 12/24~ 12회 */
export function repsFor(date: string): number {
  if (date <= '2026-12-13') return 10
  if (date <= '2026-12-23') return 11
  return 12
}

/** 옮긴 운동도 원래 계획 날짜 기준으로 횟수를 정해요 */
export const repsOf = (plan: DayPlan) => repsFor(plan.origin ?? plan.date)

export function movesFor(plan: DayPlan): Move[] {
  if (isHard(plan)) {
    // 걷기도 하는 날은 런닝머신이 심박을 올려주니 30초 동작은 빼요
    if (plan.kind === 'upper') return UPPER_HARD
    if (plan.kind === 'lower') return LOWER_HARD
    if (plan.kind === 'upperWalk') return UPPER_HARD.filter((m) => !m.secs)
    if (plan.kind === 'lowerWalk') return LOWER_HARD.filter((m) => !m.secs)
    return []
  }
  const more = (plan.origin ?? plan.date) >= EXTRA_FROM
  if (plan.kind === 'upper') return more ? [...UPPER, ...UPPER_EXTRA] : UPPER
  if (plan.kind === 'lower') return more ? [...LOWER, ...LOWER_EXTRA] : LOWER
  if (plan.kind === 'upperWalk') return UPPER
  if (plan.kind === 'lowerWalk') return LOWER
  return []
}

export const videoUrl = (q: string) => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`

export const TIP = '"이게 끝이야?" 싶을 만큼만! 땀이 살짝 나면 충분해요.'

export const tipFor = (plan: DayPlan) =>
  isHard(plan)
    ? '숨이 차서 말이 짧게 끊길 정도가 딱 좋아요 (심박 120~140). 어지럽거나 가슴이 아프면 바로 멈춰요!'
    : TIP
