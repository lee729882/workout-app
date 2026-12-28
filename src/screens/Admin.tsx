import { useState } from 'react'
import { Art, Bubble, GrowBar, Pig, usePig } from '../components/Art'
import { PigPage } from '../components/Growth'
import InstallBanner from '../components/InstallBanner'
import PushCard from '../components/PushCard'
import { movesFor } from '../data/routines'
import { setsDone } from '../lib/checks'
import { fromKey, shortLabel, timeLabel, toKey, todayKey, weekStart } from '../lib/date'
import { gameStatus, useStore, type Coupon, type CouponStatus, type WorkoutRequest } from '../lib/store'
import { CouponTicket } from './Coupons'
import { DAILY_LABEL, DEFAULT_DAILY, GAME_META, GAME_ORDER, expectedPoints, type DailyKey, type GameId, type Prize } from '../data/daily'
import { eul } from '../lib/text'
import { IconMenu, IconNext } from '../components/Icons'
import { GRADE_COLOR, GRADE_LABEL, WEEKLY_GOAL, percent, type Grade, type Reward } from '../data/rewards'

const SHOP_TABS = [
  { id: 'goods', label: '상품' },
  { id: 'daily', label: '출석, 게임' },
  { id: 'coupons', label: '받은 쿠폰' },
] as const

/** 관리자: 상품·확률 / 출석·게임 숫자 / 받은 쿠폰 */
export function AdminShop() {
  const [tab, setTab] = useState<(typeof SHOP_TABS)[number]['id']>('goods')
  return (
    <main className="screen">
      <h1 className="title">상점 설정</h1>
      <div className="seg" role="tablist">
        {SHOP_TABS.map((t) => <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}>{t.label}</button>)}
      </div>
      {tab === 'goods' && <Goods />}
      {tab === 'daily' && <DailySettings />}
      {tab === 'coupons' && <CouponManager />}
    </main>
  )
}

/** 상품 목록. 누르면 고치고, 확률은 뽑힐 숫자로 정해져요 */
function Goods() {
  const { shopRewards: rewards } = useStore()
  const [editing, setEditing] = useState<Reward | null>(null)
  return (
    <>
      <div className="list">
        {(['legend', 'rare', 'common'] as Grade[]).flatMap((g) =>
          rewards.filter((r) => r.grade === g).map((r) => (
            <button key={r.id} onClick={() => setEditing(r)}>
              <b>{r.refund ? `꽝 (${r.refund}P 돌려줌)` : r.name}</b>
              <span style={{ color: GRADE_COLOR[g] }}>{percent(r.weight, rewards)}%</span>
            </button>
          )),
        )}
      </div>
      <button className="btn wide" onClick={() => setEditing({ id: '', name: '', desc: '', grade: 'common', weight: 10, stub: '' })}>상품 추가</button>
      {editing && <RewardSheet reward={editing} onClose={() => setEditing(null)} />}
    </>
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
      <p className="muted small" style={{ margin: 0 }}>하루에 평균 <b>{perDay.toFixed(1)}P</b> 받아요</p>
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
        className="btn wide"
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
        {busy ? '저장 중' : saved ? '저장했어요' : '저장하기'}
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
  const { saveReward, removeReward, shopRewards } = useStore()
  const [r, setR] = useState(reward)
  const [busy, setBusy] = useState(false)
  const isNew = !reward.id
  const isMiss = !!reward.refund
  const ok = r.name.trim() && r.stub.trim() && r.weight >= 0
  const chance = percent(r.weight, [...shopRewards.filter((x) => x.id !== reward.id), r])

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
          뽑힐 숫자 (지금 {chance}%)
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
      <div className="row" role="tablist" style={{ gap: 6 }}>
        {COUPON_TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} className="chip" onClick={() => setTab(t.id)} style={{ border: 0, minHeight: 44, padding: '0 15px', background: tab === t.id ? 'var(--soft)' : 'none', fontWeight: tab === t.id ? 800 : 400 }}>
            {t.label} {coupons.filter((c) => c.status === t.id).length}
          </button>
        ))}
      </div>
      {list.length === 0 && <div className="empty">비어 있어요</div>}
      {list.map((c) => (
        <CouponTicket
          key={c.id}
          coupon={c}
          onTap={() => {
            const name = rewardOf(c)?.name ?? '쿠폰'
            if (window.confirm(`${name}${eul(name)} 지울까요? 되돌릴 수 없어요.`)) deleteCoupon(c.id).catch(() => undefined)
          }}
        />
      ))}
    </>
  )
}

