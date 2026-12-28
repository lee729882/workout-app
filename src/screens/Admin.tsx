import { useState } from 'react'
import { GodBody, PigBody } from '../components/Characters'
import InstallBanner from '../components/InstallBanner'
import PushCard from '../components/PushCard'
import { movesFor } from '../data/routines'
import { setsDone } from '../lib/checks'
import { fromKey, longLabel, shortLabel, timeLabel, toKey, todayKey, weekStart } from '../lib/date'
import { gameStatus, useStore, type CouponStatus, type WorkoutRequest } from '../lib/store'
import { Ticket } from './Coupons'
import { DAILY_LABEL, DEFAULT_DAILY, GAME_META, GAME_ORDER, expectedPoints, type DailyKey, type GameId, type Prize } from '../data/daily'
import { eul } from '../lib/text'
import { IconMenu, IconNext, IconTrash } from '../components/Icons'
import SettingsSheet from '../components/Settings'
import { workoutTitle } from '../lib/title'
import { EXTRA_POINTS, GRADE_COLOR, GRADE_LABEL, POINTS_PER_WORKOUT, WEEKLY_GOAL, percent, type Grade, type Reward } from '../data/rewards'

/** 관리자: 상품 추가/수정/빼기 + 확률 조정 */
export function AdminShop() {
  const { shopRewards: rewards, saveWeights, mode } = useStore()
  const [draft, setDraft] = useState<Record<string, number>>(() => Object.fromEntries(rewards.map((r) => [r.id, r.weight])))
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  const [editing, setEditing] = useState<Reward | 'new' | null>(null)
  const [newGrade, setNewGrade] = useState<Grade>('common')

  const preview = rewards.map((r) => ({ ...r, weight: draft[r.id] ?? r.weight }))
  const changed = rewards.some((r) => (draft[r.id] ?? r.weight) !== r.weight)
  const set = (id: string, v: number) => {
    setSaved(false)
    setDraft((d) => ({ ...d, [id]: Math.max(0, Math.min(999, Math.round(v))) }))
  }

  return (
    <main className="screen">
      <h1 className="title">상점 설정</h1>
      <p className="muted small" style={{ margin: '-8px 0 0', lineHeight: 1.6 }}>
        상품 이름을 누르면 고치거나 뺄 수 있어요. 숫자끼리의 <b>비율</b>로 뽑고, 오른쪽이 실제 확률이에요.
      </p>

      {(['legend', 'rare', 'common'] as Grade[]).map((g) => (
        <div key={g} className="card" style={{ padding: '10px 16px' }}>
          <div className="between">
            <h2 className="h2" style={{ color: GRADE_COLOR[g] }}>{GRADE_LABEL[g]}</h2>
            <button
              className="btn sm ghost"
              onClick={() => {
                setNewGrade(g)
                setEditing('new')
              }}
            >
              상품 추가
            </button>
          </div>
          {preview.filter((r) => r.grade === g).length === 0 && <div className="muted small" style={{ padding: '10px 0 2px' }}>상품이 없어요</div>}
          {preview
            .filter((r) => r.grade === g)
            .map((r) => (
              // 이름 한 줄 + 숫자 조절 한 줄 (좁은 화면에서도 이름이 안 꺾여요)
              <div key={r.id} style={{ padding: '10px 0 8px', borderBottom: '1px solid var(--line)' }}>
                <div className="between" style={{ marginBottom: 6 }}>
                  <button
                    onClick={() => setEditing(rewards.find((x) => x.id === r.id) ?? null)}
                    style={{ flex: 1, minWidth: 0, minHeight: 40, fontSize: 16, fontWeight: 700, textAlign: 'left', background: 'none', border: 0, padding: 0, color: 'var(--ink)' }}
                  >
                    {r.refund ? `꽝 (${r.refund}P 돌려줌)` : r.name}
                  </button>
                  <span style={{ fontWeight: 700, fontSize: 16, whiteSpace: 'nowrap' }}>{percent(r.weight, preview)}%</span>
                </div>
                <div className="row" style={{ gap: 8, justifyContent: 'flex-end' }}>
                  <span className="muted" style={{ fontSize: 14, marginRight: 'auto' }}>뽑힐 숫자</span>
                <button className="btn sm ghost" aria-label={`${r.name} 줄이기`} style={{ padding: '0 14px' }} onClick={() => set(r.id, r.weight - 1)}>−</button>
                <input
                  type="number"
                  inputMode="numeric"
                  aria-label={`${r.name} 가중치`}
                  value={r.weight}
                  onChange={(e) => set(r.id, Number(e.target.value) || 0)}
                  className="num-input"
                />
                <button className="btn sm ghost" aria-label={`${r.name} 늘리기`} style={{ padding: '0 14px' }} onClick={() => set(r.id, r.weight + 1)}>+</button>
                </div>
              </div>
            ))}
        </div>
      ))}

      <button
        className="btn"
        disabled={!changed || busy || preview.every((r) => r.weight === 0)}
        onClick={async () => {
          setBusy(true)
          try {
            await saveWeights(draft)
            setSaved(true)
          } catch {
            /* 오류 창은 저장소에서 보여줘요 */
          } finally {
            setBusy(false)
          }
        }}
      >
        {busy ? '저장 중' : saved && !changed ? '저장했어요' : '저장하기'}
      </button>
      <p className="muted" style={{ fontSize: 14, margin: 0 }}>
        저장하면 운동러 상점에 바로 반영돼요.{mode === 'local' ? ' (임시 모드: 이 기기에만 저장)' : ''}
      </p>

      <DailySettings />
      <CouponManager />
      {editing && (
        <RewardSheet
          reward={editing === 'new' ? { id: '', name: '', desc: '', grade: newGrade, weight: 10, stub: '' } : editing}
          onClose={() => {
            // 창에서 고친 숫자가 위 목록의 임시 값에 가려지지 않게
            if (editing !== 'new') {
              setDraft((d) => {
                const n = { ...d }
                delete n[editing.id]
                return n
              })
            }
            setEditing(null)
          }}
        />
      )}
    </main>
  )
}

