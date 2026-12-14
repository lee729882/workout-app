import { useState } from 'react'
import { KIND_LABEL, KIND_SHORT, PLAN_BY_DATE, isWorkout, type DayPlan } from '../data/plan'
import { EXTRA_POINTS, WEEKLY_GOAL } from '../data/rewards'
import { isHard, repsOf, tipFor } from '../data/routines'
import { dow, fromKey, longLabel, shortLabel, todayKey, weekStart } from '../lib/date'
import RecapCard from '../components/Recap'
import { AttendanceCard } from '../components/Attendance'
import { GameCard } from '../components/Games'
import { weekDays } from '../lib/schedule'
import { eul } from '../lib/text'
import { useStore } from '../lib/store'
import { DayCard, DayHeaderChips, RequestBar } from '../components/DayDetail'
import InstallBanner from '../components/InstallBanner'
import PushCard from '../components/PushCard'

export default function Today({ onOpenFree }: { onOpenFree?: () => void }) {
  const { balance, requests, planOn, nextWorkout, whyNot, requestFor, hasWorkout } = useStore()
  const today = todayKey()
  const plan = planOn(today)
  const next = nextWorkout(today)
  const todayHasWorkout = !!plan && isWorkout(plan.kind)
  const recapMonth = recapMonthFor(today)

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

  const headline = !plan
    ? '오늘은 계획이 없어요'
    : isWorkout(plan.kind)
      ? // 긴 이름(런닝머신, 상체+걷기)은 '데이'를 빼서 한 줄에 들어가게
        KIND_LABEL[plan.kind].length <= 3
        ? `오늘은 ${KIND_LABEL[plan.kind]} 데이!`
        : `오늘은 ${KIND_LABEL[plan.kind]}!`
      : plan.movedTo
        ? '오늘 운동은 옮겼어요'
        : plan.kind === 'recovery'
          ? '오늘은 회복하는 날'
          : '오늘은 쉬는 날'

  return (
    <main className="screen">
      <InstallBanner />
      <PushCard who="user" />
      {/* 날짜·포인트 한 줄, 제목은 화면 너비를 다 써서 한 줄로 */}
      <div>
        <div className="between">
          <span className="muted small">{longLabel(today)}</span>
          <span className="chip solid" style={{ background: 'var(--butter)', fontSize: 14 }}>{balance}P</span>
        </div>
        <h1 className="title" style={{ fontSize: 34, marginTop: 2 }}>{headline}</h1>
      </div>

      <WeekStrip today={today} doneThisWeek={doneThisWeek} />
      {recapMonth && <RecapCard month={recapMonth} />}
      {/* 출석·게임은 반반 작은 칸으로 (세로 길이 줄이기) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
        <AttendanceCard compact onOpenFree={() => onOpenFree?.()} />
        <GameCard compact />
      </div>

      {missed && <QuickMove plan={missed} today={today} title="못 한 운동이 있어요" action="오늘 하기" />}
      {ahead && <QuickMove plan={ahead} today={today} title="오늘 미리 할 수 있어요" action="미리 하기" />}

      {plan ? (
        <>
          <DayHeaderChips plan={plan} />
          {/* 운동 시작·완료 버튼을 동작 목록 위에: 스크롤 안 해도 바로 누를 수 있게 */}
          <RequestBar plan={plan} today={today} />
          <DayCard plan={plan} />
          {/* 메모와 팁은 쪽지 하나로 (강도 올린 날은 안전 안내가 꼭 보이게) */}
          {(plan.note || isWorkout(plan.kind)) && (
            <div className="note" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {plan.note && <span>📌 {plan.note}</span>}
              {isWorkout(plan.kind) && (!plan.note || isHard(plan)) && <span>{tipFor(plan)}</span>}
            </div>
          )}
        </>
      ) : (
        <div className="card empty">관리자가 새 달 계획을 넣으면 여기에 나와요.</div>
      )}

      {next && !todayHasWorkout && (
        <div className="card">
          <span className="tape" style={{ top: -10, right: 22, transform: 'rotate(5deg)', background: 'rgba(201,217,166,.85)' }} />
          <div className="muted small">다음 운동</div>
          <div className="hand" style={{ fontSize: 22, marginTop: 2 }}>
            {shortLabel(next.date)} {KIND_LABEL[next.kind]}
            {next.kind !== 'treadmill' && next.kind !== 'cardio' ? ` ${repsOf(next)}회 × 3세트` : ''}
          </div>
        </div>
      )}
    </main>
  )
}

