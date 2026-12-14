// 출석: 하루 첫 접속에 자동 도장 + 도장판 + 7일 무료 박스
import { useEffect, useRef, useState } from 'react'
import { fromKey, shortLabel, toKey, todayKey } from '../lib/date'
import { useStore, type CheckInResult } from '../lib/store'

const addDays = (key: string, n: number) => {
  const d = fromKey(key)
  d.setDate(d.getDate() + n)
  return toKey(d)
}

/** 도장판에서 지금 몇 칸째인지 (끊겼으면 0) */
// eslint-disable-next-line react-refresh/only-export-components
export function useBoard() {
  const { streak, nums, attendance } = useStore()
  const today = todayKey()
  const goal = Math.max(nums.streak_goal || 7, 1)
  const passLeft = streak.passMonth !== today.slice(0, 7)
  const alive =
    streak.last === today || streak.last === addDays(today, -1) || (streak.last === addDays(today, -2) && passLeft)
  const count = alive ? streak.count : 0
  const pos = count === 0 ? 0 : ((count - 1) % goal) + 1
  const month = today.slice(0, 7)
  const mine = attendance.filter((a) => a.role === 'user' && a.date.startsWith(month))
  const both = mine.filter((a) => !a.pass && attendance.some((b) => b.role === 'admin' && b.date === a.date)).length
  const checkedToday = attendance.some((a) => a.role === 'user' && a.date === today)
  return { goal, count, pos, passLeft, monthDays: mine.length, bothDays: both, checkedToday, freeBoxes: nums.free_box_count || 0 }
}

/** 하루 첫 접속에 출석 (역할별로 하루 1번만 서버에 물어봐요) */
// eslint-disable-next-line react-refresh/only-export-components
export function useAutoCheckIn() {
  const { ready, role, checkIn } = useStore()
  const [result, setResult] = useState<CheckInResult | null>(null)
  const asked = useRef('')

  useEffect(() => {
    if (!ready || !role) return
    const key = `${role}:${todayKey()}`
    if (asked.current === key) return
    asked.current = key
    let flag = ''
    try {
      flag = localStorage.getItem('oww.checkin') ?? ''
    } catch {
      /* noop */
    }
    if (flag === key) return
    checkIn()
      .then((r) => {
        if (!r) return
        try {
          localStorage.setItem('oww.checkin', key)
        } catch {
          /* noop */
        }
        if (!r.already) setResult(r)
      })
      .catch(() => undefined)
  }, [ready, role, checkIn])

  return { result, clear: () => setResult(null) }
}