/** 관리자: 출석·게임 숫자 */
function DailySettings() {
  const { nums, games, saveDaily } = useStore()
  const keys = Object.keys(DEFAULT_DAILY) as DailyKey[]
  const [n, setN] = useState<Record<DailyKey, number>>(() => Object.fromEntries(keys.map((k) => [k, nums[k] ?? DEFAULT_DAILY[k]])) as Record<DailyKey, number>)
  const [g, setG] = useState<Record<GameId, Prize[]>>(() => ({ ...games }))
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  const clamp = (v: number) => Math.max(0, Math.min(999, Math.round(v || 0)))
  const setPrize = (game: GameId, i: number, field: 'points' | 'weight', v: number) => {
    setSaved(false)
    setG((cur) => ({ ...cur, [game]: cur[game].map((p, j) => (j === i ? { ...p, [field]: clamp(v) } : p)) }))
  }
  const daily = (g.scratch.length ? expectedPoints(g.scratch) : 0) // 스크래치 기준 대략
  const perDay = n.attend_points + n.both_attend_bonus + daily

  const num = (value: number, onChange: (v: number) => void, label: string) => (
    <input
      type="number"
      inputMode="numeric"
      aria-label={label}
      value={value}
      onChange={(e) => {
        setSaved(false)
        onChange(clamp(Number(e.target.value)))
      }}
      className="num-input"
    />
  )

  return (
    <>
      <h2 className="title" style={{ marginTop: 26 }}>출석 · 게임 설정</h2>
      <p className="muted small" style={{ margin: '-8px 0 0', lineHeight: 1.5 }}>
        하루 평균 약 <b>{perDay.toFixed(1)}P</b> (출석 + 둘 다 출석 + 게임). 운동 포인트보다 작게 두는 걸 추천해요.
      </p>
      <div className="card" style={{ padding: '6px 16px' }}>
        {keys.map((k) => (
          <div key={k} className="between" style={{ padding: '8px 0', borderBottom: '1px solid var(--line)' }}>
            <span style={{ fontSize: 14 }}>{DAILY_LABEL[k]}</span>
            {num(n[k], (v) => setN((c) => ({ ...c, [k]: k === 'streak_goal' ? Math.max(v, 1) : v })), DAILY_LABEL[k])}
          </div>
        ))}
      </div>
      {GAME_ORDER.map((game) => (
        <div key={game} className="card" style={{ padding: '10px 16px' }}>
          <div className="between">
            <span style={{ fontWeight: 700 }}>{GAME_META[game].title}</span>
            <span className="muted" style={{ fontSize: 14 }}>{game === 'ox' ? '정답/오답 포인트' : `평균 ${expectedPoints(g[game]).toFixed(1)}P`}</span>
          </div>
          <div className="row muted" style={{ fontSize: 13, padding: '6px 0 0', gap: 8 }}>
            <span style={{ flex: 1 }}>{game === 'wheel' ? '칸 (시계 방향)' : '결과'}</span>
            <span style={{ width: 60, textAlign: 'center' }}>포인트</span>
            {game !== 'ox' && <span style={{ width: 60, textAlign: 'center' }}>뽑힐 숫자</span>}
            {game !== 'ox' && <span style={{ width: 44, textAlign: 'right' }}>확률</span>}
          </div>
          {g[game].map((p, i) => {
            const total = g[game].reduce((s, x) => s + x.weight, 0)
            return (
              <div key={i} className="row" style={{ padding: '6px 0', gap: 8 }}>
                <span style={{ flex: 1, fontSize: 14 }}>{p.kind === 'discount' ? '상자 할인권' : p.label}</span>
                {p.kind === 'discount' ? <span style={{ width: 60, textAlign: 'center' }} className="muted">-</span> : num(p.points, (v) => setPrize(game, i, 'points', v), `${p.label} 포인트`)}
                {game !== 'ox' && num(p.weight, (v) => setPrize(game, i, 'weight', v), `${p.label} 뽑힐 숫자`)}
                {game !== 'ox' && <span style={{ width: 44, textAlign: 'right', fontSize: 13, fontWeight: 700 }}>{total ? Math.round((p.weight / total) * 100) : 0}%</span>}
              </div>
            )
          })}
        </div>
      ))}
      <button
        className="btn"
        disabled={busy}
        onClick={async () => {
          setBusy(true)
          try {
            // 숫자만 바뀌니 라벨도 포인트에 맞춰 바꿔요 (예: 3P → 5P)
            const fixed = Object.fromEntries(
              GAME_ORDER.map((game) => [game, g[game].map((p) => (game === 'ox' || p.kind ? p : { ...p, label: p.points ? `${p.points}P` : '꽝' }))]),
            ) as Record<GameId, Prize[]>
            await saveDaily(n, fixed)
            setG(fixed)
            setSaved(true)
          } catch {
            /* 오류 창은 저장소에서 */
          } finally {
            setBusy(false)
          }
        }}
      >
        {busy ? '저장 중' : saved ? '저장했어요' : '출석 · 게임 설정 저장'}
      </button>
    </>
  )
}

