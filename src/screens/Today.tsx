// 홈: 돼지 방. 할 일은 돼지가 말로 하고, 버튼은 하나만.
import { useState } from 'react'
import { PLAN_BY_DATE, isWorkout, type DayPlan, type Kind } from '../data/plan'
import { EXTRA_POINTS } from '../data/rewards'
import { dow, fromKey, todayKey } from '../lib/date'
import { weekDays } from '../lib/schedule'
import { gameStatus, useStore, type WorkoutRequest } from '../lib/store'
import { Art, Bubble, GrowBar, Pig, usePig, type Pose } from '../components/Art'
import { AttendancePage, useBoard } from '../components/Attendance'
import { RequestSheet, WorkoutPage } from '../components/DayDetail'
import { GamesSheet } from '../components/Games'
import { PigPage } from '../components/Growth'
import { IconMenu, IconNext } from '../components/Icons'
import InstallBanner from '../components/InstallBanner'
import PushCard from '../components/PushCard'
import { RecapSheet } from '../components/Recap'

const SAY: Record<Kind, string> = { rest: '', recovery: '', upper: '상체', lower: '하체', cardio: '유산소', treadmill: '런닝', upperWalk: '상체랑 런닝', lowerWalk: '하체랑 런닝' }
const SEEN = 'oww.said.seen'

