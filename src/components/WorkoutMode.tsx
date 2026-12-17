// 운동 중 모드: 동작 하나씩 보여주고, 세트가 끝나면 휴식 타이머를 돌려요.
// 순서는 한 동작을 3세트 다 하고 다음 동작으로.
// 쉬는 시간은 날짜마다 달라요 (12/15부터 세트 사이 20초, 다음 동작으로 넘어갈 때 30초). 30초 동작은 타이머로 해요.
import { useEffect, useRef, useState } from 'react'
import { KIND_LABEL, type DayPlan } from '../data/plan'
import { movesFor, repsOf, restFor, videoUrl } from '../data/routines'
import { SETS, workoutSteps, isSetDone, setKey } from '../lib/checks'
import { useStore } from '../lib/store'
import { IconClose, IconPlay } from './Icons'

const buzz = (p: number[]) => {
  try {
    navigator.vibrate?.(p)
  } catch {
    /* 아이폰은 진동 없음 */
  }
}

/** 화면이 꺼지지 않게 (지원하는 휴대폰만) */
function useWakeLock() {
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null
    const nav = navigator as Navigator & { wakeLock?: { request: (t: 'screen') => Promise<{ release: () => Promise<void> }> } }
    const get = () => nav.wakeLock?.request('screen').then((l) => (lock = l), () => undefined)
    get()
    const again = () => document.visibilityState === 'visible' && get()
    document.addEventListener('visibilitychange', again)
    return () => {
      document.removeEventListener('visibilitychange', again)
      lock?.release().catch(() => undefined)
    }
  }, [])
}