/** 박스 없이 쿠폰 선물하기 */
function GiftSheet({ onClose }: { onClose: () => void }) {
  const { shopRewards, giftCoupon } = useStore()
  const [busy, setBusy] = useState(false)
  const list = shopRewards.filter((r) => !r.refund)

  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="쿠폰 선물하기" onClick={(e) => e.stopPropagation()}>
        <h2 className="title">쿠폰 선물하기</h2>
        <p className="muted small" style={{ margin: 0 }}>고르면 운동러 쿠폰함에 바로 들어가고 알림이 가요. 생일이나 특별한 날에 써요.</p>
        <div className="list">
        {(['legend', 'rare', 'common'] as Grade[]).map((g) =>
          list
            .filter((r) => r.grade === g)
            .map((r) => (
              <button
                key={r.id}
                disabled={busy}
                onClick={async () => {
                  if (!window.confirm(`${r.name}${eul(r.name)} 선물할까요?`)) return
                  setBusy(true)
                  try {
                    await giftCoupon(r.id)
                    onClose()
                  } catch {
                    setBusy(false)
                  }
                }}
              >
                <b>{r.name}</b>
                <span style={{ color: GRADE_COLOR[g], fontWeight: 800 }}>{GRADE_LABEL[g]}</span>
              </button>
            )),
        )}
        </div>
        <button className="btn ghost" onClick={onClose}>닫기</button>
      </div>
    </div>
  )
}