export default function Today({ onOpenFree }: { onOpenFree?: () => void }) {
  const store = useStore()
  const { balance, requests, planOn, whyNot, requestFor, moveWorkout, signOut } = store
  const today = todayKey()
  const plan = planOn(today)
  const work = !!plan && isWorkout(plan.kind)
  const status = requestFor(today)?.status
  const pig = usePig()
  const board = useBoard()
  const [page, setPage] = useState<'list' | 'pig' | 'menu' | 'gift' | 'game' | 'extra' | 'recap' | null>(null)
  const [busy, setBusy] = useState(false)
  const close = () => setPage(null)

  // 신님 한마디: 최근 일주일 안에 온 것. 한 번 보면 접히고, 창문을 누르면 다시 보여요
  const said = lastSaid(requests, today)
  const [seen, setSeen] = useState(() => {
    try {
      return localStorage.getItem(SEEN)
    } catch {
      return null
    }
  })
  const [peek, setPeek] = useState(false)
  const saying = said && (peek || seen !== said.id)
  const tapWindow = () => {
    if (!said) return
    if (saying) {
      setSeen(said.id)
      setPeek(false)
      try {
        localStorage.setItem(SEEN, said.id)
      } catch {
        /* noop */
      }
    } else setPeek(true)
  }

  // 오늘 운동이 없으면: 이번 주에 못 한 운동 → 오늘 하기, 없으면 이번 주 남은 운동 → 미리 하기
  const free = (d: string) => {
    const p = planOn(d)
    const st = requestFor(d)?.status
    return p && isWorkout(p.kind) && st !== 'pending' && st !== 'approved' && !whyNot(p, today, today) ? p : undefined
  }
  const week = weekDays(today)
  const idle = !work && !status
  const missed = idle ? week.filter((d) => d < today).map(free).find(Boolean) : undefined
  const ahead = idle && !missed ? week.filter((d) => d > today).map(free).find(Boolean) : undefined
  const pull = (p: DayPlan) => {
    const lines = [`${dow(p.date)}요일 ${SAY[p.kind]}, 오늘 할까요?`]
    if (PLAN_BY_DATE[today]?.kind === 'recovery') lines.push('나이트 다음 날이니까 몸이 괜찮을 때만 해요.')
    if (!window.confirm(lines.join('\n'))) return
    setBusy(true)
    moveWorkout(p.origin ?? p.date, today)
      .then(close, () => undefined)
      .finally(() => setBusy(false))
  }

  let pose: Pose = 'wave'
  let say = ''
  if (status === 'approved') [pose, say] = ['cheer', '뿌듯해!']
  else if (status === 'pending') [pose, say] = ['cheer', '신님, 나 했어!']
  else if (status === 'rejected') [pose, say] = ['tired', '다시 해볼까?']
  else if (work) say = plan.kind.endsWith('Walk') ? `${SAY[plan.kind]}!` : `오늘은 ${SAY[plan.kind]}!`
  else if (missed) say = `못 한 ${SAY[missed.kind]} 할까?`
  else [pose, say] = ['sleep', '쿨쿨…']
  const night = pose === 'sleep'

  const game = gameStatus(store, today)
  const recapMonth = recapMonthFor(today)

  return (
    <main>
      <div className={`room${night ? ' night' : ''}`}>
        <button className="obj room-window" onClick={tapWindow} aria-label={said ? '신님 한마디 보기' : '창문'}>
          <Art name={night && !saying ? 'window-night' : 'window-day'} w="100%" />
        </button>
        <div className="room-shelf">
          <Art name="shelf" w="100%" />
          <i role="img" aria-label="우리 사진" />
        </div>
        <button className={`obj room-gift${board.freeBoxes ? ' dot' : ''}`} onClick={() => setPage('gift')} aria-label={`출석 선물${board.freeBoxes ? ', 무료 상자 있음' : ''}`}><Art name="gift" w="100%" /></button>
        <button className={`obj room-game${game.canPlay ? ' dot' : ''}`} onClick={() => setPage('game')} aria-label={`오늘의 게임${game.canPlay ? ', 아직 안 함' : ''}`}><Art name="capsule" w="100%" /></button>
        <Art name="rug" className="room-rug" />
        <button className="obj room-pig" onClick={() => setPage('pig')} aria-label={`${pig.name}, 성장 보기`}><Pig pose={pose} w="100%" /></button>
        <Bubble className="room-bubble">{say}</Bubble>
        {saying && <Bubble className="room-say" tail={4}>{said.text}</Bubble>}

        <div className="room-top">
          <button onClick={() => setPage('pig')} aria-label={`${pig.name}, 성장 보기`}>
            {pig.name}
            <GrowBar value={pig.progress} />
          </button>
          <span style={{ display: 'flex', alignItems: 'center' }}>
            <b style={{ fontSize: 20 }} aria-label={`${balance}포인트`}>{balance}</b>
            <button className="icon-btn" aria-label="메뉴" onClick={() => setPage('menu')}><IconMenu size={27} /></button>
          </span>
        </div>

        {(missed || (work && (!status || status === 'rejected'))) && (
          <div className="room-go">
            <button className="btn" style={{ minWidth: 250 }} disabled={busy} onClick={() => (missed ? pull(missed) : setPage('list'))}>{missed ? '오늘 하기' : '운동하러 가기'}</button>
          </div>
        )}
      </div>

      {page === 'list' && plan && <WorkoutPage plan={plan} today={today} onClose={close} />}
      {page === 'pig' && <PigPage onClose={close} />}
      {page === 'gift' && <AttendancePage onClose={close} onOpenFree={() => onOpenFree?.()} />}
      {page === 'game' && <GamesSheet onClose={close} />}
      {page === 'extra' && plan && <RequestSheet plan={plan} extra onClose={close} />}
      {page === 'recap' && recapMonth && <RecapSheet month={recapMonth} onClose={close} />}
      {page === 'menu' && (
        <div className="sheet-bg" onClick={close}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label="메뉴" onClick={(e) => e.stopPropagation()}>
            <div className="list">
              {plan && idle && <button onClick={() => setPage('extra')}><b>쉬는 날인데 운동했어</b><span>+{EXTRA_POINTS}P</span></button>}
              {ahead && <button disabled={busy} onClick={() => pull(ahead)}><b>{dow(ahead.date)}요일 {SAY[ahead.kind]} 미리 하기</b><IconNext size={20} /></button>}
              {recapMonth && <button onClick={() => setPage('recap')}><b>{Number(recapMonth.slice(5))}월 결산</b><IconNext size={20} /></button>}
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

function lastSaid(requests: WorkoutRequest[], today: string) {
  const r = [...requests].reverse().find((x) => x.status !== 'pending' && x.comment?.trim())
  if (!r || fromKey(today).getTime() - fromKey(r.date).getTime() > 7 * 86400000) return null
  return { id: `${r.id}:${r.status}`, text: r.comment!.trim() }
}

/** 결산을 보여줄 달: 그 달 마지막 날 ~ 다음 달 3일 */
function recapMonthFor(today: string): string | null {
  const d = fromKey(today)
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()
  if (d.getDate() === last) return today.slice(0, 7)
  if (d.getDate() <= 3) {
    const prev = new Date(d.getFullYear(), d.getMonth() - 1, 1)
    return `${prev.getFullYear()}-${String(prev.getMonth() + 1).padStart(2, '0')}`
  }
  return null
}
