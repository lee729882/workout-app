import { REWARDS, type Reward } from '../data/rewards'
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
}

export const EMPTY: Data = { requests: [], ledger: [], coupons: [], pity: 0, checks: {}, rewards: REWARDS, moves: [] }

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
  openBox: () => Promise<Reward | null>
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
