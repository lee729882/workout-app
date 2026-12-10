// 임시 모드: 이 기기의 localStorage 에만 저장해요. (.env 가 없을 때)
import { useCallback, useEffect, useMemo, useState } from 'react'
import { BOX_PRICE, EXTRA_POINTS, POINTS_PER_WORKOUT, WEEKLY_BONUS, WEEKLY_GOAL, roll } from '../data/rewards'
import { QUIZ, pickPrize, quizIndex, type Prize } from '../data/daily'
import { fromKey, shortLabel, toKey, todayKey, weekStart } from './date'
import { buildSchedule } from './schedule'
import { EMPTY, PIN_LENGTH, gameStatus, type Backend, type Data, type GameDetail, type ReqStatus, type Role } from './types'

const addDays = (key: string, n: number) => {
  const d = fromKey(key)
  d.setDate(d.getDate() + n)
  return toKey(d)
}

const DATA_KEY = 'oww.data.v1'
const ROLE_KEY = 'oww.role'

const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)
const now = () => new Date().toISOString()

function load<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function save(key: string, value: unknown) {
  try {
    if (value === null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* 저장 공간이 꽉 찬 경우 등은 무시 */
  }
}

export function useLocalBackend(): Backend {
  const [data, setData] = useState<Data>(() => {
    const saved = load<Partial<Data>>(DATA_KEY, {})
    // 관리자가 고친 상품 목록이 있으면 그대로, 없으면 기본 구성
    return {
      ...EMPTY,
      ...saved,
      rewards: saved.rewards?.length ? saved.rewards : EMPTY.rewards,
      nums: { ...EMPTY.nums, ...saved.nums },
      games: { ...EMPTY.games, ...saved.games },
    }
  })
  const [role, setRole] = useState<Role | null>(() => load<Role | null>(ROLE_KEY, null))

  useEffect(() => save(DATA_KEY, data), [data])
  useEffect(() => save(ROLE_KEY, role), [role])

  const balance = useMemo(() => data.ledger.reduce((s, e) => s + e.amount, 0), [data.ledger])

  const signIn = useCallback(async (r: Role, pin: string) => {
    if (pin.length !== PIN_LENGTH) return `비밀번호 ${PIN_LENGTH}자리를 넣어주세요`
    setRole(r)
    return null
  }, [])

  return {
    ...data,
    mode: 'local',
    ready: true,
    role,
    signIn,
    signOut: async () => setRole(null),

    toggleCheck: (date, idx) =>
      setData((d) => {
        const cur = d.checks[date] ?? []
        const next = cur.includes(idx) ? cur.filter((i) => i !== idx) : [...cur, idx]
        return { ...d, checks: { ...d.checks, [date]: next } }
      }),

    submitRequest: async (date, memo, photo) =>
      setData((d) => ({ ...d, requests: [...d.requests, { id: uid(), date, memo, photo, status: 'pending', createdAt: now() }] })),

    review: async (id, approve, comment) =>
      setData((d) => {
        const req = d.requests.find((r) => r.id === id)
        if (!req || req.status !== 'pending') return d
        const requests = d.requests.map((r) =>
          r.id === id ? { ...r, status: (approve ? 'approved' : 'rejected') as ReqStatus, comment: comment || undefined } : r,
        )
        if (!approve) return { ...d, requests }
        const { hasWorkout } = buildSchedule(d.moves)
        const extra = !hasWorkout(req.date)
        const ledger = [
          ...d.ledger,
          extra
            ? { id: uid(), amount: EXTRA_POINTS, reason: `추가 운동 ${shortLabel(req.date)}`, at: now() }
            : { id: uid(), amount: POINTS_PER_WORKOUT, reason: `운동 완료 ${shortLabel(req.date)}`, at: now() },
        ]
        if (!extra) {
          const wk = weekStart(req.date)
          const days = new Set(requests.filter((r) => r.status === 'approved' && weekStart(r.date) === wk && hasWorkout(r.date)).map((r) => r.date))
          if (days.size === WEEKLY_GOAL) ledger.push({ id: uid(), amount: WEEKLY_BONUS, reason: `주 ${WEEKLY_GOAL}회 달성 보너스`, at: now() })
        }
        return { ...d, requests, ledger }
      }),

    openBox: async (useFree = false) => {
      const n = data.nums
      if (useFree && !n.free_box_count) return null
      const discounted = !useFree && n.box_discount_count > 0
      const price = useFree ? 0 : discounted ? Math.max(BOX_PRICE - n.box_discount, 0) : BOX_PRICE
      if (balance < price) return null
      const reward = roll(data.pity, data.rewards)
      setData((d) => {
        const ledger = [...d.ledger]
        if (price > 0) ledger.push({ id: uid(), amount: -price, reason: discounted ? '랜덤박스 열기 (할인권)' : '랜덤박스 열기', at: now() })
        const coupons = [...d.coupons]
        if (reward.refund) ledger.push({ id: uid(), amount: reward.refund, reason: '꽝! 포인트 돌려받기', at: now() })
        else coupons.push({ id: uid(), rewardId: reward.id, status: 'owned', at: now() })
        const nums = {
          ...d.nums,
          free_box_count: d.nums.free_box_count - (useFree ? 1 : 0),
          box_discount_count: d.nums.box_discount_count - (discounted ? 1 : 0),
        }
        return { ...d, ledger, coupons, nums, pity: reward.grade === 'common' ? d.pity + 1 : 0 }
      })
      return reward
    },

    // 서버 check_in 과 같은 규칙
    checkIn: async () => {
      if (!role) return null
      const today = todayKey()
      if (data.attendance.some((a) => a.date === today && a.role === role)) return { already: true }
      const n = data.nums
      const other = role === 'user' ? 'admin' : 'user'
      const both = data.attendance.some((a) => a.date === today && a.role === other && !a.pass)
      const ledger = [...data.ledger]
      const attendance = [...data.attendance, { date: today, role }]
      let streak = data.streak
      let pts = 0
      let free = false
      let passUsed = false
      if (role === 'user') {
        pts = n.attend_points
        ledger.push({ id: uid(), amount: pts, reason: `출석 ${shortLabel(today)}`, at: now() })
        const goal = Math.max(n.streak_goal, 1)
        let before = streak.count
        let count: number
        let passMonth = streak.passMonth
        if (streak.last === addDays(today, -1)) count = streak.count + 1
        else if (streak.last === addDays(today, -2) && passMonth !== today.slice(0, 7)) {
          attendance.push({ date: addDays(today, -1), role, pass: true })
          count = streak.count + 2
          passMonth = today.slice(0, 7)
          passUsed = true
        } else {
          count = 1
          before = 0
        }
        free = Math.floor(count / goal) > Math.floor(before / goal)
        streak = { count, last: today, passMonth }
      }
      if (both && n.both_attend_bonus > 0) {
        ledger.push({ id: uid(), amount: n.both_attend_bonus, reason: `둘 다 출석 ${shortLabel(today)}`, at: now() })
        if (role === 'user') pts += n.both_attend_bonus
      }
      setData((d) => ({ ...d, ledger, attendance, streak, nums: { ...d.nums, free_box_count: d.nums.free_box_count + (free ? 1 : 0) } }))
      return { already: false, points: pts, both, streak: streak.count, free_box: free, pass_used: passUsed }
    },

    playGame: async (game, choice) => {
      const today = todayKey()
      const status = gameStatus(data, today)
      if (!status.canPlay) {
        window.alert('오늘 게임은 이미 했어요')
        throw new Error('already played')
      }
      const prizes = data.games[game]
      let pick: Prize
      let detail: GameDetail
      if (game === 'ox') {
        const q = QUIZ[(quizIndex(today) + status.plays.length) % QUIZ.length]
        const correct = (choice === 'O') === q.answer
        pick = prizes[correct ? 0 : 1]
        detail = { correct, answer: q.answer ? 'O' : 'X', explain: q.explain }
      } else {
        const index = pickPrize(prizes)
        pick = prizes[index]
        detail = { index }
      }
      setData((d) => ({
        ...d,
        ledger: pick.points > 0 ? [...d.ledger, { id: uid(), amount: pick.points, reason: `오늘의 게임 ${pick.label}`, at: now() }] : d.ledger,
        nums: pick.kind === 'discount' ? { ...d.nums, box_discount_count: d.nums.box_discount_count + 1 } : d.nums,
        gamePlays: [{ date: today, game, label: pick.label, points: pick.points, detail }, ...d.gamePlays],
      }))
      return { label: pick.label, points: pick.points, kind: pick.kind, ...detail }
    },

    todayQuiz: async () => {
      const today = todayKey()
      const q = QUIZ[(quizIndex(today) + gameStatus(data, today).plays.length) % QUIZ.length]
      return { topic: q.topic, question: q.question }
    },

    saveDaily: async (nums, games) =>
      setData((d) => ({ ...d, nums: { ...d.nums, ...nums }, games: { ...d.games, ...games } })),

    resetGame: async () => {
      const today = todayKey()
      const s = gameStatus(data, today)
      if (s.plays.length < s.allowed) {
        window.alert('앗, 운동러가 아직 오늘 게임을 다 안 했어요')
        throw new Error('not played yet')
      }
      setData((d) => ({ ...d, gameResets: { ...d.gameResets, [today]: (d.gameResets[today] ?? 0) + 1 } }))
    },

    requestCoupon: async (id, wantDate) =>
      setData((d) => ({ ...d, coupons: d.coupons.map((c) => (c.id === id ? { ...c, status: 'requested', wantDate } : c)) })),

    resolveCoupon: async (id, accept) =>
      setData((d) => ({
        ...d,
        coupons: d.coupons.map((c) => (c.id === id ? { ...c, status: accept ? 'used' : 'owned', wantDate: accept ? c.wantDate : undefined } : c)),
      })),

    grant: async (amount, reason) => setData((d) => ({ ...d, ledger: [...d.ledger, { id: uid(), amount, reason, at: now() }] })),

    deleteRequest: async (id) =>
      setData((d) => ({ ...d, requests: d.requests.filter((r) => r.id !== id || r.status === 'approved') })),

    moveWorkout: async (from, to) => {
      const sched = buildSchedule(data.moves)
      const cur = data.moves.find((m) => m.from === from)?.to ?? from
      const plan = sched.planOn(cur)
      const busy = data.requests.some((r) => r.date === cur && (r.status === 'pending' || r.status === 'approved'))
      const why = !plan ? '옮길 운동이 없어요' : busy ? '이미 완료 요청한 운동은 옮길 수 없어요' : sched.whyNot(plan, to, todayKey())
      if (why) {
        window.alert(`앗, 옮길 수 없어요: ${why}`)
        throw new Error(why)
      }
      setData((d) => {
        const rest = d.moves.filter((m) => m.from !== from)
        return { ...d, moves: to === from ? rest : [...rest, { from, to }] }
      })
    },

    cancelCouponRequest: async (id) =>
      setData((d) => ({ ...d, coupons: d.coupons.map((c) => (c.id === id && c.status === 'requested' ? { ...c, status: 'owned', wantDate: undefined } : c)) })),

    deleteCoupon: async (id) => setData((d) => ({ ...d, coupons: d.coupons.filter((c) => c.id !== id) })),

    saveReward: async (reward) =>
      setData((d) => {
        const id = reward.id || `r${uid()}`
        const next = { ...reward, id, active: true }
        const exists = d.rewards.some((r) => r.id === id)
        return { ...d, rewards: exists ? d.rewards.map((r) => (r.id === id ? next : r)) : [...d.rewards, next] }
      }),

    removeReward: async (id) =>
      setData((d) => ({ ...d, rewards: d.rewards.map((r) => (r.id === id ? { ...r, active: false } : r)) })),

    giftCoupon: async (rewardId) =>
      setData((d) => ({ ...d, coupons: [...d.coupons, { id: uid(), rewardId, status: 'owned', at: now() }] })),

    saveWeights: async (weights) =>
      setData((d) => ({ ...d, rewards: d.rewards.map((r) => ({ ...r, weight: weights[r.id] ?? r.weight })) })),
  }
}
