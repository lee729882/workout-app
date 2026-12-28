// 출석: 하루 첫 접속에 자동 도장 + 도장판 + 7일 무료 박스
import { useEffect, useRef, useState } from 'react'
import { fromKey, toKey, todayKey } from '../lib/date'
import { useStore, type CheckInResult } from '../lib/store'
import { GiftArt, PigBody } from './Characters'
import Page from './Page'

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
  const left = goal - pos

  if (result.free_box) {
    return (
      <div className="open-stage" style={{ background: 'var(--green)', color: '#fff' }} role="dialog" aria-modal="true" aria-label="연속 출석 보상">
        <div className="open-inner" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, textAlign: 'center', padding: '0 20px' }}>
          {Array.from({ length: 22 }, (_, i) => (
            <span key={i} className="conf" style={{ left: `${(i * 41) % 100}%`, background: ['#ffd24a', '#f7afbf', '#a9d3f0', '#fff', '#d8452e'][i % 5], animationDelay: `${((i * 0.27) % 3).toFixed(2)}s` }} />
          ))}
          <svg viewBox="-20 -10 250 160" width="260" height="166" aria-hidden="true" style={{ position: 'relative' }}><PigBody x={0} y={0} pose="cheer" /><GiftArt x={126} y={52} /></svg>
          <h1 className="title" style={{ position: 'relative', fontSize: 34 }}>{goal}일 연속 출석!<br />무료 상자를 받았어요</h1>
          <button className="btn white" style={{ position: 'relative', width: '100%', marginTop: 18 }} onClick={onOpenFree}>지금 열기</button>
          <button className="btn" style={{ position: 'relative', width: '100%', background: 'var(--green-2)' }} onClick={onClose}>아껴두기</button>
        </div>
      </div>
    )
  }

  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="오늘 출석" onClick={(e) => e.stopPropagation()} style={{ paddingTop: 0, paddingLeft: 0, paddingRight: 0 }}>
        <Walk pos={pos} goal={goal} />
        <div style={{ padding: '4px 20px 0', display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h1 className="title">출석! {result.points}P 받았어요</h1>
          <div style={{ fontSize: 16, lineHeight: 1.6 }}>
            {left > 0 ? `${left}일 더 걸으면 무료 상자예요.` : '도착했어요!'}
            {result.pass_used && <><br />어제 빠진 날은 면제권으로 채웠어요.</>}
            <br />{result.both ? '신님도 오늘 들어와서 보너스까지 받았어요.' : '신님도 오늘 들어오면 보너스가 있어요.'}
          </div>
          <button className="btn" onClick={onClose}>좋아요</button>
        </div>
      </div>
    </div>
  )
}

/** 눈길을 하루에 한 걸음씩, 끝에는 선물 상자 */
function Walk({ pos, goal }: { pos: number; goal: number }) {
  const steps = Array.from({ length: Math.max(goal - 1, 1) }, (_, i) => {
    const t = goal > 2 ? i / (goal - 2) : 0
    return { x: 46 + t * 262, y: 232 + Math.sin(t * Math.PI * 1.15) * 26 - t * t * 62 }
  })
  const end = { x: 346, y: 150 }
  const at = pos >= goal ? { x: 292, y: 176 } : steps[Math.max(pos - 1, 0)]
  const rx = Math.min(17, 130 / goal)
  return (
    <svg viewBox="0 0 390 292" role="img" aria-label={`${goal}일 중 ${pos}일째`} style={{ display: 'block', width: '100%', height: 'auto' }}>
      <rect width="390" height="292" fill="#EAF1F4" /><circle cx="70" cy="92" r="20" fill="#FFE9A8" />
      <path d="M0 184 L70 138 L132 180 L206 120 L290 174 L390 122 V292 H0 Z" fill="#CFDFE6" />
      <path d="M0 202 Q120 164 230 178 Q320 184 390 140 V292 H0 Z" fill="#fff" />
      <path d={`M${steps.map((q) => `${q.x} ${q.y}`).join(' L')} L${end.x} ${end.y}`} fill="none" stroke="#B9CFC8" strokeWidth="5" strokeDasharray="2 12" strokeLinecap="round" />
      {steps.map((q, i) => (
        <g key={i}>
          <ellipse cx={q.x} cy={q.y} rx={rx} ry={rx * 0.7} fill={i < pos ? '#2E5A52' : '#DCE8E4'} />
          {goal <= 10 && <text x={q.x} y={q.y + 5} textAnchor="middle" fontSize="14" fontWeight="800" fill={i < pos ? '#fff' : '#5B6965'}>{i + 1}</text>}
        </g>
      ))}
      <GiftArt x={316} y={78} s={0.62} />
      <PigBody x={at.x - 45} y={at.y - 119} s={0.75} pose={pos >= goal ? 'cheer' : 'stand'} />
    </svg>
  )
}

/** 홈에 붙는 반 칸 → 누르면 출석 길 */
export function AttendanceTile({ onOpenFree }: { onOpenFree: () => void }) {
  const b = useBoard()
  const [open, setOpen] = useState(false)
  return (
    <>
      <button onClick={() => setOpen(true)}>
        <b>{b.count ? `출석 ${b.count}일째` : '출석'}</b>
        <span>{b.freeBoxes ? `무료 상자 ${b.freeBoxes}개 있어요` : b.pos === b.goal ? '무료 상자 도착!' : `${b.goal - b.pos}일 더 오면 상자`}</span>
      </button>
      {open && <AttendancePage onClose={() => setOpen(false)} onOpenFree={onOpenFree} />}
    </>
  )
}

function AttendancePage({ onClose, onOpenFree }: { onClose: () => void; onOpenFree: () => void }) {
  const b = useBoard()
  const left = b.goal - b.pos
  return (
    <Page label="출석" onClose={onClose}>
      <Walk pos={b.pos} goal={b.goal} />
      <div style={{ padding: '14px 20px 0', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <div>
          <h1 className="title">{b.pos === 0 ? '오늘부터 다시 걸어요' : left > 0 ? `${left}일 더 걸으면 무료 상자` : '도착! 다음 출석부터 다시 1일'}</h1>
          <p className="muted" style={{ fontSize: 15, margin: '6px 0 0' }}>{b.goal}일 연속으로 들어오면 상자를 공짜로 열어요.</p>
        </div>
        {b.freeBoxes > 0 && <button className="btn" onClick={onOpenFree}>무료 상자 {b.freeBoxes}개 열러 가기</button>}
        <div className="list">
          <div><b>이번 달 출석</b><b>{b.monthDays}일</b></div>
          <div><b>신님이랑 같이 온 날</b><b>{b.bothDays}일</b></div>
          <div>
            <div><b>깜빡 면제권</b><div className="muted small" style={{ marginTop: 3, lineHeight: 1.5 }}>하루 빠져도 다음 날 오면 이어져요. 매달 1장</div></div>
            <b style={{ whiteSpace: 'nowrap' }}>{b.passLeft ? 1 : 0}장</b>
          </div>
        </div>
      </div>
    </Page>
  )
}