/** 관리자 홈: 확인할 것을 한 번에 하나씩. 없으면 돼지가 놀고 있어요 */
export function AdminApprove({ onGo }: { onGo?: (tab: string) => void }) {
  const store = useStore()
  const { requests, coupons, hasWorkout, rewardOf, attendance, streak, resetGame, signOut } = store
  const pig = usePig()
  const [sheet, setSheet] = useState<'menu' | 'gift' | 'pig' | null>(null)
  const today = todayKey()
  const game = gameStatus(store, today)
  const pending = requests.filter((x) => x.status === 'pending')
  const asks = coupons.filter((c) => c.status === 'requested')
  const more = pending.length + asks.length - 1

  const wk = weekStart(today)
  const weekDone = new Set(requests.filter((x) => x.status === 'approved' && weekStart(x.date) === wk && hasWorkout(x.date)).map((x) => x.date)).size
  const came = attendance.some((a) => a.role === 'user' && a.date === today)
  // 날짜가 정해진 쿠폰 중 오늘 이후
  const plans = coupons
    .filter((c) => c.wantDate && c.wantDate >= today && c.status === 'used')
    .sort((a, b) => (a.wantDate! < b.wantDate! ? -1 : 1))
    .slice(0, 4)
  const dday = (d: string) => {
    const n = Math.round((fromKey(d).getTime() - fromKey(today).getTime()) / 86400000)
    return n === 0 ? '오늘' : `D-${n}`
  }
  const close = () => setSheet(null)

  return (
    <main style={{ background: '#fff', minHeight: 'var(--vh)', paddingBottom: 'calc(84px + var(--safe-b))', display: 'flex', flexDirection: 'column' }}>
      <div style={{ position: 'relative', background: 'linear-gradient(var(--sky) 88%, #fff 88%)', paddingTop: 'var(--safe-t)', overflow: 'hidden' }}>
        <Art name="clouds" alt="구름 위의 신님" w="100%" style={{ marginTop: more < 0 ? 'clamp(-45px, calc((100dvh - 760px) / 3), 0px)' : '-12%', marginBottom: -2 }} />
        {more < 0 && <Bubble tail={4} style={{ position: 'absolute', left: '62%', top: '30%', maxWidth: '36%' }}>한가하다~</Bubble>}
        <button className="icon-btn" aria-label="메뉴" onClick={() => setSheet('menu')} style={{ position: 'absolute', right: 10, top: 'calc(8px + var(--safe-t))' }}><IconMenu size={27} /></button>
      </div>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', marginTop: more < 0 ? '-7%' : '-20%', position: 'relative' }}>
        {pending[0] ? (
          <RequestCard key={pending[0].id} req={pending[0]} more={more} />
        ) : asks[0] ? (
          <CouponAsk key={asks[0].id} coupon={asks[0]} more={more} />
        ) : (
          <button onClick={() => setSheet('pig')} aria-label={`${pig.name}, 성장 보기`} style={{ border: 0, background: 'none', padding: 0, margin: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, fontWeight: 800, fontSize: 25 }}>
            <Pig w="min(250px, 31dvh)" pose={came ? 'wave' : 'sleep'} />
            {pig.name}
            <GrowBar value={pig.progress} w={170} />
          </button>
        )}
      </div>

      {sheet === 'gift' && <GiftSheet onClose={close} />}
      {sheet === 'pig' && <PigPage onClose={close} />}
      {sheet === 'menu' && (
        <div className="sheet-bg" onClick={close}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label="메뉴" onClick={(e) => e.stopPropagation()}>
            <div className="list">
              <div><b>이번 주 운동</b><span>{weekDone} / {WEEKLY_GOAL}</span></div>
              <div><b>출석</b><span>{streak.count}일째{came ? '' : ', 오늘은 아직'}</span></div>
              {plans.map((c) => <div key={c.id}><b>{rewardOf(c)?.name ?? '쿠폰'}</b><span>{dday(c.wantDate!)}</span></div>)}
              <button onClick={() => onGo?.('points')}><b>포인트 주기</b><IconNext size={20} /></button>
              <button onClick={() => setSheet('gift')}><b>쿠폰 선물하기</b><IconNext size={20} /></button>
              {game.plays.length > 0 && (game.extra
                ? <div><b>게임 한 번 더</b><span>줬어요</span></div>
                : <button onClick={() => window.confirm('오늘의 게임을 한 번 더 하게 해줄까요?') && resetGame().then(close, () => undefined)}><b>게임 한 번 더 주기</b><IconNext size={20} /></button>)}
              <button onClick={() => signOut()}><b>나가기</b></button>
            </div>
            <InstallBanner />
            <PushCard />
          </div>
        </div>
      )}
    </main>
  )
}

/** 아래에 붙어 있는 줄: 내용이 길어도 버튼은 늘 보여요 */
const STICK = { position: 'sticky', bottom: 'calc(76px + var(--safe-b))', alignSelf: 'stretch', margin: 'auto -22px 0', padding: '8px 22px 10px', background: '#fff' } as const
const left = (more: number) => (more > 0 ? `, ${more}개 더 있어요` : '')

const DID: Record<string, string> = { upper: '상체', lower: '하체', upperWalk: '상체랑 런닝', lowerWalk: '하체랑 런닝', treadmill: '런닝', cardio: '유산소' }

