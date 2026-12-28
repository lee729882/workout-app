import { useState } from 'react'
import { KIND_LABEL, KIND_SHORT, PLAN_BY_DATE, isWorkout, type DayPlan } from '../data/plan'
import { WEEKLY_GOAL } from '../data/rewards'
import { roomProgress } from '../data/room'
import { dow, fromKey, longLabel, shortLabel, todayKey, weekStart } from '../lib/date'
import { weekDays } from '../lib/schedule'
import { useStore, type WorkoutRequest } from '../lib/store'
import { eul, eulga } from '../lib/text'
import { workoutMeta, workoutTitle } from '../lib/title'
import RecapCard from '../components/Recap'
import { AttendanceTile } from '../components/Attendance'
import { Face } from '../components/Characters'
import { RequestBar, WorkoutPage } from '../components/DayDetail'
import { GameTile } from '../components/Games'
import { IconMenu, IconNext } from '../components/Icons'
import InstallBanner from '../components/InstallBanner'
import PushCard from '../components/PushCard'
import { RoomPage, RoomScene } from '../components/Room'
import SettingsSheet from '../components/Settings'

export default function Today({ onOpenFree }: { onOpenFree?: () => void }) {
  const { balance, requests, planOn, nextWorkout, whyNot, requestFor, hasWorkout } = useStore()
  const today = todayKey()
  const plan = planOn(today)
  const next = nextWorkout(today)
  const todayHasWorkout = !!plan && isWorkout(plan.kind)
  const recapMonth = recapMonthFor(today)
  const [page, setPage] = useState<'list' | 'room' | 'menu' | null>(null)

  const wk = weekStart(today)
  const doneThisWeek = new Set(requests.filter((r) => r.status === 'approved' && weekStart(r.date) === wk && hasWorkout(r.date)).map((r) => r.date)).size

  // 오늘 운동이 없으면: 이번 주에 못 한 운동 → 오늘 하기, 없으면 이번 주 남은 운동 → 미리 하기
  const free = (d: string) => {
    const p = planOn(d)
    const r = requestFor(d)
    return p && isWorkout(p.kind) && r?.status !== 'pending' && r?.status !== 'approved' && !whyNot(p, today, today) ? p : undefined
  }
  const week = weekDays(today)
  const missed = todayHasWorkout ? undefined : week.filter((d) => d < today).map(free).find(Boolean)
  const ahead = todayHasWorkout || missed ? undefined : week.filter((d) => d > today).map(free).find(Boolean)

  const todayReq = requestFor(today)
  const approved = requests.filter((r) => r.status === 'approved').length
  const room = roomProgress(approved)
  const title = !plan
    ? '오늘은 계획이 없어요'
    : isWorkout(plan.kind)
      ? workoutTitle(plan)
      : plan.movedTo
        ? '오늘 운동은 옮겼어요'
        : plan.kind === 'recovery'
          ? '오늘은 회복하는 날'
          : '오늘은 쉬는 날'

  return (
    <main style={{ paddingBottom: 'calc(84px + var(--safe-b))' }}>
      <div className="scene">
        <button onClick={() => setPage('room')} aria-label="우리 방 보기" style={{ display: 'block', width: '100%', padding: 0, border: 0, background: 'none' }}>
          <RoomScene approved={approved} pose={todayHasWorkout && todayReq?.status !== 'approved' ? 'cheer' : 'stand'} />
        </button>
        <div className="scene-bar">
          <span>{longLabel(today)}</span>
          <span>{balance}P</span>
          <button className="icon-btn" aria-label="메뉴" onClick={() => setPage('menu')}><IconMenu /></button>
        </div>
        <div className="bubble"><span>{bubbleFor(plan, todayReq?.status === 'approved', requests, today)}</span></div>
      </div>

      <div className="screen under" style={{ paddingBottom: 20 }}>
        <div>
          <h1 className="title">{title}</h1>
          <div className="muted" style={{ fontSize: 15, marginTop: 5, lineHeight: 1.5 }}>
            {todayHasWorkout && plan ? workoutMeta(plan) : plan?.note ?? (next ? `다음 운동은 ${shortLabel(next.date)} ${KIND_LABEL[next.kind]}` : '푹 쉬는 것도 운동이에요')}
          </div>
        </div>

        {missed && <QuickMove plan={missed} today={today} title="못 한 운동이 있어요" action="오늘 하기" />}
        {ahead && <QuickMove plan={ahead} today={today} title="미리 해둘 수도 있어요" action="미리 하기" />}
        {plan && <RequestBar plan={plan} today={today} onList={() => setPage('list')} />}
        {/* 강도·안전 안내는 운동 목록에 있어요 */}
        {todayHasWorkout && plan?.note && todayReq?.status !== 'approved' && <div className="note"><b>{plan.note}</b></div>}

        <div>
          <div className="halves">
            <AttendanceTile onOpenFree={() => onOpenFree?.()} />
            <GameTile />
          </div>
          <div className="list" style={{ borderTop: 0 }}>
            <button onClick={() => setPage('room')}>
              <b>우리 방 {room.have}개</b>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>{room.next ? `${room.left}번 더 하면 ${room.next.name}` : '다 모았어요'}<IconNext size={18} /></span>
            </button>
          </div>
        </div>
        <WeekStrip today={today} doneThisWeek={doneThisWeek} />
        {recapMonth && <RecapCard month={recapMonth} />}
        <InstallBanner />
        <PushCard who="user" />
      </div>

      {page === 'list' && plan && <WorkoutPage plan={plan} today={today} onClose={() => setPage(null)} />}
      {page === 'room' && <RoomPage onClose={() => setPage(null)} />}
      {page === 'menu' && <SettingsSheet onClose={() => setPage(null)} />}
    </main>
  )
}

