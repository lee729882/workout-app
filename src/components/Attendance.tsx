// 출석: 하루 첫 접속에 자동 도장 + 도장판 + 7일 무료 박스
import { useEffect, useRef, useState } from 'react'
import { fromKey, toKey, todayKey } from '../lib/date'
import { useStore, type CheckInResult } from '../lib/store'
import { Art, Confetti, Pig } from './Art'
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

/** 출석 팝업: 하루 첫 접속 */
export function CheckInPopup({ result, onClose, onOpenFree }: { result: CheckInResult; onClose: () => void; onOpenFree: () => void }) {
  const { goal, pos } = useBoard()
  if (result.free_box) {
    return (
      <div className="full sunny" role="dialog" aria-modal="true" aria-label="무료 상자" style={{ background: '#f9dfa6' }}>
        <Confetti />
        <h1 className="title big">{goal}일 연속!</h1>
        <Art name="gift" alt="무료 상자" w={230} className="alive pop-in" />
        <button className="btn wide" onClick={onOpenFree}>공짜로 열기</button>
        <button className="btn text" style={{ marginTop: -14 }} onClick={onClose}>아껴두기</button>
      </div>
    )
  }
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="오늘 출석" onClick={(e) => e.stopPropagation()} style={{ alignItems: 'center', textAlign: 'center' }}>
        <Pig w={210} pose="cheer" style={{ marginTop: -6 }} />
        <h1 className="title">왔다! +{result.points}P</h1>
        <Steps pos={pos} goal={goal} />
        <button className="btn wide" style={{ marginTop: 6 }} onClick={onClose}>좋아요</button>
      </div>
    </div>
  )
}

/** 출석 칸 → 마지막은 선물 상자 */
function Steps({ pos, goal }: { pos: number; goal: number }) {
  return (
    <div role="img" aria-label={`${goal}일 중 ${pos}일째`} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 9 }}>
      {Array.from({ length: goal - 1 }, (_, i) => <i key={i} style={{ width: 27, height: 27, borderRadius: '50%', border: `2.5px solid ${i < pos ? 'var(--line-art)' : 'var(--line-2)'}`, background: i < pos ? '#f59ca2' : '#fff' }} />)}
      <Art name="gift" w={52} style={{ opacity: pos >= goal ? 1 : 0.6 }} />
    </div>
  )
}

/** 방의 선물 상자를 누르면: 출석 */
export function AttendancePage({ onClose, onOpenFree }: { onClose: () => void; onOpenFree: () => void }) {
  const b = useBoard()
  const left = b.goal - b.pos
  return (
    <Page label="출석" onClose={onClose}>
      <div style={{ minHeight: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 26, padding: '70px 24px 30px', textAlign: 'center' }}>
        <Art name="gift" alt="선물 상자" w={220} className="alive" />
        <h1 className="title">{b.freeBoxes ? '무료 상자가 있어요!' : left > 0 ? `${left}일만 더!` : '내일 또 만나요'}</h1>
        <Steps pos={b.pos} goal={b.goal} />
        {b.freeBoxes > 0 ? <button className="btn wide" onClick={onOpenFree}>공짜로 열기</button> : b.passLeft && <p className="muted" style={{ margin: 0, fontSize: 17 }}>이번 달에 하루는 빠져도 돼요</p>}
      </div>
    </Page>
  )
}
