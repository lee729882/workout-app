// 운동 중 모드: 동작 하나씩 보여주고, 세트가 끝나면 휴식 타이머를 돌려요.
// 순서는 한 동작을 3세트 다 하고 다음 동작으로.
// 쉬는 시간은 날짜마다 달라요 (12/15부터 세트 사이 20초, 다음 동작으로 넘어갈 때 30초). 30초 동작은 타이머로 해요.
import { useEffect, useState } from 'react'
import { type DayPlan } from '../data/plan'
import { movesFor, repsOf, restFor, videoUrl } from '../data/routines'
import { SETS, workoutSteps, isSetDone, setKey } from '../lib/checks'
import { useStore } from '../lib/store'
import { Art, Confetti, Pig, usePig } from './Art'
import { IconClose, IconInfo } from './Icons'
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

export default function WorkoutMode({ plan, onClose, onFinish, onPhoto }: { plan: DayPlan; onClose: () => void; onFinish: () => Promise<void>; onPhoto: () => void }) {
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
  const progress = Math.min(step, steps.length) / steps.length
  const pig = usePig()
  const [tip, setTip] = useState(false)
  const [sending, setSending] = useState(false)

  if (finished) {
    return (
      <div className="full" role="dialog" aria-modal="true" aria-label="운동 끝" style={{ background: '#fbe6df' }}>
        <Confetti />
        <h1 className="title big">다 했다!</h1>
        <Pig pose="cheer" className="pop-in" style={{ width: 'min(340px, 48dvh)' }} />
        <button
          className="btn wide"
          disabled={sending}
          onClick={() => {
            setSending(true)
            onFinish().catch(() => setSending(false))
          }}
        >
          신님한테 자랑하기
        </button>
        <button className="btn text" style={{ marginTop: -14 }} onClick={onPhoto}>사진 붙이기</button>
        <button className="icon-btn" aria-label="닫기" onClick={onClose} style={{ position: 'absolute', right: 10, top: 'calc(8px + var(--safe-t))' }}><IconClose size={26} /></button>
      </div>
    )
  }

  return (
    <div className="open-stage" style={{ background: resting ? '#dce8ee' : 'var(--paper)', transition: 'background .4s' }} role="dialog" aria-modal="true" aria-label="운동 중">
      <div className="open-inner" style={{ display: 'flex', flexDirection: 'column', overflowY: 'auto', padding: 'calc(10px + var(--safe-t)) 20px calc(18px + var(--safe-b))' }}>
        {/* 돼지가 깃발까지 걸어가요 = 얼마나 했는지 */}
        <div className="between" style={{ flex: 'none', gap: 6, marginRight: -10 }}>
          <div className="walk" role="img" aria-label={`${Math.round(progress * 100)}% 했어요`}>
            <i style={{ width: `${progress * 100}%` }} />
            <Art name={`walk-${pig.stage}`} style={{ left: `${progress * 100}%` }} />
            <Art name="i-flag" />
          </div>
          <button className="icon-btn" aria-label="운동 모드 닫기" onClick={onClose}><IconClose size={26} /></button>
        </div>

        {/* 쉬는 동안에는 숨기기만 해서, 다음 세트에 영상이 처음부터 다시 뜨지 않아요 */}
        {video && (
          <div aria-hidden={resting} style={resting ? { position: 'absolute', width: 2, height: 2, opacity: 0, overflow: 'hidden', pointerEvents: 'none' } : { flex: 'none', marginTop: 12, borderRadius: 24, overflow: 'hidden' }}>
            <MoveVideo id={video} name={move.name} clip={move.clip} />
          </div>
        )}

        {resting ? (
          <div className="rest-now">
            <div className="hand" role="timer" aria-live="off" style={{ fontSize: 'min(150px, 21dvh)', lineHeight: 1.1 }}>{left}</div>
            <Pig pose="tired" style={{ width: 'min(330px, calc(100dvh - 455px))', margin: '-8dvh 0 0' }} />
            <div style={{ fontSize: 18 }} className="muted">{move.name}</div>
            <button className="btn wide" onClick={() => setRestUntil(null)}>바로 하기</button>
            <button className="btn text" onClick={() => setRestUntil((t) => (t ?? Date.now()) + 10000)}>10초 더</button>
          </div>
        ) : (
          <div className="rest-now" style={{ gap: 6 }}>
            <button onClick={() => setTip(true)} aria-label={`${move.name} 자세 보기`} style={{ border: 0, background: 'none', padding: '4px 10px', display: 'flex', alignItems: 'center', gap: 6 }}>
              <h1 className="title" style={{ fontSize: 31 }}>{move.name}</h1>
              <span style={{ color: '#a8938b', display: 'flex' }}><IconInfo size={21} /></span>
            </button>
            <div className="muted" style={{ fontSize: 19 }}>{[move.weight, move.bothSides && '양쪽'].filter(Boolean).join(', ')}</div>
            <div className="hand" style={{ fontSize: 'clamp(72px, calc(100dvh - 530px), 150px)', lineHeight: 1.12 }} role={workLeft !== null ? 'timer' : undefined}>
              {move.secs ? (workLeft ?? move.secs) : reps}
              {move.secs && <span style={{ fontSize: '0.32em' }}>초</span>}
            </div>
            <div role="img" aria-label={`${SETS}세트 중 ${cur.set + 1}세트`} style={{ display: 'flex', gap: 12, margin: '6px 0 auto' }}>
              {Array.from({ length: SETS }, (_, n) => {
                const on = isSetDone(items, cur.move, n)
                return <i key={n} style={{ width: 22, height: 22, borderRadius: '50%', border: `2.5px solid ${on || n === cur.set ? 'var(--line-art)' : 'var(--line-2)'}`, background: on ? '#f59ca2' : '#fff' }} />
              })}
            </div>
            {move.secs && workLeft === null ? (
              <button className="btn wide" style={{ minHeight: 66 }} onClick={() => setWorkUntil(Date.now() + move.secs! * 1000)}>시작</button>
            ) : (
              <button className={workLeft !== null ? 'btn wide ghost' : 'btn wide'} style={{ minHeight: 66 }} onClick={doneSet}>{workLeft !== null ? '여기까지' : '했어요'}</button>
            )}
          </div>
        )}
      </div>

      {tip && (
        <div className="sheet-bg" style={{ zIndex: 50 }} onClick={() => setTip(false)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label={`${move.name} 자세`} onClick={(e) => e.stopPropagation()}>
            <h2 className="title">{move.name}</h2>
            <p style={{ margin: 0, fontSize: 18, lineHeight: 1.65 }}>{move.tip}</p>
            <div className="list">
              <button onClick={flipVideo}><b>{showVideo ? '영상 끄기' : '영상 켜기'}</b></button>
              <a href={videoUrl(move.video)} target="_blank" rel="noreferrer" style={{ textDecoration: 'none' }}><b>다른 영상 보기</b></a>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
