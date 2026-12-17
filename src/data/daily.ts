// 출석 도장판 + 하루 1번 미니 게임의 기본값
// 클라우드 모드에서는 Supabase 의 settings / game_config / quiz 표를 따라요 (관리자가 수정).

export type GameId = 'scratch' | 'wheel' | 'card' | 'ox'

export interface Prize {
  label: string
  points: number
  weight: number
  /** discount: 다음 박스 할인권 */
  kind?: 'discount'
}

export const GAME_META: Record<GameId, { emoji: string; title: string; desc: string }> = {
  scratch: { emoji: '🎟️', title: '스크래치', desc: '긁어서 1~20P' },
  wheel: { emoji: '🎡', title: '돌림판', desc: '돌려서 1~10P' },
  card: { emoji: '🃏', title: '카드 뽑기', desc: '3장 중 하나' },
  ox: { emoji: '💪', title: '자세 OX', desc: '맞히면 +3P' },
}

export const GAME_ORDER: GameId[] = ['scratch', 'wheel', 'card', 'ox']

/** 돌림판은 칸 순서대로 (시계 방향, 맨 위부터) */
export const DEFAULT_GAMES: Record<GameId, Prize[]> = {
  scratch: [
    { label: '1P', points: 1, weight: 40 },
    { label: '3P', points: 3, weight: 35 },
    { label: '5P', points: 5, weight: 20 },
    { label: '20P', points: 20, weight: 5 },
  ],
  wheel: [
    { label: '10P', points: 10, weight: 1 },
    { label: '1P', points: 1, weight: 1 },
    { label: '3P', points: 3, weight: 1 },
    { label: '1P', points: 1, weight: 1 },
    { label: '5P', points: 5, weight: 1 },
    { label: '2P', points: 2, weight: 1 },
    { label: '할인권', points: 0, weight: 1, kind: 'discount' },
    { label: '2P', points: 2, weight: 1 },
  ],
  card: [
    { label: '꽝', points: 0, weight: 1 },
    { label: '2P', points: 2, weight: 1 },
    { label: '5P', points: 5, weight: 1 },
  ],
  // OX: [0] = 정답, [1] = 오답 (weight 안 씀)
  ox: [
    { label: '정답', points: 3, weight: 1 },
    { label: '오답', points: 1, weight: 1 },
  ],
}

export const DEFAULT_DAILY = {
  attend_points: 2,
  both_attend_bonus: 1,
  streak_goal: 7,
  box_discount: 10,
}

export type DailyKey = keyof typeof DEFAULT_DAILY

export const DAILY_LABEL: Record<DailyKey, string> = {
  attend_points: '출석 포인트',
  both_attend_bonus: '둘 다 출석하면 보너스',
  streak_goal: '무료 박스까지 연속 출석 (일)',
  box_discount: '박스 할인권 금액 (P)',
}

export interface Quiz {
  topic: string
  question: string
  answer: boolean
  explain: string
}