export default function WorkoutMode({ plan, onClose, onFinish }: { plan: DayPlan; onClose: () => void; onFinish: () => void }) {
  const { checks, toggleCheck } = useStore()
  const moves = movesFor(plan)
  const reps = repsOf(plan)
  const steps = workoutSteps(moves.length)
  const rest = restFor(plan)
  const items = checks[plan.date] ?? []
  const firstTodo = steps.findIndex((s) => !isSetDone(items, s.move, s.set))

  const [step, setStep] = useState(firstTodo === -1 ? steps.length : firstTodo)
  const [restUntil, setRestUntil] = useState<number | null>(null)
  const [restTotal, setRestTotal] = useState(rest.set)
  // 30초 동작: 시작을 누르면 끝나는 시각
  const [workUntil, setWorkUntil] = useState<number | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const started = useRef(Date.now())
  useWakeLock()

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(t)
  }, [])

  const left = restUntil ? Math.max(0, Math.ceil((restUntil - now) / 1000)) : 0
  const resting = restUntil !== null && left > 0

  // 쉬는 시간이 끝나면 진동하고 다음 동작으로
  useEffect(() => {
    if (restUntil !== null && left === 0) {
      buzz([200, 100, 200])
      setRestUntil(null)
    }
  }, [left, restUntil])

  const finished = step >= steps.length
  const cur = steps[Math.min(step, steps.length - 1)]
  // 이미 체크해 둔 세트는 건너뛰어요
  const doneNow = (s: { move: number; set: number }) => isSetDone(items, s.move, s.set) || (s.move === cur.move && s.set === cur.set)
  const nextIdx = steps.findIndex((s, i) => i > step && !doneNow(s))
  const next = nextIdx === -1 ? undefined : steps[nextIdx]
  const move = moves[cur.move]
  const minutes = Math.floor((now - started.current) / 60000)
  const elapsed = `${minutes}:${String(Math.floor((now - started.current) / 1000) % 60).padStart(2, '0')}`

  const doneSet = () => {
    setWorkUntil(null)
    if (!isSetDone(items, cur.move, cur.set)) toggleCheck(plan.date, setKey(cur.move, cur.set))
    buzz([60])
    if (!next) {
      setStep(steps.length)
      return
    }
    const secs = next.move === cur.move ? rest.set : rest.move
    setRestTotal(secs)
    setRestUntil(Date.now() + secs * 1000)
    setStep(nextIdx)
  }

  // 30초 동작은 시간이 다 되면 저절로 세트 끝
  const workLeft = workUntil ? Math.max(0, Math.ceil((workUntil - now) / 1000)) : null
  useEffect(() => {
    if (workLeft === 0) {
      buzz([200, 100, 200])
      doneSet()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workLeft])
  const ring = 2 * Math.PI * 104
  const progress = Math.round((Math.min(step, steps.length) / steps.length) * 100)

  return (
    <div className="open-stage" style={{ background: '#3b2f25', color: '#fff8ec' }} role="dialog" aria-modal="true" aria-label="운동 중">
      <div className="open-inner" style={{ display: 'flex', flexDirection: 'column', gap: 14, padding: 'calc(20px + var(--safe-t)) 20px calc(24px + var(--safe-b))' }}>
        <div className="between">
          <span style={{ fontSize: 13, opacity: 0.85 }}>
            {KIND_LABEL[plan.kind]} · {finished ? '끝!' : `${SETS}세트 중 ${cur.set + 1}세트`}
          </span>
          <span className="row" style={{ gap: 6 }}>
            <span style={{ fontSize: 13, opacity: 0.85 }}>⏱ {elapsed}</span>
            <button aria-label="운동 모드 닫기" onClick={onClose} style={{ background: 'none', border: 0, color: '#fff8ec', padding: 6 }}><IconClose /></button>
          </span>
        </div>
        <div style={{ height: 6, borderRadius: 99, background: 'rgba(255,248,236,.2)', overflow: 'hidden' }}>
          <div style={{ width: `${progress}%`, height: '100%', background: 'var(--butter)', transition: 'width .3s' }} />
        </div>

        {finished ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, textAlign: 'center' }}>
            <div className="hand" style={{ fontSize: 56, color: 'var(--butter)' }}>다 했다!</div>
            <div style={{ fontSize: 15, opacity: 0.9 }}>{moves.length}동작 × {SETS}세트 · {minutes}분 걸렸어요</div>
            <div className="hand" style={{ fontSize: 20, opacity: 0.9 }}>마무리 스트레칭 5분도 잊지 말기!</div>
            <button className="btn" style={{ width: '100%', marginTop: 16, background: 'var(--butter)', color: 'var(--ink)' }} onClick={onFinish}>
              완료 요청 보내기
            </button>
            <button className="btn" style={{ width: '100%', background: 'rgba(255,248,236,.12)' }} onClick={onClose}>닫기</button>
          </div>
        ) : resting ? (
          <>
            <div className="hand" style={{ textAlign: 'center', fontSize: 26, color: 'var(--butter)', marginTop: 8 }}>쉬는 시간</div>
            <div style={{ position: 'relative', width: 240, height: 240, margin: '0 auto' }}>
              <svg viewBox="0 0 240 240" width="240" height="240" aria-hidden="true" style={{ transform: 'rotate(-90deg)' }}>
                <circle cx="120" cy="120" r="104" fill="none" stroke="rgba(255,248,236,.15)" strokeWidth="16" />
                <circle cx="120" cy="120" r="104" fill="none" stroke="var(--butter)" strokeWidth="16" strokeLinecap="round" strokeDasharray={`${(left / restTotal) * ring} ${ring}`} />
              </svg>
              <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }} role="timer" aria-live="off">
                <span className="hand" style={{ fontSize: 76, lineHeight: 1 }}>{left}</span>
                <span style={{ fontSize: 13, opacity: 0.8 }}>초 남음 · {restTotal === rest.set ? `세트 사이 ${rest.set}초` : `동작 사이 ${rest.move}초`}</span>
              </div>
            </div>
            <NextCard name={move.name} both={move.bothSides} amount={move.secs ? `${move.secs}초` : `${reps}회`} weight={move.weight} tip={move.tip} label={`다음: ${cur.set + 1}세트`} />
            <div className="row" style={{ marginTop: 'auto' }}>
              <button className="btn" style={{ flex: 1, background: 'rgba(255,248,236,.12)' }} onClick={() => setRestUntil((t) => (t ?? Date.now()) + 10000)}>+10초</button>
              <button className="btn" style={{ flex: 2, background: 'var(--butter)', color: 'var(--ink)' }} onClick={() => setRestUntil(null)}>바로 시작</button>
            </div>
          </>
        ) : (
          <>
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 10, textAlign: 'center' }}>
              <div style={{ fontSize: 14, opacity: 0.8 }}>동작 {cur.move + 1} / {moves.length}</div>
              <div className="hand" style={{ fontSize: move.name.length + (move.bothSides ? 5 : 0) > 9 ? 34 : 44, lineHeight: 1.15, wordBreak: 'keep-all' }}>{move.name}{move.bothSides ? ' (양쪽)' : ''}</div>
              <div className="hand" style={{ fontSize: 64, color: 'var(--butter)', lineHeight: 1 }} role={workLeft !== null ? 'timer' : undefined}>
                {move.secs ? `${workLeft ?? move.secs}초` : `${reps}회`}
              </div>
              {move.secs && <div style={{ fontSize: 13, opacity: 0.8 }}>{workLeft !== null ? '멈추지 말고 계속!' : '시작을 누르면 30초를 세어줘요'}</div>}
              <div style={{ fontSize: 15 }}>{move.weight}{move.bothSides ? ' · 양쪽 각각' : ''}</div>
              <div style={{ fontSize: 14, opacity: 0.85, lineHeight: 1.6, background: 'rgba(255,248,236,.08)', borderRadius: 14, padding: '12px 14px', textAlign: 'left' }}>
                {move.tip}
                <div style={{ marginTop: 6 }}>
                  <a href={videoUrl(move.video)} target="_blank" rel="noreferrer" style={{ color: 'var(--butter)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                    <IconPlay size={14} /> 자세 영상
                  </a>
                </div>
              </div>
            </div>
            {move.secs && workLeft === null ? (
              <button className="btn" style={{ background: 'var(--butter)', color: 'var(--ink)', minHeight: 64, fontSize: 19 }} onClick={() => setWorkUntil(Date.now() + move.secs! * 1000)}>
                ⏱ {move.secs}초 시작
              </button>
            ) : (
              <button className="btn" style={{ background: 'var(--butter)', color: 'var(--ink)', minHeight: 64, fontSize: 19 }} onClick={doneSet}>
                {workLeft !== null ? '여기까지 할게요' : next ? '세트 끝! 쉬기' : '마지막 세트 끝!'}
              </button>
            )}
            {next && <div style={{ textAlign: 'center', fontSize: 12, opacity: 0.7 }}>다음: {moves[next.move].name} · {next.set + 1}세트</div>}
          </>
        )}
      </div>
    </div>
  )
}

function NextCard(p: { name: string; both?: boolean; amount: string; weight: string; tip: string; label: string }) {
  return (
    <div style={{ background: 'rgba(255,248,236,.08)', borderRadius: 16, padding: '14px 16px' }}>
      <div style={{ fontSize: 12, opacity: 0.7 }}>{p.label}</div>
      <div className="between">
        <span className="hand" style={{ fontSize: 26 }}>{p.name}{p.both ? ' (양쪽)' : ''}</span>
        <span style={{ fontSize: 14, whiteSpace: 'nowrap' }}>{p.amount} · {p.weight}</span>
      </div>
      <div style={{ fontSize: 12, opacity: 0.8, lineHeight: 1.5 }}>{p.tip}</div>
    </div>
  )
}