/** 상품 추가/수정 창 */
function RewardSheet({ reward, onClose }: { reward: Reward; onClose: () => void }) {
  const { saveReward, removeReward } = useStore()
  const [r, setR] = useState(reward)
  const [busy, setBusy] = useState(false)
  const isNew = !reward.id
  const isMiss = !!reward.refund
  const ok = r.name.trim() && r.stub.trim() && r.weight >= 0

  const run = async (fn: () => Promise<void>) => {
    setBusy(true)
    try {
      await fn()
      onClose()
    } catch {
      setBusy(false)
    }
  }

  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={isNew ? '상품 추가' : '상품 고치기'} onClick={(e) => e.stopPropagation()}>
        <h2 className="title">{isNew ? '상품 추가' : '상품 고치기'}</h2>
        {!isMiss && (
          <div className="row" role="radiogroup" aria-label="등급" style={{ gap: 6 }}>
            {(['common', 'rare', 'legend'] as Grade[]).map((g) => (
              <button
                key={g}
                role="radio"
                aria-checked={r.grade === g}
                className="chip solid"
                onClick={() => setR({ ...r, grade: g })}
                style={{ flex: 1, justifyContent: 'center', minHeight: 48, background: r.grade === g ? GRADE_COLOR[g] : '#fff', color: r.grade === g ? '#fff' : 'var(--ink)', boxShadow: r.grade === g ? 'none' : 'inset 0 0 0 2px var(--line-2)', fontSize: 16, border: 0 }}
              >
                {GRADE_LABEL[g]}
              </button>
            ))}
          </div>
        )}
        <label className="field">
          이름
          <input value={r.name} maxLength={20} onChange={(e) => setR({ ...r, name: e.target.value })} placeholder="예: 손편지 받기권" />
        </label>
        <label className="field">
          쿠폰 왼쪽에 크게 적힐 말 (6자 이내)
          <input value={r.stub} maxLength={6} onChange={(e) => setR({ ...r, stub: e.target.value })} placeholder="예: 편지" />
        </label>
        <label className="field">
          설명
          <input value={r.desc} maxLength={40} onChange={(e) => setR({ ...r, desc: e.target.value })} placeholder="예: 정성 가득 손편지 한 통" />
        </label>
        <label className="field">
          뽑힐 숫자 (가중치)
          <input type="number" inputMode="numeric" value={r.weight} onChange={(e) => setR({ ...r, weight: Math.max(0, Math.min(999, Math.round(Number(e.target.value) || 0))) })} />
        </label>
        <div className="row">
          {!isNew && !isMiss && (
            <button
              className="btn ghost"
              style={{ flex: 1, color: 'var(--stamp)', boxShadow: 'inset 0 0 0 2px var(--stamp)' }}
              disabled={busy}
              onClick={() => {
                if (window.confirm(`${reward.name}${eul(reward.name)} 상점에서 뺄까요? 이미 받은 쿠폰은 그대로 남아요.`)) run(() => removeReward(reward.id))
              }}
            >
              상점에서 빼기
            </button>
          )}
          <button className="btn" style={{ flex: 2 }} disabled={!ok || busy} onClick={() => run(() => saveReward({ ...r, name: r.name.trim(), stub: r.stub.trim(), desc: r.desc.trim() }))}>
            {busy ? '저장 중' : isNew ? '추가하기' : '저장하기'}
          </button>
        </div>
        <button className="btn ghost" style={{ minHeight: 44 }} onClick={onClose}>닫기</button>
      </div>
    </div>
  )
}