export const QUIZ: Quiz[] = [
  { topic: '🦵 스쿼트', question: '앉을 때 무릎은 발끝 방향으로 향해야 한다', answer: true, explain: '무릎이 안쪽으로 모이면 다치기 쉬워요. 발끝과 같은 방향으로!' },
  { topic: '🦵 스쿼트', question: '무게 중심은 발가락 쪽에 두는 게 좋다', answer: false, explain: '무게는 뒤꿈치에! 의자에 앉듯 엉덩이를 뒤로 빼요.' },
  { topic: '💪 아령 컬', question: '반동을 써서 빠르게 올려야 효과가 크다', answer: false, explain: '팔꿈치를 옆구리에 붙이고 반동 없이 올려요.' },
  { topic: '💪 아령 컬', question: '내릴 때는 3초 동안 천천히 내린다', answer: true, explain: '천천히 내릴 때 팔뚝에 더 힘이 들어가요.' },
  { topic: '💪 숄더 프레스', question: '허리를 뒤로 젖히면서 밀어 올린다', answer: false, explain: '배에 힘을 줘서 허리가 젖혀지지 않게 해요.' },
  { topic: '💪 아령 로우', question: '등을 둥글게 말고 당긴다', answer: false, explain: '등은 곧게 펴고, 상체를 45도 숙여요.' },
  { topic: '💪 아령 로우', question: '당길 때 날개뼈를 모은다', answer: true, explain: '아령을 배꼽 쪽으로 당기며 날개뼈를 꼭 모아요.' },
  { topic: '💪 킥백', question: '팔꿈치는 옆구리 높이에 고정한다', answer: true, explain: '팔꿈치는 고정하고 팔만 뒤로 쭉 펴요.' },
  { topic: '🍑 글루트 브릿지', question: '올라갔을 때 허리를 최대한 꺾어야 한다', answer: false, explain: '허리는 과하게 꺾지 말고, 엉덩이를 1초 조여요.' },
  { topic: '🍑 글루트 브릿지', question: '뒤꿈치로 바닥을 밀어서 올라간다', answer: true, explain: '뒤꿈치로 밀어야 엉덩이에 힘이 들어가요.' },
  { topic: '🦵 뒤로 런지', question: '양 무릎이 90도가 될 때까지 내려간다', answer: true, explain: '힘들면 의자나 벽을 잡아도 괜찮아요.' },
  { topic: '🐶 버드독', question: '같은 쪽 팔과 다리를 함께 뻗는다', answer: false, explain: '반대쪽 팔과 다리를 뻗어요. 오른팔이면 왼다리!' },
  { topic: '🐶 버드독', question: '뻗은 자세에서 2초 버틴다', answer: true, explain: '허리가 흔들리지 않게 천천히 2초 버텨요.' },
  { topic: '💪 무릎 푸쉬업', question: '머리부터 무릎까지 일직선을 유지한다', answer: true, explain: '엉덩이가 들리거나 처지지 않게 일직선으로!' },
  { topic: '💪 레터럴 레이즈', question: '아령은 어깨보다 높이 들어야 한다', answer: false, explain: '어깨 높이까지만! 어깨가 으쓱 올라가지 않게.' },
  { topic: '🦵 스모 스쿼트', question: '발은 어깨보다 좁게 모은다', answer: false, explain: '발은 어깨보다 넓게, 발끝은 바깥으로 벌려요.' },
  { topic: '🏃 런닝머신', question: '말은 할 수 있는데 노래는 힘든 정도가 적당하다', answer: true, explain: '그 정도가 딱 좋은 걷기·달리기 속도예요.' },
  { topic: '⏱ 휴식', question: '같은 동작 세트 사이에는 20초만 쉰다', answer: true, explain: '세트 사이 20초, 다음 동작으로 넘어갈 때 30초 쉬어요.' },
]

const EPOCH = Date.UTC(2026, 0, 1)

/** 오늘의 문제 번호 (서버 today_quiz 와 같은 규칙) */
export function quizIndex(dateKey: string, count = QUIZ.length) {
  const [y, m, d] = dateKey.split('-').map(Number)
  const days = Math.round((Date.UTC(y, m - 1, d) - EPOCH) / 86400000)
  return Math.abs(days) % count
}

/** 가중치로 하나 뽑기 → 순서 번호 */
export function pickPrize(prizes: Prize[], rand = Math.random) {
  const total = prizes.reduce((s, p) => s + p.weight, 0)
  let x = rand() * total
  for (let i = 0; i < prizes.length; i++) {
    x -= prizes[i].weight
    if (x < 0) return i
  }
  return prizes.length - 1
}

/** 평균 포인트 (관리자 화면 안내용) */
export function expectedPoints(prizes: Prize[]) {
  const total = prizes.reduce((s, p) => s + p.weight, 0)
  return total ? prizes.reduce((s, p) => s + p.points * p.weight, 0) / total : 0
}
