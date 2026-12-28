import { useState, type ReactNode } from 'react'
import { PigArt } from '../components/Characters'
import { GRADE_COLOR } from '../data/rewards'
import { shortLabel, toKey, todayKey } from '../lib/date'
import { useStore, type Coupon, type CouponStatus } from '../lib/store'

const TABS: { id: CouponStatus; label: string }[] = [
  { id: 'owned', label: '가진 것' },
  { id: 'requested', label: '기다리는 중' },
  { id: 'used', label: '쓴 것' },
]

export default function Coupons() {
  const { coupons } = useStore()
  const [tab, setTab] = useState<CouponStatus>('owned')
  const [using, setUsing] = useState<Coupon | null>(null)
  const list = coupons.filter((c) => c.status === tab).reverse()

  return (
    <main style={{ background: 'var(--mint)', minHeight: 'calc(100dvh / var(--zoom, 1))', paddingBottom: 'calc(96px + var(--safe-b))' }}>
      <div style={{ background: 'var(--green)', color: '#fff', padding: 'calc(18px + var(--safe-t)) 20px 0' }}>
        <h1 className="title" style={{ fontSize: 24, marginBottom: 10 }}>쿠폰함</h1>
        <div className="seg light" role="tablist">
          {TABS.map((t) => (
            <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}>
              {t.label} {coupons.filter((c) => c.status === t.id).length}
            </button>
          ))}
        </div>
      </div>

      <div style={{ padding: '20px 20px 0', display: 'flex', flexDirection: 'column', gap: 12 }}>
        {list.length === 0 && (
          <div className="empty" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14 }}>
            <PigArt size={120} pose={tab === 'owned' ? 'sad' : 'stand'} />
            {tab === 'owned' ? '아직 쿠폰이 없어요. 상점에서 상자를 열어보세요.' : tab === 'requested' ? '기다리는 쿠폰이 없어요.' : '아직 쓴 쿠폰이 없어요.'}
          </div>
        )}
        {list.map((c) => <Ticket key={c.id} coupon={c} onUse={() => setUsing(c)} />)}
      </div>

      {using && <UseSheet coupon={using} onClose={() => setUsing(null)} />}
    </main>
  )
}

export function Ticket({ coupon, onUse, action }: { coupon: Coupon; onUse?: () => void; action?: ReactNode }) {
  const { rewardOf, cancelCouponRequest } = useStore()
  const [canceling, setCanceling] = useState(false)
  const r = rewardOf(coupon)
  if (!r) return null
  return (
    <div className="ticket" style={{ opacity: coupon.status === 'used' ? 0.65 : 1 }}>
      <div className="stub" style={{ background: GRADE_COLOR[r.grade], fontSize: r.stub.length > 4 ? 17 : undefined }}>{r.stub}</div>
      <div className="ticket-body">
        <div style={{ fontWeight: 800, fontSize: 17, lineHeight: 1.35 }}>{r.name}</div>
        <div className="muted small" style={{ marginTop: 3, lineHeight: 1.45 }}>{r.desc}</div>
        <div className="ticket-foot">
          <span className="muted small" style={{ whiteSpace: 'nowrap' }}>
            {coupon.wantDate ? `${shortLabel(coupon.wantDate)}에 ${coupon.status === 'used' ? '씀' : '쓰고 싶어요'}` : `${shortLabel(toKey(new Date(coupon.at)))}에 받음`}
          </span>
          {action ??
            (coupon.status === 'owned' ? (
              <button className="btn sm dark" onClick={onUse}>쓸래요</button>
            ) : coupon.status === 'requested' ? (
              <span>
                <button
                  className="btn sm ghost"
                  disabled={canceling}
                  onClick={() => {
                    if (!window.confirm('쿠폰 사용 요청을 취소할까요? 쿠폰은 그대로 남아요.')) return
                    setCanceling(true)
                    cancelCouponRequest(coupon.id).catch(() => setCanceling(false))
                  }}
                >
                  요청 취소
                </button>
              </span>
            ) : (
              <span className="chip solid">다 썼어요</span>
            ))}
        </div>
      </div>
    </div>
  )
}

function UseSheet({ coupon, onClose }: { coupon: Coupon; onClose: () => void }) {
  const { requestCoupon, rewardOf } = useStore()
  const [date, setDate] = useState(todayKey())
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="쿠폰 쓰기" onClick={(e) => e.stopPropagation()}>
        <h2 className="title">{rewardOf(coupon)?.name}<br />언제 쓸까요?</h2>
        <label className="field">
          쓰고 싶은 날
          <input type="date" value={date} min={todayKey()} onChange={(e) => setDate(e.target.value)} />
        </label>
        <div className="row">
          <button className="btn ghost" style={{ flex: 1 }} onClick={onClose}>취소</button>
          <button
            className="btn"
            style={{ flex: 2 }}
            disabled={!date}
            onClick={() => {
              requestCoupon(coupon.id, date).then(onClose, () => undefined)
            }}
          >
            신님한테 말하기
          </button>
        </div>
      </div>
    </div>
  )
}