const COUPON_TABS: { id: CouponStatus; label: string }[] = [
  { id: 'owned', label: '가진 것' },
  { id: 'requested', label: '기다리는 중' },
  { id: 'used', label: '쓴 것' },
]

/** 관리자: 운동러 쿠폰 전체 보기 · 아무 쿠폰이나 지우기 */
function CouponManager() {
  const { coupons, deleteCoupon, rewardOf } = useStore()
  const [tab, setTab] = useState<CouponStatus>('owned')
  const list = coupons.filter((c) => c.status === tab).reverse()

  return (
    <>
      <h2 className="title" style={{ marginTop: 26 }}>운동러 쿠폰 관리</h2>
      <p className="muted small" style={{ margin: '-8px 0 0' }}>잘못 나왔거나 정리하고 싶은 쿠폰을 바로 지울 수 있어요. 지우면 되돌릴 수 없어요.</p>
      <div className="seg" role="tablist">
        {COUPON_TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}>
            {t.label} {coupons.filter((c) => c.status === t.id).length}
          </button>
        ))}
      </div>
      {list.length === 0 && <div className="empty">비어 있어요</div>}
      {list.map((c) => (
        <Ticket
          key={c.id}
          coupon={c}
          action={
            <button
              className="btn sm ghost"
              onClick={() => {
                const name = rewardOf(c)?.name ?? '쿠폰'
                if (!window.confirm(`${name}${eul(name)} 지울까요? 운동러 쿠폰함에서도 사라지고 되돌릴 수 없어요.`)) return
                deleteCoupon(c.id).catch(() => undefined)
              }}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
            >
              <IconTrash size={16} /> 삭제
            </button>
          }
        />
      ))}
    </>
  )
}