/** 출석 팝업 (운동러) */
export function CheckInPopup({ result, onClose, onOpenFree }: { result: CheckInResult; onClose: () => void; onOpenFree: () => void }) {
  const { goal, pos } = useBoard()
  const today = todayKey()
  const left = goal - pos

  if (result.free_box) {
    return (
      <div className="open-stage" style={{ background: '#2b2420', color: '#fff8ec' }} role="dialog" aria-modal="true" aria-label="연속 출석 보상">
        <div className="open-inner" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 10, textAlign: 'center', padding: '0 24px' }}>
          <span className="rays" style={{ background: 'repeating-conic-gradient(from 0deg, rgba(246,215,123,.55) 0deg 8deg, transparent 8deg 16deg)' }} />
          {Array.from({ length: 22 }, (_, i) => (
            <span key={i} className="conf" style={{ left: `${(i * 41) % 100}%`, background: ['#f6d77b', '#efb1b5', '#c9d9a6', '#c9c9e8', '#fff', '#e0603a'][i % 6], animationDelay: `${((i * 0.27) % 3).toFixed(2)}s` }} />
          ))}
          <div className="hand" style={{ position: 'relative', fontSize: 24, color: 'var(--butter)' }}>{goal}일 연속 출석!</div>
          <div className="hand" style={{ position: 'relative', fontSize: 40 }}>무료 박스 받았어요!</div>
          <div style={{ position: 'relative', fontSize: 14, opacity: 0.85 }}>포인트 안 쓰고 한 번 열 수 있어요 · 출석 +{result.points}P</div>
          <button className="btn" style={{ position: 'relative', width: '100%', marginTop: 18, background: 'var(--butter)', color: 'var(--ink)' }} onClick={onOpenFree}>지금 열기</button>
          <button className="btn" style={{ position: 'relative', width: '100%', background: 'rgba(255,248,236,.12)' }} onClick={onClose}>아껴두기</button>
          <div style={{ position: 'relative', fontSize: 12, opacity: 0.7 }}>도장판은 다시 1칸부터 시작해요</div>
        </div>
      </div>
    )
  }

  return (
    <div className="sheet-bg" style={{ alignItems: 'center' }} onClick={onClose}>
      <div className="card reveal" role="dialog" aria-modal="true" aria-label="오늘 출석" onClick={(e) => e.stopPropagation()} style={{ width: 'min(330px, 88vw)', padding: '30px 20px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, textAlign: 'center' }}>
        <span className="tape" style={{ top: -11, left: '50%', marginLeft: -42, transform: 'rotate(-3deg)' }} />
        <span className="big-stamp" style={{ width: 116, height: 116, border: '5px solid var(--stamp)', color: 'var(--stamp)', fontSize: 38 }}>출석</span>
        <div className="hand" style={{ fontSize: 28, marginTop: 6 }}>{shortLabel(today).split(' ')[0]} 출석 완료!</div>
        <div style={{ fontSize: 22, fontWeight: 700, color: '#4f6a22' }}>+{result.points}P</div>
        <Dots pos={pos} goal={goal} />
        <div className="muted small">
          {pos}일째!{left > 0 ? <> {left}일 더 모으면 <b style={{ color: 'var(--ink)' }}>무료 박스</b></> : null}
        </div>
        {result.pass_used && <div className="small" style={{ background: 'var(--note)', borderRadius: 10, padding: '6px 10px' }}>🛟 어제 빠진 날을 면제권으로 채웠어요</div>}
        <div className="small" style={{ background: '#fde8ec', borderRadius: 10, padding: '8px 12px', width: '100%' }}>
          {result.both ? '💕 관리자도 오늘 들어왔어요! 보너스 포함' : '💕 관리자도 오늘 들어오면 보너스 +P'}
        </div>
        <button className="btn" style={{ width: '100%', marginTop: 4 }} onClick={onClose}>좋아요</button>
      </div>
    </div>
  )
}

function Dots({ pos, goal }: { pos: number; goal: number }) {
  return (
    <div className="row" style={{ gap: 6, justifyContent: 'center', flexWrap: 'wrap' }}>
      {Array.from({ length: goal }, (_, i) => {
        const on = i < pos
        const last = i === goal - 1
        return (
          <span
            key={i}
            style={{
              width: 22,
              height: 22,
              borderRadius: '50%',
              background: on ? 'var(--stamp)' : 'transparent',
              border: on ? 0 : '2px dashed #c9b89e',
              boxShadow: i === pos - 1 ? '0 0 0 3px var(--butter)' : 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 11,
            }}
          >
            {!on && last ? '🎁' : ''}
          </span>
        )
      })}
    </div>
  )
}

/** 오늘 화면의 도장판 카드 → 누르면 도장판 */
export function AttendanceCard({ onOpenFree, compact = false }: { onOpenFree: () => void; compact?: boolean }) {
  const b = useBoard()
  const [open, setOpen] = useState(false)
  const bar = (
    <span aria-hidden="true" style={{ display: 'grid', gridTemplateColumns: `repeat(${b.goal}, minmax(0, 1fr))`, gap: 3 }}>
      {Array.from({ length: b.goal }, (_, i) => (
        <span key={i} style={{ height: 6, borderRadius: 3, background: i < b.pos ? 'var(--stamp)' : 'var(--paper-2)' }} />
      ))}
    </span>
  )
  if (compact) {
    // 반 칸짜리: 제목·칸수 / 막대 / 한 줄 안내
    return (
      <>
        <button className="card" onClick={() => setOpen(true)} style={{ border: 0, textAlign: 'left', padding: '12px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 7 }}>
          <span className="between" style={{ gap: 6 }}>
            <span style={{ fontWeight: 700, fontSize: 14, whiteSpace: 'nowrap' }}>📅 출석</span>
            <span className="chip solid" style={{ background: 'var(--butter)', fontSize: 12, padding: '1px 7px' }}>{b.pos}/{b.goal}</span>
          </span>
          {bar}
          <span className="muted" style={{ fontSize: 12, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {b.freeBoxes ? `🎁 무료 박스 ${b.freeBoxes}개` : b.pos === b.goal ? '도장판 완성!' : b.pos ? `${b.goal - b.pos}일 더 → 무료 박스` : '오늘부터 다시 모아요'}
          </span>
        </button>
        {open && <AttendanceSheet onClose={() => setOpen(false)} onOpenFree={onOpenFree} />}
      </>
    )
  }
  return (
    <>
      <button className="card row" onClick={() => setOpen(true)} style={{ border: 0, gap: 12, textAlign: 'left', padding: '12px 14px' }}>
        <span className="stamp" style={{ width: 40, height: 40, fontSize: 14, flex: 'none' }}>출석</span>
        <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span className="between" style={{ gap: 8 }}>
            <span style={{ fontWeight: 700, fontSize: 14, whiteSpace: 'nowrap' }}>출석 도장판</span>
            <span className="chip solid" style={{ background: 'var(--butter)', fontSize: 12, padding: '2px 8px' }}>{b.pos} / {b.goal}</span>
          </span>
          {/* 칸 막대: 동그라미 대신 얇은 막대라 좁은 화면에서도 글자를 밀어내지 않아요 */}
          {bar}
          <span className="muted" style={{ fontSize: 12 }}>
            {b.freeBoxes
              ? `🎁 무료 박스 ${b.freeBoxes}개 있어요!`
              : b.pos === b.goal
                ? '도장판 완성! 다음 출석부터 다시 1칸'
                : b.pos
                  ? `${b.goal - b.pos}일 더 모으면 무료 박스`
                  : '오늘부터 다시 모아요'}
          </span>
        </span>
      </button>
      {open && <AttendanceSheet onClose={() => setOpen(false)} onOpenFree={onOpenFree} />}
    </>
  )
}

export function AttendanceSheet({ onClose, onOpenFree }: { onClose: () => void; onOpenFree: () => void }) {
  const b = useBoard()
  const today = todayKey()
  // 지금 도장판 칸마다 날짜 (오늘이 pos 칸)
  const start = b.pos ? addDays(b.checkedToday ? today : addDays(today, -1), -(b.pos - 1)) : today
  const slots = Array.from({ length: b.goal }, (_, i) => addDays(start, i))

  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="출석 도장판" onClick={(e) => e.stopPropagation()}>
        <div className="between">
          <h2 className="hand" style={{ fontSize: 30, margin: 0 }}>출석 도장판</h2>
          <span className="chip solid" style={{ background: 'var(--butter)' }}>연속 {b.count}일</span>
        </div>
        <div className="card" style={{ background: '#e9d6b4', boxShadow: 'inset 0 0 0 2px #d8c09a', padding: '22px 12px 16px' }}>
          <span className="tape" style={{ top: -11, left: 22, transform: 'rotate(-8deg)' }} />
          <span className="tape" style={{ top: -11, right: 22, transform: 'rotate(7deg)', background: 'rgba(239,177,181,.8)' }} />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '14px 4px', justifyItems: 'center' }}>
            {slots.map((d, i) => {
              const on = i < b.pos
              const last = i === b.goal - 1
              const isToday = d === today
              return (
                <div key={d} style={{ textAlign: 'center', gridColumn: last && b.goal % 4 !== 0 ? `span ${4 - (b.goal - 1) % 4}` : undefined }}>
                  {on ? (
                    <span className="stamp" style={{ width: 60, height: 60, fontSize: 20, background: isToday ? 'var(--note)' : 'rgba(255,255,255,.5)', transform: `rotate(${(i % 3) * 8 - 10}deg)` }}>{i + 1}</span>
                  ) : (
                    <span style={{ width: last ? 'auto' : 60, minWidth: 60, height: 60, padding: last ? '0 12px' : 0, borderRadius: 30, border: `2.5px dashed ${last ? 'var(--stamp)' : '#c9b89e'}`, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, fontWeight: last ? 700 : 400, color: last ? 'var(--ink)' : 'var(--muted)' }}>
                      {last ? `🎁 ${b.goal}일째 무료 박스` : `${i + 1}일`}
                    </span>
                  )}
                  <div style={{ fontSize: 11, marginTop: 4, fontWeight: isToday ? 700 : 400 }}>{isToday ? '오늘' : shortLabel(d).split(' ')[0]}</div>
                </div>
              )
            })}
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8 }}>
          <div className="card" style={{ padding: '10px 12px' }}>
            <div className="muted" style={{ fontSize: 11 }}>이번 달 출석</div>
            <div className="hand" style={{ fontSize: 28 }}>{b.monthDays}일</div>
          </div>
          <div className="card" style={{ padding: '10px 12px' }}>
            <div className="muted" style={{ fontSize: 11 }}>둘 다 출석 💕</div>
            <div className="hand" style={{ fontSize: 28 }}>{b.bothDays}일</div>
          </div>
        </div>
        <div className="card row" style={{ gap: 12 }}>
          <span style={{ fontSize: 24 }} aria-hidden="true">🛟</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontWeight: 700, fontSize: 14 }}>깜빡 면제권 {b.passLeft ? 1 : 0}장</div>
            <div className="muted" style={{ fontSize: 12, lineHeight: 1.4 }}>하루 빠져도 다음 날 들어오면 자동으로 이어가요 · 매달 1장</div>
          </div>
        </div>
        {b.freeBoxes > 0 && (
          <button className="btn" style={{ background: 'var(--stamp)' }} onClick={onOpenFree}>🎁 무료 박스 {b.freeBoxes}개 열러 가기</button>
        )}
        <button className="btn ghost" style={{ minHeight: 44 }} onClick={onClose}>닫기</button>
      </div>
    </div>
  )
}
