// 운동 캘린더: 2026.11.23 ~ 12.31 은 PDF를 옮긴 것, 2027년 1월은 근무표를 보고 같은 규칙으로 짠 것
// 규칙: 주 3번 · D 근무는 쉬기 · 나이트 끝난 다음 오프는 회복 · 런닝머신은 본가, 근력은 집

export type Shift = 'E' | 'N' | 'D' | 'O' | 'm' | 'V'
export type Kind = 'rest' | 'recovery' | 'upper' | 'lower' | 'cardio' | 'treadmill' | 'upperWalk' | 'lowerWalk'
export type Place = 'home' | 'parents'

export interface DayPlan {
  date: string // YYYY-MM-DD
  shift: Shift
  kind: Kind
  place?: Place
  /** 런닝머신/유산소 방법 */
  cardio?: string[]
  /** 📌 메모 */
  note?: string
  /** 다른 날에서 옮겨 온 운동이면 원래 계획 날짜 (횟수는 이 날짜 기준) */
  origin?: string
  /** 이 날 운동을 다른 날로 옮겼으면 그 날짜 */
  movedTo?: string
  /** 옮겨 간 운동의 종류 (캘린더 표시용) */
  movedKind?: Kind
}

const d = (date: string, shift: Shift, kind: Kind, extra: Partial<DayPlan> = {}): DayPlan => ({
  // '01-05' 처럼 1월이면 2027년, 나머지는 2026년
  date: `${date.startsWith('01-') ? 2027 : 2026}-${date}`,
  shift,
  kind,
  ...extra,
})