/** 이번 주 7일: 완료 도장, 추가 운동, 오늘 표시 */
function WeekStrip({ today, doneThisWeek }: { today: string; doneThisWeek: number }) {
  const { planOn, requestFor } = useStore()
  const days = weekDays(today)
  const extras = days.filter((d) => {
    const p = planOn(d)
    return requestFor(d)?.status === 'approved' && !(p && isWorkout(p.kind))
  }).length
  const toBonus = Math.max(0, WEEKLY_GOAL - doneThisWeek)

  return (
    <div className="card" style={{ padding: '10px 8px' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: 2, textAlign: 'center' }}>
        {days.map((d) => {
          const p = planOn(d)
          const r = requestFor(d)
          const work = !!p && isWorkout(p.kind)
          const isToday = d === today
          const day = fromKey(d)
          return (
            <div
              key={d}
              style={{ borderRadius: 10, padding: '3px 0 4px', background: isToday ? 'var(--brown)' : work ? 'var(--workday)' : 'transparent', color: isToday ? '#fff8ec' : 'var(--ink)' }}
            >
              <div style={{ fontSize: 11, color: isToday ? '#fff8ec' : day.getDay() === 0 ? 'var(--stamp)' : 'var(--muted)' }}>{dow(d)}</div>
              <div style={{ fontSize: 15, fontWeight: 700 }}>{day.getDate()}</div>
              <div style={{ height: 20, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {r?.status === 'approved' ? (
                  work ? (
                    <span className="stamp" style={{ width: 20, height: 20, fontSize: 11, border: '1.5px solid var(--stamp)' }}>완</span>
                  ) : (
                    <span style={{ fontSize: 10, fontWeight: 700, background: '#e6f0d3', color: '#3b2f25', borderRadius: 6, padding: '0 4px' }}>+{EXTRA_POINTS}</span>
                  )
                ) : r?.status === 'pending' ? (
                  <span style={{ fontSize: 10 }}>⏳</span>
                ) : work && p ? (
                  <span style={{ fontSize: 11, whiteSpace: 'nowrap' }}>{KIND_SHORT[p.kind]}</span>
                ) : null}
              </div>
            </div>
          )
        })}
      </div>
      <div className="between" style={{ marginTop: 6, padding: '0 6px', fontSize: 12 }}>
        <span className="muted">이번 주 {Math.min(doneThisWeek, WEEKLY_GOAL)} / {WEEKLY_GOAL}{extras ? ` · 추가 운동 ${extras}번` : ''}</span>
        <span style={{ fontWeight: 700 }}>{toBonus ? `보너스까지 ${toBonus}번` : '이번 주 보너스 달성! 🎉'}</span>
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
    if (base?.kind === 'recovery') lines.push('', '⚠️ 오늘은 나이트 다음 회복하는 날이에요. 몸이 괜찮을 때만 해주세요.')
    if (PLAN_BY_DATE[origin]?.place === 'parents' && base?.place !== 'parents') lines.push('', '본가가 아닌 날이라 집에서 할 수 있는 운동으로 바뀌어요.')
    if (!window.confirm(lines.join('\n'))) return
    setBusy(true)
    moveWorkout(origin, today).catch(() => setBusy(false))
  }

  return (
    <div className="card row" style={{ gap: 12, padding: '12px 14px', background: '#fffdf8', boxShadow: '0 0 0 2px var(--butter), 0 12px 24px -14px rgba(59,47,37,.5)' }}>
      <span aria-hidden="true" style={{ fontSize: 24 }}>🔁</span>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 700, fontSize: 14 }}>{title}</div>
        <div className="muted" style={{ fontSize: 12 }}>
          {shortLabel(plan.date)} {KIND_LABEL[plan.kind]} · 같은 주라 옮길 수 있어요
        </div>
      </div>
      <button className="btn sm" disabled={busy} onClick={go}>{action}</button>
    </div>
  )
}