/** 관리자 홈: 숫자 한눈에 + 다가오는 쿠폰 약속 + 확인할 것 */
export function AdminApprove({ onGo }: { onGo?: (tab: string) => void }) {
  const store = useStore()
  const { requests, coupons, resolveCoupon, deleteCoupon, balance, hasWorkout, rewardOf, attendance, streak, resetGame } = store
  const [gifting, setGifting] = useState(false)
  const [resetting, setResetting] = useState(false)
  const [menu, setMenu] = useState(false)
  const today = todayKey()
  const attendedToday = attendance.some((a) => a.role === 'user' && a.date === today)
  const game = gameStatus(store, today)
  const playedToday = game.plays[0]
  const giveAgain = async () => {
    if (!window.confirm('운동러가 오늘의 게임을 한 번 더 할 수 있게 해줄까요?')) return
    setResetting(true)
    try {
      await resetGame()
    } catch {
      /* 안내는 이미 떴어요 */
    } finally {
      setResetting(false)
    }
  }
  const pending = requests.filter((r) => r.status === 'pending')
  const couponReqs = coupons.filter((c) => c.status === 'requested')

  const wk = weekStart(today)
  const weekDone = new Set(requests.filter((r) => r.status === 'approved' && weekStart(r.date) === wk && hasWorkout(r.date)).map((r) => r.date)).size
  // 날짜가 정해진 쿠폰 중 오늘 이후 (요청 중인 것도 포함)
  const upcoming = coupons
    .filter((c) => c.wantDate && c.wantDate >= today && (c.status === 'used' || c.status === 'requested'))
    .sort((a, b) => (a.wantDate! < b.wantDate! ? -1 : 1))
    .slice(0, 4)
  const dday = (d: string) => {
    const n = Math.round((fromKey(d).getTime() - fromKey(today).getTime()) / 86400000)
    return n === 0 ? 'D-day' : `D-${n}`
  }

  const total = pending.length + couponReqs.length
  const gameText = !playedToday ? '오늘은 아직 안 했어요' : playedToday.points ? `오늘 ${playedToday.points}P 받았어요` : `오늘은 ${playedToday.label}`

  return (
    <main style={{ paddingBottom: 'calc(84px + var(--safe-b))' }}>
      <div className="scene" style={{ background: 'var(--sky)', color: 'var(--ink)' }}>
        <svg viewBox="0 20 390 226" aria-hidden="true" style={{ display: 'block', width: '100%', height: 'auto' }}>
          <g fill="#fff"><ellipse cx="60" cy="98" rx="38" ry="12" /><ellipse cx="86" cy="88" rx="24" ry="13" /><ellipse cx="288" cy="232" rx="104" ry="30" /><ellipse cx="238" cy="216" rx="44" ry="26" /><ellipse cx="330" cy="214" rx="46" ry="28" /></g>
          <GodBody x={228} y={74} s={0.98} />
          <path d="M0 250 V236 Q100 220 210 250 Z" fill="#fff" />
        </svg>
        <div className="scene-bar">
          <span>{longLabel(today)}</span>
          <button className="icon-btn" aria-label="메뉴" onClick={() => setMenu(true)}><IconMenu /></button>
        </div>
        <h1 className="title" style={{ position: 'absolute', left: 20, bottom: 34, fontSize: 28 }}>
          {total ? <>확인할 게<br />{total}개 있어요</> : <>지금은<br />한가해요</>}
        </h1>
      </div>

      <div className="screen under" style={{ paddingTop: 16, paddingBottom: 20 }}>
        {pending.map((r) => <RequestCard key={r.id} req={r} />)}

        {couponReqs.length > 0 && <h2 className="h2">쿠폰 쓰고 싶대요</h2>}
        {couponReqs.map((c) => (
          <Ticket
            key={c.id}
            coupon={c}
            action={
              <span>
                <button
                  className="icon-btn"
                  aria-label="쿠폰 삭제"
                  title="쿠폰 삭제"
                  onClick={() => {
                    if (!window.confirm('이 쿠폰을 아예 지울까요? 운동러 쿠폰함에서도 사라지고 되돌릴 수 없어요.')) return
                    deleteCoupon(c.id).catch(() => undefined)
                  }}
                  style={{ width: 36, color: 'var(--muted)' }}
                >
                  <IconTrash size={18} />
                </button>
                <button className="btn sm ghost" style={{ padding: '0 10px' }} onClick={() => resolveCoupon(c.id, false).catch(() => undefined)}>다음에</button>
                <button className="btn sm" onClick={() => resolveCoupon(c.id, true).catch(() => undefined)}>좋아</button>
              </span>
            }
          />
        ))}

        <div className="halves" style={{ borderTop: total ? undefined : 0 }}>
          <div><b>이번 주 운동 {weekDone}/{WEEKLY_GOAL}</b><span>{weekDone >= WEEKLY_GOAL ? '보너스 받았어요' : `${WEEKLY_GOAL - weekDone}번 더 하면 보너스`}</span></div>
          <div><b>출석 {streak.count}일째</b><span>{attendedToday ? '오늘 들어왔어요' : '오늘 아직 안 왔어요'}</span></div>
        </div>

        <div className="list" style={{ borderTop: 0, marginTop: -16 }}>
          <button onClick={() => onGo?.('points')}><b>포인트 주기</b><span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>지금 {balance}P<IconNext size={18} /></span></button>
          <button onClick={() => setGifting(true)}><b>쿠폰 선물하기</b><IconNext size={18} /></button>
          {playedToday && !game.canPlay ? (
            <button onClick={giveAgain} disabled={resetting}><b>게임 한 번 더 주기</b><span>{gameText}</span></button>
          ) : (
            <div><b>오늘의 게임</b><span>{game.extra ? '한 번 더 줬어요. 아직 안 했어요' : gameText}</span></div>
          )}
        </div>

        {upcoming.length > 0 && (
          <div>
            <h2 className="h2" style={{ marginBottom: 8 }}>다가오는 약속</h2>
            <div className="list">
              {upcoming.map((c) => (
                <div key={c.id}>
                  <div>
                    <b>{rewardOf(c)?.name ?? '쿠폰'}</b>
                    <div className="muted small" style={{ marginTop: 3 }}>{shortLabel(c.wantDate!)}{c.status === 'requested' ? ', 아직 수락 전' : ''}</div>
                  </div>
                  <b style={{ color: 'var(--stamp)', whiteSpace: 'nowrap' }}>{dday(c.wantDate!)}</b>
                </div>
              ))}
            </div>
          </div>
        )}
        <InstallBanner />
        <PushCard who="admin" />
      </div>
      {gifting && <GiftSheet onClose={() => setGifting(false)} />}
      {menu && <SettingsSheet onClose={() => setMenu(false)} />}
    </main>
  )
}

