// 쿠폰: 그림과 이름만. 누르면 써요
import { useState, type ReactNode } from 'react'
import { Art } from '../components/Art'
import { type Reward } from '../data/rewards'
import { shortLabel, todayKey } from '../lib/date'
import { useStore, type Coupon } from '../lib/store'

/** 이름을 보고 어울리는 그림 */
function iconOf(r: Reward) {
  const t = `${r.name} ${r.stub}`
  const rules: [RegExp, string][] = [
    [/맛집|먹|밥|요리|디저트/, 'food'], [/편지|쪽지/, 'letter'], [/게임/, 'game'], [/방송/, 'mic'], [/여행|박/, 'bag'], [/코스/, 'map'], [/소원/, 'star'], [/옷|룩|커플템/, 'shirt'], [/데이트|안마|뽀뽀|포옹/, 'heart'],
  ]
  return `i-${rules.find(([re]) => re.test(t))?.[1] ?? 'gift'}`
}

export default function Coupons() {
  const { coupons, cancelCouponRequest } = useStore()
  const [old, setOld] = useState(false)
  const [using, setUsing] = useState<Coupon | null>(null)
  const waiting = coupons.filter((c) => c.status === 'requested')
  const owned = coupons.filter((c) => c.status === 'owned').reverse()
  const used = coupons.filter((c) => c.status === 'used').reverse()
  const list = old ? used : [...waiting, ...owned]

  const tap = (c: Coupon) => {
    if (c.status === 'owned') setUsing(c)
    if (c.status === 'requested' && window.confirm('쓰겠다고 한 걸 취소할까요? 쿠폰은 그대로 남아요.')) cancelCouponRequest(c.id).catch(() => undefined)
  }

  return (
    <main className="screen" style={{ background: '#eaf0e6', minHeight: 'var(--vh)' }}>
      <div className="between" style={{ minHeight: 48 }}>
        <h1 className="title" style={{ fontSize: 34 }}>{old ? '쓴 쿠폰' : '쿠폰'}</h1>
        {(used.length > 0 || old) && <button className="btn text" style={{ padding: '0 4px', fontSize: 17 }} onClick={() => setOld(!old)}>{old ? '돌아가기' : `쓴 쿠폰 ${used.length}`}</button>}
      </div>
      {list.length === 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16, paddingTop: 90 }}>
          <Art name="gift" w={150} style={{ opacity: 0.55 }} />
          <span className="muted" style={{ fontSize: 19 }}>아직 없어요</span>
        </div>
      )}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14, opacity: old ? 0.6 : 1 }}>
        {list.map((c) => <CouponTicket key={c.id} coupon={c} onTap={old ? undefined : () => tap(c)} />)}
      </div>
      {using && <UseSheet coupon={using} onClose={() => setUsing(null)} />}
    </main>
  )
}

/** 쿠폰 한 장. sub = 이름 아래 작은 글 */
export function Ticket({ reward, sub, onTap }: { reward: Reward; sub?: ReactNode; onTap?: () => void }) {
  const body = (
    <>
      <Art name={iconOf(reward)} />
      <div>{reward.name.replace(/권$|권(?= \d)/, '')}{sub && <small>{sub}</small>}</div>
    </>
  )
  const style = { backgroundImage: `url(/art/ticket-${reward.grade}.webp)` }
  return onTap ? <button className="ticket" style={style} onClick={onTap}>{body}</button> : <div className="ticket" style={style}>{body}</div>
}

export function CouponTicket({ coupon, onTap }: { coupon: Coupon; onTap?: () => void }) {
  const { rewardOf } = useStore()
  const r = rewardOf(coupon)
  if (!r) return null
  const sub = coupon.wantDate && `${shortLabel(coupon.wantDate)}${coupon.status === 'requested' ? ', 기다리는 중' : ''}`
  return <Ticket reward={r} sub={sub} onTap={onTap} />
}

function UseSheet({ coupon, onClose }: { coupon: Coupon; onClose: () => void }) {
  const { requestCoupon, rewardOf } = useStore()
  const [date, setDate] = useState(todayKey())
  const r = rewardOf(coupon)
  if (!r) return null
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={`${r.name} 쓰기`} onClick={(e) => e.stopPropagation()}>
        <Ticket reward={r} sub={r.desc} />
        <input className="say" style={{ flex: 'none' }} type="date" aria-label="쓰고 싶은 날" value={date} min={todayKey()} onChange={(e) => setDate(e.target.value)} />
        <button className="btn wide" disabled={!date} onClick={() => requestCoupon(coupon.id, date).then(onClose, () => undefined)}>이날 쓸래</button>
      </div>
    </div>
  )
}
