// 운동 중 모드: 동작 하나씩 보여주고, 세트가 끝나면 휴식 타이머를 돌려요.
// 순서는 한 동작을 3세트 다 하고 다음 동작으로.
// 쉬는 시간은 날짜마다 달라요 (12/15부터 세트 사이 20초, 다음 동작으로 넘어갈 때 30초). 30초 동작은 타이머로 해요.
import { useEffect, useRef, useState } from 'react'
import { KIND_LABEL, type DayPlan } from '../data/plan'
import { movesFor, repsOf, restFor, videoUrl } from '../data/routines'
import { SETS, workoutSteps, isSetDone, setKey } from '../lib/checks'
import { useStore } from '../lib/store'
import { PigArt } from './Characters'
import { IconCheck, IconClose } from './Icons'
import MoveVideo from './MoveVideo'

const VIDEO_KEY = 'oww.workout.video'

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
  // 30초 동작: 시작을 누르면 끝나는 시각
  const [workUntil, setWorkUntil] = useState<number | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const started = useRef(Date.now())
  const [showVideo, setShowVideo] = useState(() => {
    try {
      return localStorage.getItem(VIDEO_KEY) !== 'off'
    } catch {
      return true
    }
  })
  const flipVideo = () => {
    setShowVideo(!showVideo)
    try {
      localStorage.setItem(VIDEO_KEY, showVideo ? 'off' : 'on')
    } catch {
      /* noop */
    }
  }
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
  const video = showVideo && !finished && move.yt
  const progress = Math.round((Math.min(step, steps.length) / steps.length) * 100)
  const amount = move.secs ? `${move.secs}초` : `${reps}회`

  return (
    <div className="open-stage" style={{ background: 'var(--green)', color: '#fff' }} role="dialog" aria-modal="true" aria-label="운동 중">
      <div className="open-inner" style={{ display: 'flex', flexDirection: 'column', overflowY: 'auto', paddingTop: 'calc(8px + var(--safe-t))', paddingBottom: 'calc(20px + var(--safe-b))' }}>
        <div className="between" style={{ padding: '0 6px 0 20px', flex: 'none', minHeight: 48 }}>
          <span style={{ fontSize: 15, fontWeight: 700 }}>{finished ? KIND_LABEL[plan.kind] : `${cur.move + 1} / ${moves.length} 동작`}</span>
          <span className="row" style={{ gap: 4 }}>
            <span style={{ fontSize: 15 }}>{elapsed}</span>
            {!finished && move.yt && (
              <button onClick={flipVideo} aria-pressed={showVideo} style={{ background: 'none', border: 0, fontSize: 15, minHeight: 44, padding: '0 10px', textDecoration: 'underline', textUnderlineOffset: 4 }}>
                {showVideo ? '영상 끄기' : '영상 켜기'}
              </button>
            )}
            <button className="icon-btn" aria-label="운동 모드 닫기" onClick={onClose}><IconClose /></button>
          </span>
        </div>
        <div style={{ height: 5, flex: 'none', background: 'var(--green-2)' }}>
          <div style={{ width: `${progress}%`, height: '100%', background: '#fff', transition: 'width .3s' }} />
        </div>

        {/* 운동할 때와 쉴 때 같은 자리에 둬서, 세트가 바뀌어도 영상이 처음부터 다시 시작하지 않아요 */}
        {video && <MoveVideo id={video} name={move.name} clip={move.clip} />}

        {finished ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14, textAlign: 'center', padding: '0 20px' }}>
            <PigArt size={190} pose="cheer" />
            <h1 className="title" style={{ fontSize: 40 }}>다 했다!</h1>
            <div style={{ fontSize: 16, lineHeight: 1.6 }}>{moves.length}동작 3세트, {minutes}분 걸렸어요.<br />스트레칭 5분도 잊지 말기!</div>
            <button className="btn white" style={{ width: '100%', marginTop: 14 }} onClick={onFinish}>신님한테 알리기</button>
            <button className="btn" style={{ width: '100%', background: 'var(--green-2)' }} onClick={onClose}>닫기</button>
          </div>
        ) : resting ? (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '20px 20px 0', gap: 14 }}>
            <div className="between" style={{ flex: 1, minHeight: 170 }}>
              <div>
                <div style={{ fontSize: 17, fontWeight: 700 }}>숨 고르기</div>
                <div className="hand" role="timer" aria-live="off" style={{ fontSize: 124, lineHeight: 1.1 }}>{left}</div>
              </div>
              <PigArt size={140} pose="tired" />
            </div>
            <div style={{ borderTop: '1px solid #6e938b', paddingTop: 14, display: 'flex', flexDirection: 'column', gap: 5 }}>
              <div style={{ fontSize: 20, fontWeight: 800 }}>{move.name} {cur.set + 1}세트</div>
              <div style={{ fontSize: 15, color: '#d3e2de' }}>{amount} · {move.weight}{move.bothSides ? ' · 양쪽 각각' : ''}</div>
            </div>
            <div className="row">
              <button className="btn" style={{ minHeight: 62, background: 'var(--green-2)' }} onClick={() => setRestUntil((t) => (t ?? Date.now()) + 10000)}>10초 더</button>
              <button className="btn white" style={{ flex: 1, minHeight: 62 }} onClick={() => setRestUntil(null)}>바로 시작</button>
            </div>
          </div>
        ) : (
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '20px 20px 0', gap: 14 }}>
            <div>
              <h1 className="title" style={{ fontSize: 32 }}>{move.name}</h1>
              <div style={{ fontSize: 16, color: '#d3e2de', marginTop: 4 }}>{move.weight}{move.bothSides ? ' · 양쪽 각각' : ''}</div>
            </div>
            <div className="between">
              <div className="hand" style={{ fontSize: 54, lineHeight: 1.1 }} role={workLeft !== null ? 'timer' : undefined}>
                {move.secs ? `${workLeft ?? move.secs}초` : amount}
              </div>
              <div className="row" aria-label={`${SETS}세트 중 ${cur.set + 1}세트`} style={{ gap: 8 }}>
                {Array.from({ length: SETS }, (_, n) => {
                  const on = isSetDone(items, cur.move, n)
                  const now = n === cur.set
                  return (
                    <span key={n} aria-hidden="true" style={{ width: 42, height: 42, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 800, border: `2px solid ${now || on ? '#fff' : '#8fb0a8'}`, background: on ? '#fff' : 'transparent', color: on ? 'var(--green)' : now ? '#fff' : '#c5d6d1' }}>
                      {on ? <IconCheck size={20} strokeWidth={3} /> : n + 1}
                    </span>
                  )
                })}
              </div>
            </div>
            <div style={{ flex: 1, display: 'flex', alignItems: 'flex-end', gap: 8 }}>
              <div style={{ flex: 1, fontSize: 15, lineHeight: 1.6, alignSelf: 'flex-start' }}>
                {move.tip}
                <div><a href={videoUrl(move.video)} target="_blank" rel="noreferrer" style={{ color: '#fff', display: 'inline-block', padding: '8px 0' }}>다른 영상 찾아보기</a></div>
              </div>
              <span className="tall-only"><PigArt size={104} pose="cheer" /></span>
            </div>
            {move.secs && workLeft === null ? (
              <button className="btn white" style={{ minHeight: 64, fontSize: 19 }} onClick={() => setWorkUntil(Date.now() + move.secs! * 1000)}>{move.secs}초 시작</button>
            ) : (
              <button className="btn white" style={{ minHeight: 64, fontSize: 19 }} onClick={doneSet}>
                {workLeft !== null ? '여기까지 할게요' : next ? `${cur.set + 1}세트 끝, ${next.move === cur.move ? rest.set : rest.move}초 쉬기` : '마지막 세트 끝!'}
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