function RequestCard({ req, more }: { req: WorkoutRequest; more: number }) {
  const { review, checks, deleteRequest, planOn, hasWorkout } = useStore()
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  const decide = (approve: boolean) => {
    setBusy(true)
    review(req.id, approve, comment.trim()).catch(() => setBusy(false))
  }
  const plan = planOn(req.date)
  const n = plan ? movesFor(plan).length : 0
  const extra = !hasWorkout(req.date)
  const sets = n > 0 && !extra ? `${setsDone(checks[req.date] ?? [], n)}/${n * 3}세트, ` : ''

  return (
    <div style={{ width: '100%', flex: 1, padding: '0 22px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, textAlign: 'center' }}>
      {req.photo ? (
        <div style={{ background: '#fff', border: '3px solid var(--line-art)', borderRadius: 24, padding: 9, transform: 'rotate(-2deg)', maxWidth: '86%' }}><img src={req.photo} alt="인증 사진" style={{ display: 'block', maxWidth: '100%', maxHeight: '27dvh', borderRadius: 16 }} /></div>
      ) : (
        <Pig w="min(214px, 23dvh)" pose="cheer" />
      )}
      <h1 className="title" style={{ marginTop: 6 }}>{extra ? '쉬는 날인데 했대요' : `${DID[plan?.kind ?? ''] ?? '운동'} 다 했대요`}</h1>
      {req.memo && <p style={{ margin: 0, fontSize: 19, lineHeight: 1.5 }}>{req.memo}</p>}
      <span className="muted" style={{ fontSize: 16 }}>{sets}{shortLabel(req.date)} {timeLabel(req.createdAt)}{left(more)}</span>
      <div style={{ display: 'flex' }}>
        <button className="btn text" disabled={busy} onClick={() => decide(false)}>다시 하기</button>
        <button
          className="btn text"
          disabled={busy}
          onClick={() => {
            if (!window.confirm('이 요청을 지울까요? 포인트는 주지 않아요.')) return
            setBusy(true)
            deleteRequest(req.id).catch(() => setBusy(false))
          }}
        >
          지우기
        </button>
      </div>
      <div style={{ ...STICK, display: 'flex', gap: 8 }}>
        <input className="say" aria-label="돼지한테 해줄 한마디" value={comment} onChange={(e) => setComment(e.target.value)} placeholder="한마디" />
        <button className="btn" style={{ padding: '0 24px' }} disabled={busy} onClick={() => decide(true)}>칭찬하기</button>
      </div>
    </div>
  )
}

/** 쿠폰 쓰고 싶다는 요청 */
function CouponAsk({ coupon, more }: { coupon: Coupon; more: number }) {
  const { resolveCoupon, deleteCoupon } = useStore()
  const [busy, setBusy] = useState(false)
  const run = (f: () => Promise<void>) => {
    setBusy(true)
    f().catch(() => setBusy(false))
  }
  return (
    <div style={{ width: '100%', flex: 1, padding: '0 22px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
      <Pig w="min(200px, 22dvh)" />
      <h1 className="title">이거 쓰고 싶대요</h1>
      <CouponTicket coupon={coupon} />
      <div style={{ display: 'flex' }}>
        <button className="btn text" disabled={busy} onClick={() => run(() => resolveCoupon(coupon.id, false))}>다음에</button>
        <button className="btn text" disabled={busy} onClick={() => window.confirm('이 쿠폰을 아예 지울까요? 되돌릴 수 없어요.') && run(() => deleteCoupon(coupon.id))}>지우기</button>
      </div>
      {more > 0 && <span className="muted" style={{ fontSize: 16 }}>{more}개 더 있어요</span>}
      <div style={{ ...STICK, display: 'flex', justifyContent: 'center' }}><button className="btn wide" disabled={busy} onClick={() => run(() => resolveCoupon(coupon.id, true))}>좋아!</button></div>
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
    background: on ? 'var(--brown)' : 'transparent',
    color: on ? '#fff' : 'var(--ink)',
  })

  return (
    <main style={{ paddingBottom: 'calc(84px + var(--safe-b))' }}>
      <div style={{ position: 'relative', background: 'var(--sky)', height: 'calc(178px + var(--safe-t))', padding: 'calc(24px + var(--safe-t)) 22px 0' }}>
        <h1 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>운동러가 가진 포인트</h1>
        <div className="hand" style={{ fontSize: 74, lineHeight: 1.2, marginTop: 8 }}>{balance}</div>
        <Pig w={176} style={{ position: 'absolute', right: 12, bottom: -14 }} />
      </div>

      <div className="screen" style={{ paddingBottom: 20 }}>
        <div role="radiogroup" aria-label="주기 또는 빼기" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', borderRadius: 999, overflow: 'hidden', background: 'var(--soft)' }}>
          <button role="radio" aria-checked={give} style={seg(give)} onClick={() => setGive(true)}>주기</button>
          <button role="radio" aria-checked={!give} style={seg(!give)} onClick={() => setGive(false)}>빼기</button>
        </div>
        <label style={{ display: 'flex', alignItems: 'baseline', gap: 8, borderBottom: '3px solid var(--line-2)' }}>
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
            <button key={v} className="chip" onClick={() => setText(String(v))} style={{ flex: 1, justifyContent: 'center', border: 0, minHeight: 44, fontSize: 16, background: n === v ? 'var(--soft)' : 'var(--paper-2)', fontWeight: n === v ? 800 : 500 }}>{v}</button>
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
