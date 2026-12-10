// Supabase 모드: 두 휴대폰이 같은 데이터를 실시간으로 봐요.
import { useCallback, useEffect, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import type { Grade, Reward } from '../data/rewards'
import type { GameId, Prize } from '../data/daily'
import { ACCOUNT_EMAIL, supabase } from './supabase'
import {
  EMPTY,
  type Backend,
  type CheckInResult,
  type Coupon,
  type CouponStatus,
  type Data,
  type GameDetail,
  type GameResult,
  type LedgerEntry,
  type ReqStatus,
  type Role,
  type WorkoutRequest,
} from './types'

interface ReqRow { id: string; date: string; memo: string; photo_path: string | null; status: ReqStatus; comment: string | null; created_at: string }
interface CouponRow { id: string; reward_id: string; status: CouponStatus; want_date: string | null; at: string }
interface CheckRow { date: string; items: number[] }
interface RewardRow { id: string; name: string; description: string; grade: Grade; weight: number; stub: string; refund: number | null; active?: boolean }

const rowToReward = (row: RewardRow): Reward => ({
  id: row.id,
  name: row.name,
  desc: row.description,
  grade: row.grade,
  weight: Number(row.weight),
  stub: row.stub,
  refund: row.refund ?? undefined,
  active: row.active ?? true,
})

function fail(e: unknown): never {
  const msg = e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : '알 수 없는 오류'
  window.alert(`앗, 실패했어요: ${msg}`)
  throw e
}

export function useCloudBackend(): Backend {
  const sb = supabase!
  const [session, setSession] = useState<Session | null>(null)
  const [authChecked, setAuthChecked] = useState(false)
  const [role, setRole] = useState<Role | null>(null)
  const [loaded, setLoaded] = useState(false)
  const [data, setData] = useState<Data>(EMPTY)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => {
    sb.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setAuthChecked(true)
    })
    const { data: sub } = sb.auth.onAuthStateChange((_e, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [sb])

  const reload = useCallback(async () => {
    if (!session) return
    const [profile, reqs, ledger, coupons, settings, checks, rewards, moves, people, attendance, streak, plays, games, resets] = await Promise.all([
      sb.from('profiles').select('role').eq('id', session.user.id).maybeSingle(),
      sb.from('workout_requests').select('*').order('created_at'),
      sb.from('point_ledger').select('id, amount, reason, at').order('at'),
      sb.from('coupons').select('*').order('at'),
      sb.from('settings').select('key, value'),
      sb.from('day_checks').select('*'),
      // 뺀 상품도 불러와야 예전에 받은 쿠폰 이름이 보여요 (상점에는 active 만)
      sb.from('rewards').select('*').order('weight', { ascending: false }),
      sb.from('workout_moves').select('from_date, to_date'),
      // 아래는 update-v8.sql 전에는 없어서, 없으면 기본값으로 넘어가요
      sb.from('profiles').select('id, role'),
      sb.from('attendance').select('date, user_id, pass'),
      sb.from('user_streak').select('*').maybeSingle(),
      sb.from('game_plays').select('*').order('date', { ascending: false }).order('at', { ascending: false }).limit(30),
      sb.from('game_config').select('*'),
      sb.from('game_resets').select('date, count'),
    ])
    const pity = { data: (settings.data ?? []).find((s) => s.key === 'pity_count') }
    // workout_moves 는 update-v5.sql 전에는 없어서, 없으면 빈 목록으로 넘어가요
    const err = [profile, reqs, ledger, coupons, settings, checks, rewards].find((r) => r.error)?.error
    if (err) {
      console.error(err)
      return
    }
    if (!profile.data) {
      window.alert('이 계정은 아직 프로필이 없어요. supabase/accounts.sql 을 실행했는지 확인해 주세요.')
      await sb.auth.signOut()
      return
    }
    setRole(profile.data.role as Role)

    const roleOf = new Map(((people.data ?? []) as { id: string; role: Role }[]).map((p) => [p.id, p.role]))
    const reqRows = (reqs.data ?? []) as ReqRow[]
    const paths = reqRows.map((r) => r.photo_path).filter((p): p is string => !!p)
    const signed = new Map<string, string>()
    if (paths.length) {
      const { data: urls } = await sb.storage.from('proofs').createSignedUrls(paths, 60 * 60)
      urls?.forEach((u) => u.path && u.signedUrl && signed.set(u.path, u.signedUrl))
    }

    setData({
      requests: reqRows.map<WorkoutRequest>((r) => ({
        id: r.id,
        date: r.date,
        memo: r.memo,
        photo: r.photo_path ? signed.get(r.photo_path) : undefined,
        status: r.status,
        createdAt: r.created_at,
        comment: r.comment ?? undefined,
      })),
      ledger: (ledger.data ?? []) as LedgerEntry[],
      coupons: ((coupons.data ?? []) as CouponRow[]).map<Coupon>((c) => ({
        id: c.id,
        rewardId: c.reward_id,
        status: c.status,
        wantDate: c.want_date ?? undefined,
        at: c.at,
      })),
      pity: (pity.data?.value as number | undefined) ?? 0,
      checks: Object.fromEntries(((checks.data ?? []) as CheckRow[]).map((c) => [c.date, c.items])),
      rewards: ((rewards.data ?? []) as RewardRow[]).map(rowToReward),
      moves: ((moves.data ?? []) as { from_date: string; to_date: string }[]).map((m) => ({ from: m.from_date, to: m.to_date })),
      attendance: ((attendance.data ?? []) as { date: string; user_id: string; pass: boolean }[]).map((a) => ({
        date: a.date,
        role: (roleOf.get(a.user_id) ?? 'user') as Role,
        pass: a.pass,
      })),
      streak: streak.data
        ? { count: streak.data.count as number, last: (streak.data.last as string | null) ?? null, passMonth: (streak.data.pass_month as string | null) ?? null }
        : EMPTY.streak,
      nums: { ...EMPTY.nums, ...Object.fromEntries((settings.data ?? []).map((s) => [s.key as string, Number(s.value)])) },
      gamePlays: ((plays.data ?? []) as { date: string; game: GameId; label: string; points: number; detail: GameDetail | null }[]).map((g) => ({
        date: g.date,
        game: g.game,
        label: g.label,
        points: g.points,
        detail: g.detail ?? undefined,
      })),
      games: { ...EMPTY.games, ...Object.fromEntries(((games.data ?? []) as { game: GameId; prizes: Prize[] }[]).map((g) => [g.game, g.prizes])) },
      gameResets: Object.fromEntries(((resets.data ?? []) as { date: string; count: number }[]).map((r) => [r.date, r.count])),
    })
  }, [sb, session])

  // 로그인하면 불러오고, 누가 뭘 바꾸면 다시 불러와요
  useEffect(() => {
    if (!session) {
      setRole(null)
      setData(EMPTY)
      setLoaded(false)
      return
    }
    reload().finally(() => setLoaded(true))
    const later = () => {
      window.clearTimeout(timer.current)
      timer.current = window.setTimeout(reload, 300)
    }
    const ch = sb
      .channel('all-changes')
      .on('postgres_changes', { event: '*', schema: 'public' }, later)
      .subscribe()
    const onFocus = () => document.visibilityState === 'visible' && reload()
    document.addEventListener('visibilitychange', onFocus)
    return () => {
      sb.removeChannel(ch)
      document.removeEventListener('visibilitychange', onFocus)
    }
  }, [sb, session, reload])

  const ready = authChecked && (!session || loaded)

  const rpc = async (fn: string, args?: Record<string, unknown>) => {
    const { data: out, error } = await sb.rpc(fn, args)
    if (error) fail(error)
    await reload()
    return out as unknown
  }

  return {
    ...data,
    mode: 'cloud',
    ready,
    role: session ? role : null,

    signIn: async (r, pin) => {
      const email = ACCOUNT_EMAIL[r]
      if (!email) return '.env 에 계정 이메일이 없어요'
      const { error } = await sb.auth.signInWithPassword({ email, password: pin })
      return error ? '비밀번호가 맞지 않아요' : null
    },
    signOut: async () => {
      await sb.auth.signOut()
    },

    toggleCheck: (date, idx) => {
      const cur = data.checks[date] ?? []
      const items = cur.includes(idx) ? cur.filter((i) => i !== idx) : [...cur, idx]
      setData((d) => ({ ...d, checks: { ...d.checks, [date]: items } }))
      sb.from('day_checks')
        .upsert({ date, items })
        .then(({ error }) => error && console.error(error))
    },

    submitRequest: async (date, memo, photo) => {
      let photo_path: string | null = null
      if (photo) {
        const blob = await (await fetch(photo)).blob()
        photo_path = `${date}/${crypto.randomUUID()}.jpg`
        const up = await sb.storage.from('proofs').upload(photo_path, blob, { contentType: 'image/jpeg' })
        if (up.error) fail(up.error)
      }
      const { error } = await sb.from('workout_requests').insert({ date, memo, photo_path })
      if (error) fail(error.code === '23505' ? new Error('이 날은 이미 요청했어요') : error)
      await reload()
    },

    review: async (id, approve, comment) => {
      await rpc('review_request', { req_id: id, approve, note: comment })
    },

    openBox: async (useFree = false) => {
      const row = (await rpc('open_box', useFree ? { use_free: true } : undefined)) as RewardRow | null
      return row ? rowToReward(row) : null
    },

    checkIn: async () => {
      if (!session) return null
      const { data: out, error } = await sb.rpc('check_in')
      if (error) {
        // update-v8.sql 전이면 조용히 넘어가요 (오류 창 없이)
        console.error(error)
        return null
      }
      await reload()
      return out as CheckInResult
    },

    playGame: async (game, choice) => {
      return (await rpc('play_game', { p_game: game, p_choice: choice ?? null })) as GameResult
    },

    resetGame: async () => {
      await rpc('reset_game')
    },

    todayQuiz: async () => {
      const { data: out, error } = await sb.rpc('today_quiz')
      if (error) fail(error)
      return (out as { topic: string; question: string } | null) ?? null
    },

    saveDaily: async (nums, games) => {
      const results = await Promise.all([
        ...Object.entries(nums).map(([key, value]) => sb.from('settings').update({ value }).eq('key', key)),
        ...Object.entries(games).map(([game, prizes]) => sb.from('game_config').update({ prizes }).eq('game', game)),
      ])
      const err = results.find((r) => r.error)?.error
      if (err) fail(err)
      await reload()
    },

    requestCoupon: async (id, wantDate) => {
      await rpc('request_coupon', { coupon_id: id, want: wantDate })
    },

    resolveCoupon: async (id, accept) => {
      await rpc('resolve_coupon', { coupon_id: id, accept })
    },

    grant: async (amount, reason) => {
      const { error } = await sb.from('point_ledger').insert({ amount, reason })
      if (error) fail(error)
      await reload()
    },

    deleteRequest: async (id) => {
      const { error, count } = await sb.from('workout_requests').delete({ count: 'exact' }).eq('id', id)
      if (error) fail(error)
      if (!count) fail(new Error('지울 수 없어요 (승인된 요청이거나 권한이 없어요. update-v3.sql 을 실행했는지 확인해 주세요)'))
      await reload()
    },

    moveWorkout: async (from, to) => {
      await rpc('move_workout', { src: from, dst: to })
    },

    cancelCouponRequest: async (id) => {
      await rpc('cancel_coupon_request', { coupon_id: id })
    },

    deleteCoupon: async (id) => {
      await rpc('delete_coupon', { coupon_id: id })
    },

    saveReward: async (r) => {
      const { error } = await sb.from('rewards').upsert({
        id: r.id || `r${crypto.randomUUID().slice(0, 8)}`,
        name: r.name,
        description: r.desc,
        grade: r.grade,
        weight: r.weight,
        stub: r.stub,
        refund: r.refund ?? null,
        active: true,
      })
      if (error) fail(error)
      await reload()
    },

    removeReward: async (id) => {
      const { error } = await sb.from('rewards').update({ active: false }).eq('id', id)
      if (error) fail(error)
      await reload()
    },

    giftCoupon: async (rewardId) => {
      await rpc('gift_coupon', { rid: rewardId })
    },

    saveWeights: async (weights) => {
      const results = await Promise.all(
        Object.entries(weights).map(([id, weight]) => sb.from('rewards').update({ weight }).eq('id', id)),
      )
      const err = results.find((r) => r.error)?.error
      if (err) fail(err)
      await reload()
    },
  }
}
