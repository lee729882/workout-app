// 월말 결산: 한 달 동안 한 운동·포인트·뽑은 쿠폰을 카드 한 장으로. 이미지로 저장할 수 있어요.
import { useRef, useState, type ReactNode } from 'react'
import { toPng } from 'html-to-image'
import { GRADE_COLOR } from '../data/rewards'
import { fromKey, toKey } from '../lib/date'
import { useStore } from '../lib/store'

/** 'YYYY-MM' 달의 날짜 목록 */
const monthDays = (month: string) => {
  const [y, m] = month.split('-').map(Number)
  const last = new Date(y, m, 0).getDate()
  return Array.from({ length: last }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)
}

function useRecap(month: string) {
  const { hasWorkout, requestFor, ledger, coupons, rewardOf } = useStore()
  const days = monthDays(month)
  const inMonth = (iso: string) => toKey(new Date(iso)).startsWith(month)
  const planned = days.filter(hasWorkout)
  return {
    planned: planned.length,
    stamped: planned.filter((d) => requestFor(d)?.status === 'approved').length,
    extras: days.filter((d) => !hasWorkout(d) && requestFor(d)?.status === 'approved').length,
    points: ledger.filter((e) => e.amount > 0 && !e.reason.startsWith('꽝') && inMonth(e.at)).reduce((s, e) => s + e.amount, 0),
    bonusWeeks: ledger.filter((e) => e.reason.startsWith('주 ') && inMonth(e.at)).length,
    won: coupons.filter((c) => inMonth(c.at)).map((c) => rewardOf(c)).filter((r) => !!r),
  }
}

/** 오늘 화면에 뜨는 작은 카드 → 누르면 결산 */
export default function RecapCard({ month }: { month: string }) {
  const [open, setOpen] = useState(false)
  const m = Number(month.slice(5))
  return (
    <>
      <button className="card row" onClick={() => setOpen(true)} style={{ border: 0, gap: 12, textAlign: 'left', background: '#e9d6b4', boxShadow: 'inset 0 0 0 2px #d8c09a' }}>
        <span aria-hidden="true" style={{ fontSize: 26 }}>📒</span>
        <span style={{ flex: 1 }}>
          <span style={{ display: 'block', fontWeight: 700, fontSize: 14 }}>{m}월 결산이 나왔어요</span>
          <span className="muted" style={{ fontSize: 12 }}>한 달 동안 얼마나 했는지 볼까요?</span>
        </span>
        <span className="btn sm">보기</span>
      </button>
      {open && <RecapSheet month={month} onClose={() => setOpen(false)} />}
    </>
  )
}

export function RecapSheet({ month, onClose }: { month: string; onClose: () => void }) {
  const r = useRecap(month)
  const ref = useRef<HTMLDivElement>(null)
  const [saving, setSaving] = useState(false)
  const m = Number(month.slice(5))
  const rate = r.planned ? r.stamped / r.planned : 0
  const headline = rate >= 0.9 ? '한 달 동안 정말 잘했어!' : rate >= 0.6 ? '꾸준히 잘 해냈어요!' : r.stamped ? '시작이 반이에요!' : '다음 달엔 같이 해봐요'

  const save = async () => {
    if (!ref.current) return
    setSaving(true)
    try {
      const url = await toPng(ref.current, { pixelRatio: 2, backgroundColor: '#e9d6b4' })
      const name = `오운완-${month}-결산.png`
      const blob = await (await fetch(url)).blob()
      const file = new File([blob], name, { type: 'image/png' })
      const nav = navigator as Navigator & { canShare?: (d: { files: File[] }) => boolean }
      if (nav.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: `${m}월 결산` })
      } else {
        const a = document.createElement('a')
        a.href = url
        a.download = name
        a.click()
      }
    } catch {
      /* 공유 창을 닫은 경우 등 */
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label={`${m}월 결산`} onClick={(e) => e.stopPropagation()} style={{ background: '#e9d6b4' }}>
        <div ref={ref} style={{ padding: '18px 6px 10px' }}>
          <div className="card" style={{ padding: '22px 18px', display: 'flex', flexDirection: 'column', gap: 12, transform: 'rotate(-1deg)' }}>
            <span className="tape" style={{ top: -11, left: 26, transform: 'rotate(-8deg)' }} />
            <span className="tape" style={{ top: -11, right: 26, transform: 'rotate(7deg)', background: 'rgba(239,177,181,.8)' }} />
            <div className="muted small">{fromKey(`${month}-01`).getFullYear()}년 {m}월 결산</div>
            <div className="hand" style={{ fontSize: 34, lineHeight: 1.1 }}>{headline}</div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
              <Stat label="완료 도장" value={<><span style={{ color: 'var(--stamp)' }}>{r.stamped}</span> <span className="muted" style={{ fontSize: 16 }}>/ {r.planned}</span></>} />
              <Stat label="추가 운동" value={`${r.extras}번`} />
              <Stat label="모은 포인트" value={`${r.points}P`} />
              <Stat label="주 3회 달성" value={`${r.bonusWeeks}주`} />
            </div>
            <div style={{ fontSize: 13, fontWeight: 700 }}>이번 달 받은 쿠폰</div>
            {r.won.length ? (
              <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
                {r.won.map((w, i) => (
                  <span key={i} className="chip" style={{ background: w!.grade === 'legend' ? GRADE_COLOR.legend : '#fff', boxShadow: w!.grade === 'legend' ? 'none' : undefined }}>{w!.name}</span>
                ))}
              </div>
            ) : (
              <div className="muted small">아직 없어요</div>
            )}
          </div>
        </div>
        <button className="btn" disabled={saving} onClick={save}>{saving ? '만드는 중…' : '📷 이미지로 저장'}</button>
        <button className="btn ghost" style={{ minHeight: 44 }} onClick={onClose}>닫기</button>
      </div>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div style={{ background: 'var(--paper)', borderRadius: 10, padding: 10 }}>
      <div className="muted" style={{ fontSize: 11 }}>{label}</div>
      <div className="hand" style={{ fontSize: 30 }}>{value}</div>
    </div>
  )
}
