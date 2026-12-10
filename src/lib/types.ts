import { REWARDS, type Reward } from '../data/rewards'
import { DEFAULT_DAILY, DEFAULT_GAMES, type DailyKey, type GameId, type Prize } from '../data/daily'
import type { WorkoutMove } from './schedule'

export type Role = 'user' | 'admin'
export type ReqStatus = 'pending' | 'approved' | 'rejected'
export type CouponStatus = 'owned' | 'requested' | 'used'

export interface WorkoutRequest {
  id: string
  date: string
  memo: string
  /** 보여줄 수 있는 사진 주소 (로컬: data URL, Supabase: 1시간짜리 서명 URL) */
  photo?: string
  status: ReqStatus
  createdAt: string
  comment?: string
}

export interface LedgerEntry {
  id: string
  amount: number
  reason: string
  at: string
}

export interface Coupon {
  id: string
  rewardId: string
  status: CouponStatus
  wantDate?: string
  at: string
}

export interface Data {
  requests: WorkoutRequest[]
  ledger: LedgerEntry[]
  coupons: Coupon[]
  /** 레어 이상 없이 연 횟수 */
  pity: number
  /** 날짜별로 체크한 동작 번호 */
  checks: Record<string, number[]>
  /** 상점 보상과 가중치 */
  rewards: Reward[]
  /** 옮긴 운동 */
  moves: WorkoutMove[]
  /** 출석 기록 (두 사람 모두) */
  attendance: Attendance[]
  /** 운동러 연속 출석 */
  streak: Streak
  /** 숫자 설정 (출석 포인트, 무료 박스 개수, 할인권 개수 등) */
  nums: Record<string, number>
  /** 오늘의 게임 기록 (최근 것부터) */
  gamePlays: GamePlay[]
  /** 게임별 상품표 */
  games: Record<GameId, Prize[]>
  /** 날짜별로 관리자가 준 "한 번 더" 횟수 */
  gameResets: Record<string, number>
}

export interface Attendance {
  date: string
  role: Role
  /** 깜빡 면제권으로 채운 날 */
  pass?: boolean
}

export interface Streak {
  count: number
  last: string | null
  passMonth: string | null
}

export interface GamePlay {
  date: string
  game: GameId
  label: string
  points: number
  detail?: GameDetail
}

export interface GameDetail {
  index?: number
  correct?: boolean
  answer?: 'O' | 'X'
  explain?: string
}

export interface CheckInResult {
  already: boolean
  points?: number
  both?: boolean
  streak?: number
  free_box?: boolean
  pass_used?: boolean
}

export interface GameResult extends GameDetail {
  label: string
  points: number
  kind?: 'discount'
}

export const EMPTY: Data = {
  requests: [],
  ledger: [],
  coupons: [],
  pity: 0,
  checks: {},
  rewards: REWARDS,
  moves: [],
  attendance: [],
  streak: { count: 0, last: null, passMonth: null },
  nums: { ...DEFAULT_DAILY, free_box_count: 0, box_discount_count: 0 },
  gamePlays: [],
  games: DEFAULT_GAMES,
  gameResets: {},
}

/** 오늘 게임을 몇 판 했고, 몇 판 할 수 있는지 */
export function gameStatus(d: Pick<Data, 'gamePlays' | 'gameResets'>, date: string) {
  const plays = d.gamePlays.filter((g) => g.date === date)
  const allowed = 1 + (d.gameResets[date] ?? 0)
  return { plays, allowed, canPlay: plays.length < allowed, extra: plays.length > 0 && plays.length < allowed }
}

/** 로컬 저장소와 Supabase 저장소가 똑같이 지키는 모양 */
export interface Backend extends Data {
  mode: 'local' | 'cloud'
  /** 처음 불러오기가 끝났는지 */
  ready: boolean
  role: Role | null
  /** 실패하면 사람에게 보여줄 문장을 돌려줘요 */
  signIn: (role: Role, pin: string) => Promise<string | null>
  signOut: () => Promise<void>
  toggleCheck: (date: string, idx: number) => void
  submitRequest: (date: string, memo: string, photo?: string) => Promise<void>
  review: (id: string, approve: boolean, comment: string) => Promise<void>
  /** useFree: 무료 박스로 열기. 할인권이 있으면 자동으로 써요 */
  openBox: (useFree?: boolean) => Promise<Reward | null>
  /** 오늘 출석 (하루 1번, 이미 했으면 already) */
  checkIn: () => Promise<CheckInResult | null>
  /** 오늘의 게임 (하루 1번). OX 는 choice 에 'O'/'X' */
  playGame: (game: GameId, choice?: string) => Promise<GameResult>
  /** 오늘의 OX 문제 (정답은 안 알려줘요) */
  todayQuiz: () => Promise<{ topic: string; question: string } | null>
  /** 관리자: 오늘의 게임 한 번 더 주기 */
  resetGame: () => Promise<void>
  /** 관리자: 출석·게임 숫자 저장 */
  saveDaily: (nums: Partial<Record<DailyKey, number>>, games: Partial<Record<GameId, Prize[]>>) => Promise<void>
  requestCoupon: (id: string, wantDate: string) => Promise<void>
  resolveCoupon: (id: string, accept: boolean) => Promise<void>
  grant: (amount: number, reason: string) => Promise<void>
  /** 관리자: 대기/반려 요청 지우기 */
  deleteRequest: (id: string) => Promise<void>
  /** 운동 옮기기. to 에 원래 날짜(from)를 주면 되돌리기 */
  moveWorkout: (from: string, to: string) => Promise<void>
  /** 운동러: 쿠폰 사용 요청 취소 */
  cancelCouponRequest: (id: string) => Promise<void>
  /** 관리자: 쿠폰 삭제 */
  deleteCoupon: (id: string) => Promise<void>
  /** 관리자: 상품 추가/수정 (id 가 없으면 새로 만들어요) */
  saveReward: (reward: Reward) => Promise<void>
  /** 관리자: 상품을 상점에서 빼기 (이미 받은 쿠폰은 남아요) */
  removeReward: (id: string) => Promise<void>
  /** 관리자: 박스 없이 쿠폰 선물 */
  giftCoupon: (rewardId: string) => Promise<void>
  /** 관리자: 보상별 가중치 저장 */
  saveWeights: (weights: Record<string, number>) => Promise<void>
}

export const PIN_LENGTH = 6
