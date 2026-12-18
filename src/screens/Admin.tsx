import { useState } from 'react'
import { God, Pig } from '../components/Avatars'
import InstallBanner from '../components/InstallBanner'
import PushCard from '../components/PushCard'
import { KIND_LABEL } from '../data/plan'
import { movesFor, repsOf } from '../data/routines'
import { setsDone } from '../lib/checks'
import { fromKey, longLabel, shortLabel, timeLabel, toKey, todayKey, weekStart } from '../lib/date'
import { gameStatus, useStore, type CouponStatus, type WorkoutRequest } from '../lib/store'
import { Ticket } from './Coupons'
import { DAILY_LABEL, DEFAULT_DAILY, GAME_META, GAME_ORDER, expectedPoints, type DailyKey, type GameId, type Prize } from '../data/daily'
import { eul } from '../lib/text'
import { IconTrash } from '../components/Icons'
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
      <p className="muted small" style={{ margin: '-6px 0 0', lineHeight: 1.5 }}>
        상품 이름을 누르면 고치거나 뺄 수 있어요. 숫자끼리의 <b>비율</b>로 뽑고, 오른쪽이 실제 확률이에요.
      </p>

      {(['legend', 'rare', 'common'] as Grade[]).map((g) => (
        <div key={g} className="card" style={{ padding: '10px 16px' }}>
          <div className="between">
            <span className="chip solid" style={{ background: GRADE_COLOR[g] }}>{GRADE_LABEL[g]}</span>
            <button
              className="btn sm ghost"
              style={{ minHeight: 32 }}
              onClick={() => {
                setNewGrade(g)
                setEditing('new')
              }}
            >
              ＋ 상품 추가
            </button>
          </div>
          {preview.filter((r) => r.grade === g).length === 0 && <div className="muted small" style={{ padding: '10px 0 2px' }}>상품이 없어요</div>}
          {preview
            .filter((r) => r.grade === g)
            .map((r) => (
              // 이름 한 줄 + 숫자 조절 한 줄 (좁은 화면에서도 이름이 안 꺾여요)
              <div key={r.id} style={{ padding: '10px 0 8px', borderBottom: '1.5px dashed var(--line)' }}>
                <div className="between" style={{ marginBottom: 6 }}>
                  <button
                    onClick={() => setEditing(rewards.find((x) => x.id === r.id) ?? null)}
                    style={{ flex: 1, minWidth: 0, fontSize: 15, fontWeight: 700, textAlign: 'left', background: 'none', border: 0, padding: 0, color: 'var(--ink)' }}
                  >
                    {r.refund ? `꽝 (${r.refund}P 환급)` : r.name} <span className="muted" style={{ fontSize: 12, fontWeight: 400 }}>✎ 고치기</span>
                  </button>
                  <span style={{ fontWeight: 700, fontSize: 16, whiteSpace: 'nowrap' }}>{percent(r.weight, preview)}%</span>
                </div>
                <div className="row" style={{ gap: 8, justifyContent: 'flex-end' }}>
                  <span className="muted" style={{ fontSize: 12, marginRight: 'auto' }}>뽑힐 숫자</span>
                <button className="btn sm ghost" aria-label={`${r.name} 줄이기`} style={{ padding: '0 10px' }} onClick={() => set(r.id, r.weight - 1)}>−</button>
                <input
                  type="number"
                  inputMode="numeric"
                  aria-label={`${r.name} 가중치`}
                  value={r.weight}
                  onChange={(e) => set(r.id, Number(e.target.value) || 0)}
                  style={{ width: 52, height: 36, textAlign: 'center', borderRadius: 10, border: '1.5px solid var(--line-2)', fontSize: 15, background: '#fffdf8' }}
                />
                <button className="btn sm ghost" aria-label={`${r.name} 늘리기`} style={{ padding: '0 10px' }} onClick={() => set(r.id, r.weight + 1)}>+</button>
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
        {busy ? '저장 중…' : saved && !changed ? '저장했어요 ✓' : '저장하기'}
      </button>
      <p className="muted" style={{ fontSize: 12, margin: 0 }}>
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
      style={{ width: 56, height: 34, textAlign: 'center', borderRadius: 10, border: '1.5px solid var(--line-2)', fontSize: 14, background: '#fffdf8' }}
    />
  )

  return (
    <>
      <h2 className="hand" style={{ fontSize: 28, margin: '18px 0 0' }}>출석 · 게임 설정</h2>
      <p className="muted small" style={{ margin: '-6px 0 0', lineHeight: 1.5 }}>
        하루 평균 약 <b>{perDay.toFixed(1)}P</b> (출석 + 둘 다 출석 + 게임). 운동 포인트보다 작게 두는 걸 추천해요.
      </p>
      <div className="card" style={{ padding: '6px 16px' }}>
        {keys.map((k) => (
          <div key={k} className="between" style={{ padding: '8px 0', borderBottom: '1.5px dashed var(--line)' }}>
            <span style={{ fontSize: 14 }}>{DAILY_LABEL[k]}</span>
            {num(n[k], (v) => setN((c) => ({ ...c, [k]: k === 'streak_goal' ? Math.max(v, 1) : v })), DAILY_LABEL[k])}
          </div>
        ))}
      </div>
      {GAME_ORDER.map((game) => (
        <div key={game} className="card" style={{ padding: '10px 16px' }}>
          <div className="between">
            <span style={{ fontWeight: 700 }}>{GAME_META[game].emoji} {GAME_META[game].title}</span>
            <span className="muted" style={{ fontSize: 12 }}>{game === 'ox' ? '정답/오답 포인트' : `평균 ${expectedPoints(g[game]).toFixed(1)}P`}</span>
          </div>
          <div className="row muted" style={{ fontSize: 11, padding: '6px 0 0', gap: 8 }}>
            <span style={{ flex: 1 }}>{game === 'wheel' ? '칸 (시계 방향)' : '결과'}</span>
            <span style={{ width: 56, textAlign: 'center' }}>포인트</span>
            {game !== 'ox' && <span style={{ width: 56, textAlign: 'center' }}>뽑힐 숫자</span>}
            {game !== 'ox' && <span style={{ width: 44, textAlign: 'right' }}>확률</span>}
          </div>
          {g[game].map((p, i) => {
            const total = g[game].reduce((s, x) => s + x.weight, 0)
            return (
              <div key={i} className="row" style={{ padding: '6px 0', gap: 8 }}>
                <span style={{ flex: 1, fontSize: 14 }}>{p.kind === 'discount' ? '박스 할인권' : p.label}</span>
                {p.kind === 'discount' ? <span style={{ width: 56, textAlign: 'center' }} className="muted">-</span> : num(p.points, (v) => setPrize(game, i, 'points', v), `${p.label} 포인트`)}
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
        {busy ? '저장 중…' : saved ? '저장했어요 ✓' : '출석 · 게임 설정 저장'}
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
        <h2 className="hand" style={{ fontSize: 28, margin: 0 }}>쿠폰 선물하기</h2>
        <p className="muted small" style={{ margin: 0 }}>고르면 운동러 쿠폰함에 바로 들어가고 알림이 가요. 생일이나 특별한 날에 써요.</p>
        {(['legend', 'rare', 'common'] as Grade[]).map((g) =>
          list
            .filter((r) => r.grade === g)
            .map((r) => (
              <button
                key={r.id}
                className="card row"
                disabled={busy}
                style={{ border: 0, gap: 12, padding: '12px 14px', textAlign: 'left' }}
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
                <span className="chip solid" style={{ background: GRADE_COLOR[g] }}>{GRADE_LABEL[g]}</span>
                <span style={{ flex: 1, fontSize: 15 }}>{r.name}</span>
                <span aria-hidden="true">🎁</span>
              </button>
            )),
        )}
        <button className="btn ghost" style={{ minHeight: 44 }} onClick={onClose}>닫기</button>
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
        <h2 className="hand" style={{ fontSize: 28, margin: 0 }}>{isNew ? '상품 추가' : '상품 고치기'}</h2>
        {!isMiss && (
          <div className="row" role="radiogroup" aria-label="등급" style={{ gap: 6 }}>
            {(['common', 'rare', 'legend'] as Grade[]).map((g) => (
              <button
                key={g}
                role="radio"
                aria-checked={r.grade === g}
                className="chip solid"
                onClick={() => setR({ ...r, grade: g })}
                style={{ background: r.grade === g ? GRADE_COLOR[g] : '#fff', boxShadow: r.grade === g ? 'inset 0 0 0 2px var(--brown)' : 'inset 0 0 0 1.5px var(--line-2)', fontSize: 14, padding: '6px 14px', border: 0 }}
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
            {busy ? '저장 중…' : isNew ? '추가하기' : '저장하기'}
          </button>
        </div>
        <button className="btn ghost" style={{ minHeight: 44 }} onClick={onClose}>닫기</button>
      </div>
    </div>
  )
}

const COUPON_TABS: { id: CouponStatus; label: string }[] = [
  { id: 'owned', label: '보유' },
  { id: 'requested', label: '요청 중' },
  { id: 'used', label: '사용 완료' },
]

/** 관리자: 운동러 쿠폰 전체 보기 · 아무 쿠폰이나 지우기 */
function CouponManager() {
  const { coupons, deleteCoupon, rewardOf } = useStore()
  const [tab, setTab] = useState<CouponStatus>('owned')
  const list = coupons.filter((c) => c.status === tab).reverse()

  return (
    <>
      <h2 className="hand" style={{ fontSize: 28, margin: '18px 0 0' }}>운동러 쿠폰 관리</h2>
      <p className="muted small" style={{ margin: '-6px 0 0' }}>잘못 나왔거나 정리하고 싶은 쿠폰을 바로 지울 수 있어요. 지우면 되돌릴 수 없어요.</p>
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

  return (
    <main className="screen">
      <InstallBanner />
      <PushCard who="admin" />
      <div className="row" style={{ gap: 10 }}>
        <span style={{ width: 44, height: 44, borderRadius: '50%', overflow: 'hidden', flex: 'none', boxShadow: '0 0 0 2px var(--butter)' }}>
          <God size={52} />
        </span>
        <span className="chip solid" style={{ background: 'var(--brown)', color: '#fff8ec' }}>관리자 모드</span>
        <span className="muted small">{longLabel(today)}</span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 8 }}>
        <div className="card" style={{ padding: '10px 12px' }}>
          <div className="muted" style={{ fontSize: 11 }}>확인할 것</div>
          <div className="hand" style={{ fontSize: 30, color: pending.length + couponReqs.length ? 'var(--stamp)' : 'var(--ink)' }}>{pending.length + couponReqs.length}</div>
        </div>
        <div className="card" style={{ padding: '10px 12px' }}>
          <div className="muted" style={{ fontSize: 11 }}>이번 주 운동</div>
          <div className="hand" style={{ fontSize: 30 }}>{weekDone}/{WEEKLY_GOAL}</div>
        </div>
        <button className="card" onClick={() => onGo?.('points')} style={{ padding: '10px 12px', border: 0, textAlign: 'left' }}>
          <div className="muted" style={{ fontSize: 11 }}>운동러 포인트</div>
          <div className="hand" style={{ fontSize: 30 }}>{balance}</div>
        </button>
      </div>

      <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
        <span className="chip solid" style={{ background: attendedToday ? '#e6f0d3' : '#fff', boxShadow: attendedToday ? 'none' : undefined }}>
          {attendedToday ? '✅ 운동러 오늘 출석' : '⏳ 운동러 아직 출석 전'}
        </span>
        <span className="chip">연속 출석 {streak.count}일</span>
        {playedToday && <span className="chip">🎮 오늘 게임 {playedToday.points ? `+${playedToday.points}P` : playedToday.label}</span>}
        {game.extra && <span className="chip" style={{ background: 'var(--note)' }}>🎁 한 번 더 줬어요 · 아직 안 함</span>}
        {playedToday && !game.canPlay && (
          <button className="chip" onClick={giveAgain} disabled={resetting} style={{ border: 0, cursor: 'pointer', background: 'var(--butter)', fontWeight: 700 }}>
            {resetting ? '…' : '🎮 한 번 더 주기'}
          </button>
        )}
      </div>

      {upcoming.length > 0 && (
        <div className="card" style={{ padding: '12px 16px' }}>
          <div style={{ fontWeight: 700, fontSize: 14, marginBottom: 4 }}>다가오는 약속</div>
          {upcoming.map((c) => {
            const r = rewardOf(c)
            return (
              <div key={c.id} className="row" style={{ padding: '8px 0', borderBottom: '1.5px dashed var(--line)', gap: 10 }}>
                <span className="chip solid" style={{ background: r ? GRADE_COLOR[r.grade] : '#fff' }}>{shortLabel(c.wantDate!).split(' ')[0]}</span>
                <span style={{ flex: 1, fontSize: 14 }}>{r?.name ?? '쿠폰'}{c.status === 'requested' ? ' (수락 전)' : ''}</span>
                <span className="hand" style={{ fontSize: 18, color: 'var(--stamp)' }}>{dday(c.wantDate!)}</span>
              </div>
            )
          })}
        </div>
      )}

      <div className="row">
        <button className="btn ghost" style={{ flex: 1, minHeight: 46, fontSize: 14 }} onClick={() => onGo?.('points')}>🎁 보너스 주기</button>
        <button className="btn ghost" style={{ flex: 1, minHeight: 46, fontSize: 14 }} onClick={() => setGifting(true)}>🎟️ 쿠폰 선물</button>
      </div>

      <div className="row" style={{ gap: 10, marginTop: 4 }}>
        <h1 className="title" style={{ fontSize: 32 }}>확인해 주세요</h1>
        {pending.length > 0 && (
          <span style={{ width: 28, height: 28, borderRadius: '50%', background: 'var(--stamp)', color: '#fff', fontWeight: 700, fontSize: 14, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {pending.length}
          </span>
        )}
      </div>
      {gifting && <GiftSheet onClose={() => setGifting(false)} />}

      {pending.length === 0 && couponReqs.length === 0 && <div className="card empty">지금은 확인할 게 없어요</div>}
      {pending.map((r) => (
        <RequestCard key={r.id} req={r} />
      ))}

      {couponReqs.length > 0 && <h2 className="hand" style={{ fontSize: 26, margin: '8px 0 0' }}>쿠폰 사용 요청</h2>}
      {couponReqs.map((c) => (
        <Ticket
          key={c.id}
          coupon={c}
          action={
            <span className="row" style={{ gap: 4 }}>
              <button
                aria-label="쿠폰 삭제"
                title="쿠폰 삭제"
                onClick={() => {
                  if (!window.confirm('이 쿠폰을 아예 지울까요? 운동러 쿠폰함에서도 사라지고 되돌릴 수 없어요.')) return
                  deleteCoupon(c.id).catch(() => undefined)
                }}
                style={{ background: 'none', border: 0, padding: 6, color: 'var(--muted)' }}
              >
                <IconTrash size={18} />
              </button>
              <button className="btn sm ghost" onClick={() => resolveCoupon(c.id, false).catch(() => undefined)}>다음에</button>
              <button className="btn sm" onClick={() => resolveCoupon(c.id, true).catch(() => undefined)}>수락</button>
            </span>
          }
        />
      ))}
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
    <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <span className="tape" style={{ top: -11, left: 24, transform: 'rotate(-5deg)' }} />
      <div className="row">
        <span style={{ width: 40, height: 40, borderRadius: '50%', overflow: 'hidden', flex: 'none' }}><Pig size={48} /></span>
        <div style={{ flex: 1 }}>
          <div style={{ fontSize: 14, fontWeight: 700 }}>{extra ? '➕ 쉬는 날 추가 운동을 했대요' : '운동러가 완료를 요청했어요'}</div>
          <div className="muted" style={{ fontSize: 12 }}>{shortLabel(req.date)} · {timeLabel(req.createdAt)}</div>
        </div>
        <button aria-label="요청 삭제" title="요청 삭제" disabled={busy} onClick={remove} style={{ background: 'none', border: 0, padding: 8, color: 'var(--muted)' }}>
          <IconTrash />
        </button>
      </div>
      <div style={{ background: '#fff', padding: '8px 8px 0', boxShadow: '0 0 0 1.5px #efe4d2', transform: 'rotate(-1deg)' }}>
        {/* 사진이 없으면 빈 상자 대신 아래 칩 하나로 알려줘요 */}
        {req.photo && <img src={req.photo} alt="인증 사진" style={{ display: 'block', width: '100%', maxHeight: 260, objectFit: 'cover' }} />}
        {/* 운동 이름 한 줄 + 작은 칩 (손글씨가 두 줄로 늘어지지 않게) */}
        <div style={{ padding: '8px 2px 10px', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <div className="hand" style={{ fontSize: 20, lineHeight: 1.2 }}>
            {extra ? '추가 운동' : plan ? KIND_LABEL[plan.kind] : ''}
            {!extra && isStrength ? ` ${repsOf(plan)}회 × 3세트` : ''}
          </div>
          <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
            {extra && <span className="chip">운동 없는 날 · +{EXTRA_POINTS}P</span>}
            {!extra && isStrength && <span className="chip">세트 {done}/{moveCount * 3}</span>}
            {plan?.origin && <span className="chip">🔁 {shortLabel(plan.origin)}에서 옮김</span>}
            {!req.photo && <span className="chip">📷 사진 없음</span>}
          </div>
        </div>
      </div>
      {req.memo && (
        <div className="hand" style={{ background: 'var(--paper-2)', borderRadius: '14px 14px 14px 4px', padding: '10px 14px', fontSize: 19 }}>{req.memo}</div>
      )}
      <label className="field">
        한마디 (선택)
        <input value={comment} onChange={(e) => setComment(e.target.value)} placeholder="오늘도 최고! 팔뚝 멋있다" />
      </label>
      <div className="row">
        <button className="btn ghost" style={{ flex: 1, fontSize: 15 }} disabled={busy} onClick={() => decide(false)}>다시 해볼까요</button>
        <button className="btn" style={{ flex: 1.4, fontSize: 15 }} disabled={busy} onClick={() => decide(true)}>승인하고 +{pts}P</button>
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
    flex: 1,
    minHeight: 40,
    border: 0,
    borderRadius: 10,
    fontWeight: 700,
    fontSize: 14,
    background: on ? 'var(--brown)' : 'transparent',
    color: on ? '#fff8ec' : 'var(--brown)',
  })

  return (
    <main className="screen">
      <h1 className="title">포인트</h1>
      <div className="card between">
        <span className="muted">운동러 잔액</span>
        <span className="hand" style={{ fontSize: 34 }}>{balance}P</span>
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div className="hand" style={{ fontSize: 22 }}>포인트 주기 · 빼기</div>
        <div className="row" role="radiogroup" aria-label="지급 또는 차감" style={{ gap: 4, padding: 4, borderRadius: 14, boxShadow: 'inset 0 0 0 2px var(--brown)' }}>
          <button role="radio" aria-checked={give} style={seg(give)} onClick={() => setGive(true)}>+ 주기</button>
          <button role="radio" aria-checked={!give} style={seg(!give)} onClick={() => setGive(false)}>− 빼기</button>
        </div>
        <label className="field">
          얼마나
          <span className="row" style={{ gap: 8 }}>
            <input
              inputMode="numeric"
              pattern="[0-9]*"
              value={text}
              onChange={(e) => setText(e.target.value.replace(/[^0-9]/g, '').slice(0, 4))}
              onFocus={(e) => e.target.select()}
              aria-label="포인트"
              style={{ flex: 1, minWidth: 0, fontSize: 22, fontWeight: 700, textAlign: 'right' }}
            />
            <span className="hand" style={{ fontSize: 26, color: 'var(--ink)' }}>P</span>
          </span>
        </label>
        {/* 자주 쓰는 숫자는 눌러서 바로 */}
        <div className="row" style={{ gap: 6 }}>
          {[1, 5, 10, 30, 50].map((v) => (
            <button key={v} className="chip" onClick={() => setText(String(v))} style={{ flex: 1, justifyContent: 'center', border: 0, cursor: 'pointer', background: n === v ? 'var(--butter)' : '#fff' }}>
              {v}
            </button>
          ))}
        </div>
        <label className="field">
          이유
          <input value={reason} onChange={(e) => setReason(e.target.value)} placeholder={give ? '예: 비 오는데 밖에서 뛰기 성공' : '예: 약속 안 지킴'} />
        </label>
        <button className="btn" style={give ? undefined : { background: 'var(--stamp)' }} disabled={busy || n === 0 || !reason.trim()} onClick={send}>
          {n === 0 ? '포인트를 입력해 주세요' : give ? `${n}P 주기` : `${n}P 빼기`}
        </button>
      </div>

      <h2 className="hand" style={{ fontSize: 24, margin: '6px 0 0' }}>내역</h2>
      <div className="card" style={{ padding: '4px 16px' }}>
        {ledger.length === 0 && <div className="empty">아직 내역이 없어요</div>}
        {[...ledger].reverse().map((e) => (
          <div key={e.id} className="between" style={{ padding: '10px 0', borderBottom: '1.5px dashed var(--line)' }}>
            <div>
              <div style={{ fontSize: 14 }}>{e.reason}</div>
              <div className="muted" style={{ fontSize: 11 }}>{shortLabel(toKey(new Date(e.at)))} {timeLabel(e.at)}</div>
            </div>
            <span className="hand" style={{ fontSize: 20, color: e.amount >= 0 ? 'var(--ink)' : 'var(--stamp)' }}>
              {e.amount > 0 ? '+' : ''}{e.amount}P
            </span>
          </div>
        ))}
      </div>
    </main>
  )
}