/** 신의 말풍선: 최근 일주일 안에 관리자가 남긴 한마디, 없으면 오늘에 맞는 말 */
function bubbleFor(plan: DayPlan | undefined, done: boolean, requests: WorkoutRequest[], today: string) {
  const last = [...requests].reverse().find((r) => r.status !== 'pending' && r.comment?.trim())
  if (last && fromKey(today).getTime() - fromKey(last.date).getTime() <= 7 * 86400000) return last.comment!.trim()
  if (done) return '오늘 최고였어. 이제 쉬어!'
  if (!plan) return '오늘도 반가워!'
  if (plan.kind === 'recovery') return '나이트 고생했어. 푹 자!'
  if (!isWorkout(plan.kind)) return '오늘은 푹 쉬어. 물은 많이!'
  const k = KIND_LABEL[plan.kind]
  return `오늘은 ${k}${eulga(k)} 기다려!`
}

/** 이번 주 7일: 한 날, 운동 있는 날, 오늘 */
function WeekStrip({ today, doneThisWeek }: { today: string; doneThisWeek: number }) {
  const { planOn, requestFor } = useStore()
  const toBonus = Math.max(0, WEEKLY_GOAL - doneThisWeek)
  return (
    <div>
      <div className="between small" style={{ marginBottom: 10 }}>
        <b style={{ fontSize: 16, fontWeight: 800 }}>이번 주 {Math.min(doneThisWeek, WEEKLY_GOAL)} / {WEEKLY_GOAL}</b>
        <span className="muted">{toBonus ? `${toBonus}번 더 하면 보너스` : '보너스 받았어요'}</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 4, textAlign: 'center' }}>
        {weekDays(today).map((d) => {
          const p = planOn(d)
          const st = requestFor(d)?.status
          const work = !!p && isWorkout(p.kind)
          const isToday = d === today
          return (
            <div key={d} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5, padding: '9px 0', borderRadius: 12, background: isToday ? 'var(--green)' : work ? 'var(--mint)' : 'transparent', color: isToday ? '#fff' : 'var(--ink)' }}>
              <span style={{ fontSize: 13, color: isToday ? '#fff' : 'var(--muted)' }}>{dow(d)}</span>
              <span style={{ fontSize: 16, fontWeight: work ? 900 : 500 }}>{fromKey(d).getDate()}</span>
              <span style={{ height: 24, fontSize: 12, fontWeight: 700, display: 'flex', alignItems: 'center', whiteSpace: 'nowrap' }}>
                {st === 'approved' ? <Face who="user" size={24} /> : st === 'pending' ? '확인 중' : work && p ? KIND_SHORT[p.kind] : ''}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}

/** 결산 카드를 보여줄 달: 그 달 마지막 날 ~ 다음 달 3일 */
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

function QuickMove({ plan, today, title, action }: { plan: DayPlan; today: string; title: string; action: string }) {
  const { moveWorkout } = useStore()
  const [busy, setBusy] = useState(false)
  const origin = plan.origin ?? plan.date
  const base = PLAN_BY_DATE[today]

  const go = async () => {
    const k = KIND_LABEL[plan.kind]
    const lines = [`${shortLabel(plan.date)} ${k}${eul(k)} 오늘 할까요?`]
    if (base?.kind === 'recovery') lines.push('', '오늘은 나이트 다음 회복하는 날이에요. 몸이 괜찮을 때만 해주세요.')
    if (PLAN_BY_DATE[origin]?.place === 'parents' && base?.place !== 'parents') lines.push('', '본가가 아닌 날이라 집에서 할 수 있는 운동으로 바뀌어요.')
    if (!window.confirm(lines.join('\n'))) return
    setBusy(true)
    moveWorkout(origin, today).catch(() => setBusy(false))
  }

  return (
    <div className="between" style={{ background: 'var(--note)', borderRadius: 14, padding: '12px 12px 12px 14px' }}>
      <div style={{ minWidth: 0 }}>
        <div style={{ fontWeight: 800, fontSize: 16 }}>{title}</div>
        <div className="muted small" style={{ marginTop: 2 }}>{shortLabel(plan.date)} {KIND_LABEL[plan.kind]}</div>
      </div>
      <button className="btn sm dark" disabled={busy} onClick={go}>{action}</button>
    </div>
  )
}