function RequestCard({ req }: { req: WorkoutRequest }) {
  const { review, checks, deleteRequest, planOn, hasWorkout } = useStore()
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  const decide = (approve: boolean) => {
    setBusy(true)
    review(req.id, approve, comment.trim()).catch(() => setBusy(false))
  }
  const remove = () => {
    if (!window.confirm('이 요청을 지울까요? 포인트는 주지 않고, 운동러는 다시 요청할 수 있어요.')) return
    setBusy(true)
    deleteRequest(req.id).catch(() => setBusy(false))
  }
  const plan = planOn(req.date)
  const moveCount = plan ? movesFor(plan).length : 0
  const done = setsDone(checks[req.date] ?? [], moveCount)
  const isStrength = plan && ['upper', 'lower', 'upperWalk', 'lowerWalk'].includes(plan.kind)
  const extra = !hasWorkout(req.date)
  const pts = extra ? EXTRA_POINTS : POINTS_PER_WORKOUT

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14, paddingBottom: 18, borderBottom: '1px solid var(--line)' }}>
      {req.photo && <img src={req.photo} alt="인증 사진" style={{ display: 'block', width: '100%', maxHeight: 280, objectFit: 'cover', borderRadius: 16 }} />}
      <div className="between" style={{ alignItems: 'flex-start' }}>
        <div>
          <h2 className="h2" style={{ fontSize: 20 }}>{extra ? '쉬는 날인데 운동했대요' : plan ? workoutTitle(plan) : '운동했대요'}</h2>
          <div className="muted small" style={{ marginTop: 4, lineHeight: 1.5 }}>
{[isStrength && !extra && (done >= moveCount * 3 ? `${done}세트 다 했어요` : `${moveCount * 3}세트 중 ${done}세트`), !req.photo && '사진 없음', plan?.origin && `${shortLabel(plan.origin)}에서 옮김`].filter(Boolean).join(' · ')}
            <div>{shortLabel(req.date)} {timeLabel(req.createdAt)}</div>
          </div>
        </div>
        <button className="icon-btn" aria-label="요청 삭제" title="요청 삭제" disabled={busy} onClick={remove} style={{ color: 'var(--muted)', margin: '-8px -10px 0 0' }}><IconTrash /></button>
      </div>
      {req.memo && <div style={{ background: 'var(--paper-2)', borderRadius: 14, padding: '12px 14px', fontSize: 16, lineHeight: 1.55 }}>{req.memo}</div>}
      <label className="field">
        한마디 (홈에서 신님 말풍선으로 보여요)
        <input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="오늘도 최고! 팔뚝 멋있다" />
      </label>
      <div className="row">
        <button className="btn ghost" style={{ flex: 1 }} disabled={busy} onClick={() => decide(false)}>다시</button>
        <button className="btn" style={{ flex: 2 }} disabled={busy} onClick={() => decide(true)}>승인하고 {pts}P</button>
      </div>
    </div>
  )
}