export const PLAN: DayPlan[] = [
  d('11-23', 'E', 'rest'),
  d('11-24', 'O', 'cardio', {
    place: 'home',
    cardio: [
      "① 유튜브 '30분 유산소 홈트' 따라 하기",
      '② 밖에서 뛰다 걷기: 걷기 5분 → 뛰기 2분(8분 30초~9분 페이스) + 걷기 2분 × 5 → 걷기 5분',
    ],
    note: '첫 운동! 15분만 하고 멈춰도 성공',
  }),
  d('11-25', 'N', 'upper', { place: 'home' }),
  d('11-26', 'N', 'rest'),
  d('11-27', 'O', 'recovery', { note: '나이트 회복' }),
  d('11-28', 'E', 'lower', { place: 'home' }),
  d('11-29', 'E', 'rest'),
  d('11-30', 'O', 'treadmill', { place: 'parents', cardio: ['걷기 5.0~5.5 · 경사 2% · 30분'] }),
  d('12-01', 'O', 'upperWalk', { place: 'parents', cardio: ['걷기 5.0~5.5 · 경사 2~3% · 20분'] }),
  d('12-02', 'N', 'rest'),
  d('12-03', 'N', 'rest'),
  d('12-04', 'O', 'recovery', { place: 'parents', note: '나이트 회복' }),
  d('12-05', 'O', 'lowerWalk', { place: 'parents', cardio: ['걷기 5.5 · 경사 3% · 20분'] }),
  d('12-06', 'D', 'rest'),
  d('12-07', 'E', 'upper', { place: 'home' }),
  d('12-08', 'E', 'rest'),
  d('12-09', 'O', 'lower', { place: 'home' }),
  d('12-10', 'N', 'rest'),
  d('12-11', 'N', 'rest'),
  d('12-12', 'O', 'recovery', { place: 'parents', note: '나이트 회복' }),
  d('12-13', 'O', 'treadmill', {
    place: 'parents',
    cardio: ['걷기 5.5 · 경사 3% · 30분 중 1분 살짝 뛰기(6.0~6.5) × 3번'],
    note: '처음으로 살짝 뛰어보는 날. 본가에 못 가면 집에서 유산소 30분(유튜브 또는 밖에서 뛰다 걷기)',
  }),
  d('12-14', 'D', 'rest', { note: '이번 주부터 근력은 11회' }),
  d('12-15', 'D', 'rest'),
  d('12-16', 'E', 'upper', { place: 'home' }),
  d('12-17', 'N', 'lower', { place: 'home' }),
  d('12-18', 'N', 'rest'),
  d('12-19', 'm', 'recovery', { place: 'parents', note: 'm 근무: 나이트 다음 날이라 쉬는 날로 잡음' }),
  // 12/20 부터 런닝머신도 인터벌로 강도를 올려요 (평균 심박 100~110 → 목표 120~140)
  d('12-20', 'V', 'treadmill', {
    place: 'parents',
    cardio: ['인터벌 28분 · 목표 심박 120~140', '① 준비: 걷기 5분', '② 걷기 2분 + 뛰기 1분 × 6번', '③ 정리: 걷기 5분', '속도: 걷기 6 · 뛰기 8'],
    note: '본가에 못 가면 집에서 유산소 30분으로 대신',
  }),
  d('12-21', 'D', 'rest'),
  d('12-22', 'E', 'lower', { place: 'home' }),
  d('12-23', 'E', 'rest'),
  // 12/24~25 여행: 운동 없이 쉬어요
  d('12-24', 'V', 'rest', { note: '여행 가는 날! 푹 놀다 와요 🧳' }),
  d('12-25', 'V', 'rest', { note: '메리 크리스마스 🎄 여행 중' }),
  d('12-26', 'E', 'rest'),
  d('12-27', 'E', 'rest'),
  d('12-28', 'O', 'lowerWalk', { place: 'parents', note: '여행 다녀와서 첫 운동! 오늘부터 근력은 12회', cardio: ['걷기·뛰기 20분 · 걷기 6 · 뛰기 8', '걷기 2분 + 뛰기 1분 × 6번 → 걷기 2분'] }),
  // 12/29 는 출근으로 바뀌어서 쉬는 날 (런닝머신은 1/2 로)
  d('12-29', 'D', 'rest', { note: '출근으로 바뀐 날' }),
  d('12-30', 'D', 'rest'),
  d('12-31', 'N', 'upper', { place: 'home', note: '올해 마지막 운동! 캘린더 체크 개수 세어보기' }),
  // ───────── 2027년 1월 (근무표 기준) ─────────
  d('01-01', 'O', 'recovery', { note: '새해 첫날 · 나이트 다음 회복' }),
  d('01-02', 'O', 'treadmill', { place: 'parents', cardio: ['인터벌 30분 · 목표 심박 125~145', '① 준비: 걷기 5분', '② 뛰기 2분 + 걷기 1분 × 7번', '③ 정리: 걷기 4분', '속도: 걷기 6 · 뛰기 8'], note: '새해 첫 운동! 본가에 못 가면 집에서 유산소 30분' }),
  d('01-03', 'D', 'rest'),
  d('01-04', 'D', 'rest'),
  d('01-05', 'D', 'rest'),
  d('01-06', 'O', 'treadmill', { place: 'parents', cardio: ['인터벌 30분 · 목표 심박 125~145', '① 준비: 걷기 5분', '② 뛰기 2분 + 걷기 1분 × 7번', '③ 정리: 걷기 4분', '속도: 걷기 6 · 뛰기 8'], note: '본가에 못 가면 집에서 유산소 30분' }),
  d('01-07', 'E', 'upper', { place: 'home' }),
  d('01-08', 'N', 'lower', { place: 'home' }),
  d('01-09', 'N', 'rest'),
  d('01-10', 'O', 'recovery', { note: '나이트 회복' }),
  d('01-11', 'O', 'lower', { place: 'home' }),
  d('01-12', 'D', 'rest'),
  d('01-13', 'E', 'upper', { place: 'home' }),
  d('01-14', 'E', 'rest'),
  d('01-15', 'O', 'treadmill', { place: 'parents', cardio: ['인터벌 30분 · 목표 심박 125~145', '① 준비: 걷기 5분', '② 뛰기 3분 + 걷기 1분 × 5번', '③ 정리: 걷기 5분', '속도: 걷기 6 · 뛰기 8'], note: '뛰는 시간이 3분으로 늘어요. 힘들면 2분으로' }),
  d('01-16', 'O', 'rest'),
  d('01-17', 'E', 'rest'),
  d('01-18', 'E', 'upper', { place: 'home' }),
  d('01-19', 'N', 'lower', { place: 'home' }),
  d('01-20', 'N', 'rest'),
  d('01-21', 'O', 'recovery', { note: '나이트 회복' }),
  d('01-22', 'V', 'treadmill', { place: 'parents', cardio: ['인터벌 30분 · 목표 심박 125~145', '① 준비: 걷기 5분', '② 뛰기 3분 + 걷기 1분 × 5번', '③ 정리: 걷기 5분', '속도: 걷기 6 · 뛰기 8'], note: '여행 전날! 본가에 못 가면 집에서 유산소 30분' }),
  // 1/23~24 여행
  d('01-23', 'V', 'rest', { note: '여행 가는 날! 푹 놀다 와요 🧳' }),
  d('01-24', 'V', 'rest', { note: '여행 중' }),
  d('01-25', 'O', 'treadmill', { place: 'parents', cardio: ['인터벌 32분 · 목표 심박 125~145', '① 준비: 걷기 5분', '② 뛰기 3분 + 걷기 1분 × 6번', '③ 정리: 걷기 3분', '속도: 걷기 6 · 뛰기 8'], note: '여행 다녀와서 첫 운동' }),
  d('01-26', 'E', 'upper', { place: 'home' }),
  d('01-27', 'N', 'rest'),
  d('01-28', 'N', 'rest'),
  d('01-29', 'O', 'recovery', { note: '나이트 회복' }),
  d('01-30', 'O', 'lower', { place: 'home', note: '1월 마지막 운동! 캘린더 결산 보기' }),
  d('01-31', 'D', 'rest'),
]

export const PLAN_BY_DATE: Record<string, DayPlan> = Object.fromEntries(PLAN.map((p) => [p.date, p]))

export const isWorkout = (k: Kind) => k !== 'rest' && k !== 'recovery'

export const KIND_LABEL: Record<Kind, string> = {
  rest: '쉬는 날',
  recovery: '회복',
  upper: '상체',
  lower: '하체',
  cardio: '유산소',
  treadmill: '런닝머신',
  upperWalk: '상체+걷기',
  lowerWalk: '하체+걷기',
}

export const KIND_SHORT: Record<Kind, string> = {
  rest: '',
  recovery: '회복',
  upper: '상체',
  lower: '하체',
  cardio: '유산소',
  treadmill: '런닝',
  upperWalk: '상체+',
  lowerWalk: '하체+',
}

export const SHIFT_COLOR: Record<Shift, string> = {
  E: '#EFB1B5',
  N: '#CFC6CF',
  O: '#C9D9A6',
  D: '#C9C9E8',
  m: '#9FB0D6',
  V: '#DDB3F2',
}