export function AdminPoints() {
  const { ledger, balance, grant } = useStore()
  // 숫자는 직접 입력 (1P 단위), 지급/차감은 따로 골라요
  const [give, setGive] = useState(true)
  const [text, setText] = useState('10')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const n = Math.min(Number.parseInt(text, 10) || 0, 9999)
  const amount = give ? n : -n

  const send = async () => {
    if (!give && n > balance && !window.confirm(`잔액(${balance}P)보다 많이 빼면 마이너스가 돼요. 그래도 ${n}P 뺄까요?`)) return
    setBusy(true)
    try {
      await grant(amount, reason.trim())
      setReason('')
    } catch {
      /* 안내는 이미 떴어요 */
    } finally {
      setBusy(false)
    }
  }

  const seg = (on: boolean) => ({
    minHeight: 50,
    border: 0,
    fontWeight: 800,
    fontSize: 16,
    background: on ? 'var(--green)' : 'transparent',
    color: on ? '#fff' : 'var(--green-2)',
  })

  return (
    <main style={{ paddingBottom: 'calc(84px + var(--safe-b))' }}>
      <div className="scene" style={{ background: 'var(--sky)', color: 'var(--ink)', height: 'calc(178px + var(--safe-t))', padding: 'calc(24px + var(--safe-t)) 20px 0' }}>
        <h1 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>운동러가 가진 포인트</h1>
        <div className="hand" style={{ fontSize: 74, lineHeight: 1.2, marginTop: 8 }}>{balance}</div>
        <svg viewBox="0 0 120 100" width="150" height="125" aria-hidden="true" style={{ position: 'absolute', right: 10, bottom: 0, display: 'block' }}><PigBody y={4} /></svg>
      </div>

      <div className="screen under" style={{ paddingBottom: 20 }}>
        <div role="radiogroup" aria-label="주기 또는 빼기" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', borderRadius: 16, overflow: 'hidden', background: 'var(--mint)' }}>
          <button role="radio" aria-checked={give} style={seg(give)} onClick={() => setGive(true)}>주기</button>
          <button role="radio" aria-checked={!give} style={seg(!give)} onClick={() => setGive(false)}>빼기</button>
        </div>
        <label style={{ display: 'flex', alignItems: 'baseline', gap: 8, borderBottom: '2px solid var(--ink)' }}>
          <input
            inputMode="numeric"
            pattern="[0-9]*"
            value={text}
            onChange={(e) => setText(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))}
            onFocus={(e) => e.target.select()}
            aria-label="포인트"
            style={{ flex: 1, minWidth: 0, height: 64, border: 0, padding: 0, background: 'none', fontSize: 46, fontWeight: 900 }}
          />
          <span style={{ fontSize: 26, fontWeight: 900 }}>P</span>
        </label>
        {/* 자주 쓰는 숫자는 눌러서 바로 */}
        <div className="row" style={{ gap: 6 }}>
          {[1, 5, 10, 30, 50].map((v) => (
            <button key={v} className="chip" onClick={() => setText(String(v))} style={{ flex: 1, justifyContent: 'center', border: 0, minHeight: 44, fontSize: 16, background: n === v ? 'var(--mint)' : 'var(--paper-2)', fontWeight: n === v ? 800 : 500 }}>{v}</button>
          ))}
        </div>
        <label className="field">
          이유
          <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder={give ? '예: 비 오는데 밖에서 뜀' : '예: 약속 안 지킴'} />
        </label>
        <button className={give ? 'btn' : 'btn dark'} disabled={busy || n === 0 || !reason.trim()} onClick={send}>
          {n === 0 ? '포인트를 입력해 주세요' : give ? `${n}P 주기` : `${n}P 빼기`}
        </button>

        <div style={{ marginTop: 12 }}>
          <h2 className="h2" style={{ marginBottom: 8 }}>내역</h2>
          <div className="list">
            {ledger.length === 0 && <div className="muted">아직 내역이 없어요</div>}
            {[...ledger].reverse().map((e) => (
              <div key={e.id}>
                <div>
                  <b style={{ fontWeight: 700 }}>{e.reason}</b>
                  <div className="muted small" style={{ marginTop: 3 }}>{shortLabel(toKey(new Date(e.at)))} {timeLabel(e.at)}</div>
                </div>
                <b style={{ fontSize: 18, whiteSpace: 'nowrap', color: e.amount >= 0 ? 'var(--ink)' : 'var(--stamp)' }}>{e.amount > 0 ? '+' : ''}{e.amount}</b>
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  )
}
