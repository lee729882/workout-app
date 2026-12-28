// 오늘의 게임: 스크래치 · 돌림판 · 카드 뽑기 · 자세 OX 중 하루 1번
// 결과는 서버(play_game)에서 뽑아요. 화면은 그 결과를 보여주는 연출이에요.
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { GAME_META, GAME_ORDER, type GameId, type Prize } from '../data/daily'
import { BOX_PRICE } from '../data/rewards'
import { todayKey } from '../lib/date'
import { gameStatus, useStore, type GameResult } from '../lib/store'
import { Art, Pig } from './Art'
import Page from './Page'

const buzz = (p: number[]) => {
  try {
    navigator.vibrate?.(p)
  } catch {
    /* noop */
  }
}

/** 방의 뽑기 기계를 누르면: 오늘의 게임 */
export function GamesSheet({ onClose }: { onClose: () => void }) {
  const store = useStore()
  const { plays, canPlay } = gameStatus(store, todayKey())
  const played = canPlay ? undefined : plays[0]
  const [game, setGame] = useState<GameId | null>(null)

  return (
    <Page label="오늘의 게임" onClose={() => (game ? setGame(null) : onClose())}>
      <div style={{ minHeight: '100%', padding: 'calc(64px + var(--safe-t)) 22px 0', display: 'flex', flexDirection: 'column', gap: 18 }}>
        {game && (
          <div style={{ margin: 'auto 0', paddingBottom: '12dvh', display: 'flex', flexDirection: 'column', gap: 18 }}>
            <h1 className="title" style={{ textAlign: 'center' }}>{GAME_META[game].title}</h1>
            {game === 'scratch' && <Scratch onBack={() => setGame(null)} />}
            {game === 'wheel' && <Wheel onBack={() => setGame(null)} />}
            {game === 'card' && <Cards onBack={() => setGame(null)} />}
            {game === 'ox' && <OX onBack={() => setGame(null)} />}
          </div>
        )}

        {!game && played && (
          <div style={{ margin: 'auto', paddingBottom: 90, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, textAlign: 'center' }}>
            <Pig w={250} pose={played.points ? 'cheer' : 'wave'} />
            <h1 className="title big">{played.points ? `+${played.points}P` : played.label}</h1>
            <span className="muted" style={{ fontSize: 19 }}>내일 또 해요</span>
          </div>
        )}
        {!game && !played && (
          <div style={{ margin: 'auto 0', paddingBottom: '12dvh' }}>
            <h1 className="title" style={{ textAlign: 'center' }}>뭐 할까?</h1>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 14, margin: '14px 0' }}>
              {GAME_ORDER.map((g) => (
                <button key={g} onClick={() => setGame(g)} style={{ border: 0, borderRadius: 30, background: '#fff', padding: '26px 8px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, fontWeight: 800, fontSize: 19 }}>
                  <Art name={`i-${g}`} w={92} />
                  {GAME_META[g].title}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </Page>
  )
}

/** 결과 한 줄 + 돌아가기 */
function ResultBar({ r, onBack }: { r: GameResult | null; onBack: () => void }) {
  const { nums } = useStore()
  if (!r) return null
  const text = r.kind === 'discount' ? `상자 할인권! 다음 상자는 ${Math.max(BOX_PRICE - (nums.box_discount || 0), 0)}P` : r.points ? `${r.points}P 받았어요!` : `${r.label}! 내일 또 해요`
  return (
    <div className="reveal" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div className="hand" style={{ textAlign: 'center', fontSize: 32, color: r.points >= 10 || r.kind ? 'var(--stamp)' : 'var(--ink)' }}>{text}</div>
      <button className="btn wide" onClick={onBack}>좋아요</button>
    </div>
  )
}

/** 서버에 한 번만 물어보고 결과를 기억해요 */
function usePlay(game: GameId) {
  const { playGame } = useStore()
  const [result, setResult] = useState<GameResult | null>(null)
  const [busy, setBusy] = useState(false)
  // 화면이 두 번 그려져도 서버에는 한 번만 물어봐요
  const started = useRef(false)
  const play = async (choice?: string) => {
    if (started.current) return result
    started.current = true
    setBusy(true)
    try {
      const r = await playGame(game, choice)
      setResult(r)
      return r
    } catch {
      started.current = false
      return null
    } finally {
      setBusy(false)
    }
  }
  return { result, busy, play }
}

/* ───────── 스크래치 ───────── */
function Scratch({ onBack }: { onBack: () => void }) {
  const { result, play } = usePlay('scratch')
  const canvas = useRef<HTMLCanvasElement>(null)
  const [revealed, setRevealed] = useState(false)
  const drawing = useRef(false)

  // 들어오자마자 결과를 받아 두고(오늘 1번 사용), 은박을 그려요
  useEffect(() => {
    play()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const c = canvas.current
    if (!c) return
    const rect = c.getBoundingClientRect()
    const dpr = window.devicePixelRatio || 1
    c.width = rect.width * dpr
    c.height = rect.height * dpr
    const g = c.getContext('2d')!
    g.scale(dpr, dpr)
    const grad = g.createLinearGradient(0, 0, rect.width, rect.height)
    grad.addColorStop(0, '#b8b8b8')
    grad.addColorStop(0.45, '#e6e6e6')
    grad.addColorStop(1, '#a9a9a9')
    g.fillStyle = grad
    g.fillRect(0, 0, rect.width, rect.height)
    // 화면 전체가 확대돼 있을 때(데스크톱 사이트 모드)도 글자·붓 크기가 같아 보이게
    const k = c.offsetWidth ? rect.width / c.offsetWidth : 1
    g.fillStyle = '#6f6f6f'
    g.font = `700 ${20 * k}px Ours, sans-serif`
    g.textAlign = 'center'
    g.fillText('여기를 손가락으로 긁어요', rect.width / 2, rect.height / 2 + 7 * k)
  }, [])

  const last = useRef<{ x: number; y: number } | null>(null)
  const scratch = (e: PointerEvent<HTMLCanvasElement>) => {
    if (!drawing.current || revealed) return
    const c = canvas.current!
    const rect = c.getBoundingClientRect()
    const g = c.getContext('2d')!
    const p = { x: e.clientX - rect.left, y: e.clientY - rect.top }
    g.globalCompositeOperation = 'destination-out'
    // 빠르게 문질러도 끊기지 않게 이전 위치와 선으로 이어요
    g.lineWidth = 44 * (c.offsetWidth ? rect.width / c.offsetWidth : 1)
    g.lineCap = 'round'
    g.beginPath()
    g.moveTo((last.current ?? p).x, (last.current ?? p).y)
    g.lineTo(p.x, p.y)
    g.stroke()
    last.current = p
  }

  const check = () => {
    drawing.current = false
    last.current = null
    const c = canvas.current
    if (!c || revealed) return
    const { data } = c.getContext('2d')!.getImageData(0, 0, c.width, c.height)
    let clear = 0
    let total = 0
    for (let i = 3; i < data.length; i += 4 * 16) {
      total++
      if (data[i] === 0) clear++
    }
    if (clear / total > 0.5) {
      setRevealed(true)
      buzz([80, 40, 80])
    }
  }

  return (
    <>
      <div className="card" style={{ padding: 18, background: '#ef9a86', color: '#fff', boxShadow: 'none', borderRadius: 26 }}>
        <div className="between">
          <span className="hand" style={{ fontSize: 20 }}>오운완 복권</span>
          <span style={{ fontSize: 14 }}>No. {todayKey().slice(5).replace('-', '')}</span>
        </div>
        <div style={{ position: 'relative', height: 180, marginTop: 12, userSelect: 'none', WebkitUserSelect: 'none', borderRadius: 18, background: '#fff', color: 'var(--ink)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
          <div style={{ textAlign: 'center' }}>
            <div className="hand" style={{ fontSize: 72, color: 'var(--stamp)', lineHeight: 1 }}>{result ? result.label : '…'}</div>
            <div style={{ fontSize: 13 }}>{result && result.points >= 10 ? '대박!' : '당첨!'}</div>
          </div>
          <canvas
            ref={canvas}
            aria-label="긁는 복권"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', touchAction: 'none', opacity: revealed ? 0 : 1, transition: 'opacity .4s', pointerEvents: revealed ? 'none' : 'auto' }}
            onPointerDown={(e) => {
              drawing.current = true
              e.currentTarget.setPointerCapture(e.pointerId)
              scratch(e)
            }}
            onPointerMove={scratch}
            onPointerUp={check}
            onPointerCancel={check}
          />
        </div>
      </div>
      {!revealed && (
        <button className="btn text" onClick={() => setRevealed(true)}>
          한 번에 다 벗기기
        </button>
      )}
      {revealed && <ResultBar r={result} onBack={onBack} />}
    </>
  )
}

/* ───────── 돌림판 ───────── */
const WHEEL_COLORS = ['#fbd36b', '#ffffff', '#c3dcc6', '#ffffff', '#f7bfc3', '#ffffff', '#bcd9ea', '#ffffff']

function Wheel({ onBack }: { onBack: () => void }) {
  const { games } = useStore()
  const prizes: Prize[] = games.wheel
  const { result, busy, play } = usePlay('wheel')
  const [angle, setAngle] = useState(0)
  const [done, setDone] = useState(false)
  const seg = 360 / prizes.length
  const bg = `conic-gradient(${prizes.map((_, i) => `${WHEEL_COLORS[i % WHEEL_COLORS.length]} ${i * seg}deg ${(i + 1) * seg}deg`).join(', ')})`

  const spin = async () => {
    const r = await play()
    if (!r || r.index === undefined) return
    buzz([30])
    // 뽑힌 칸의 가운데가 맨 위 바늘에 오도록, 5바퀴 돌고 멈춰요
    setAngle(360 * 5 + (360 - (r.index * seg + seg / 2)))
    // 애니메이션 끝 신호를 못 받아도 결과는 보여줘요
    window.setTimeout(() => setDone(true), 4300)
  }

  return (
    <>
      <div style={{ position: 'relative', width: 300, height: 300, margin: '16px auto 0' }}>
        <span aria-hidden="true" style={{ position: 'absolute', left: '50%', top: -14, marginLeft: -16, borderLeft: '16px solid transparent', borderRight: '16px solid transparent', borderTop: '30px solid var(--stamp)', zIndex: 2 }} />
        <div
          onTransitionEnd={() => {
            setDone(true)
            buzz([80, 40, 80])
          }}
          style={{ position: 'absolute', inset: 0, borderRadius: '50%', boxShadow: '0 0 0 7px var(--line-art)', background: bg, transform: `rotate(${angle}deg)`, transition: angle ? 'transform 4s cubic-bezier(.12,.7,.15,1)' : 'none' }}
        >
          {prizes.map((p, i) => (
            <span key={i} className="hand" style={{ position: 'absolute', left: '50%', top: '50%', width: 80, marginLeft: -40, marginTop: -14, textAlign: 'center', fontSize: p.label.length > 3 ? 17 : 24, transform: `rotate(${i * seg + seg / 2}deg) translateY(-104px)` }}>
              {p.label}
            </span>
          ))}
        </div>
        <span style={{ position: 'absolute', left: '50%', top: '50%', width: 60, height: 60, margin: '-30px 0 0 -30px', borderRadius: '50%', background: 'var(--brown)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, boxShadow: '0 0 0 5px #fff' }}>GO</span>
      </div>
      {!result && (
        <button className="btn wide" style={{ marginTop: 28 }} disabled={busy} onClick={spin}>{busy ? '…' : '돌리기'}</button>
      )}
      {done && <ResultBar r={result} onBack={onBack} />}
    </>
  )
}

/* ───────── 카드 뽑기 ───────── */
function Cards({ onBack }: { onBack: () => void }) {
  const { games } = useStore()
  const { result, busy, play } = usePlay('card')
  const [picked, setPicked] = useState<number | null>(null)
  const [faces, setFaces] = useState<string[]>([])

  const pick = async (i: number) => {
    if (picked !== null || busy) return
    setPicked(i)
    const r = await play()
    if (!r) {
      setPicked(null)
      return
    }
    // 고른 카드 = 결과, 나머지 두 장 = 남은 상품을 섞어서
    const rest = games.card.map((p) => p.label)
    rest.splice(r.index ?? rest.indexOf(r.label), 1)
    rest.sort(() => Math.random() - 0.5)
    const f: string[] = []
    for (let k = 0, j = 0; k < 3; k++) f.push(k === i ? r.label : (rest[j++] ?? '꽝'))
    setFaces(f)
    buzz([60])
  }

  return (
    <>
      <div className="row" style={{ justifyContent: 'center', gap: 10, marginTop: 30 }}>
        {[0, 1, 2].map((i) => {
          const open = faces.length > 0
          const mine = i === picked
          return (
            <button
              key={i}
              aria-label={`${i + 1}번 카드`}
              onClick={() => pick(i)}
              disabled={picked !== null}
              style={{
                width: 100,
                height: 146,
                borderRadius: 16,
                border: 0,
                padding: 0,
                cursor: picked === null ? 'pointer' : 'default',
                background: open ? (mine ? 'var(--note)' : '#fff') : '#5f8a6c',
                boxShadow: open ? (mine ? 'inset 0 0 0 3px var(--stamp), 0 14px 20px -14px rgba(20,35,31,.6)' : 'inset 0 0 0 2px var(--line-2)') : 'none',
                opacity: open && !mine ? 0.6 : 1,
                transform: open && mine ? 'translateY(-14px) rotate(-2deg)' : 'none',
                transition: 'all .35s',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                color: open ? 'var(--ink)' : '#fff',
              }}
            >
              <span className="hand" style={{ fontSize: open ? (mine ? 42 : 30) : 40, color: open && mine ? 'var(--stamp)' : undefined }}>{open ? faces[i] : '?'}</span>
              {open && mine && <span style={{ fontSize: 14, fontWeight: 700 }}>내가 고른 카드</span>}
            </button>
          )
        })}
      </div>
      {faces.length > 0 && <div style={{ height: 10 }} />}
      {faces.length > 0 && <ResultBar r={result} onBack={onBack} />}
    </>
  )
}

/* ───────── 자세 OX ───────── */
function OX({ onBack }: { onBack: () => void }) {
  const { todayQuiz } = useStore()
  const { result, busy, play } = usePlay('ox')
  const [q, setQ] = useState<{ topic: string; question: string } | null>(null)
  const [choice, setChoice] = useState<'O' | 'X' | null>(null)

  useEffect(() => {
    todayQuiz().then(setQ, () => undefined)
  }, [todayQuiz])

  const answer = async (c: 'O' | 'X') => {
    if (choice || busy) return
    setChoice(c)
    const r = await play(c)
    if (!r) setChoice(null)
    else buzz(r.correct ? [80, 40, 80] : [200])
  }

  const box = (c: 'O' | 'X') => {
    const mine = choice === c
    const right = result?.answer === c
    return {
      height: 130,
      borderRadius: 16,
      border: 0,
      background: result ? (right ? '#e3eddd' : mine ? '#fbe1dc' : '#fff') : mine ? 'var(--note)' : '#fff',
      boxShadow: result && right ? 'inset 0 0 0 3px #5f8a6c' : mine ? 'inset 0 0 0 3px var(--brown)' : 'inset 0 0 0 2px var(--line-2)',
      opacity: result && !right && !mine ? 0.55 : 1,
      display: 'flex',
      flexDirection: 'column' as const,
      alignItems: 'center',
      justifyContent: 'center',
    }
  }

  return (
    <>
      <div className="card" style={{ padding: '22px 18px', textAlign: 'center' }}>
        <div className="muted" style={{ fontSize: 14 }}>{q?.topic.replace(/^[^\p{L}]+/u, '') ?? '오늘의 문제'}</div>
        <div className="hand" style={{ fontSize: 26, lineHeight: 1.35, marginTop: 6 }}>{q?.question ?? '불러오는 중…'}</div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
        {(['O', 'X'] as const).map((c) => (
          <button key={c} style={box(c)} disabled={!q || !!choice} onClick={() => answer(c)} aria-label={c === 'O' ? '맞다' : '틀리다'}>
            <span className="hand" style={{ fontSize: 72, lineHeight: 1, color: c === 'O' ? '#5f8a6c' : 'var(--stamp)' }}>{c}</span>
            {choice === c && <span style={{ fontSize: 14, fontWeight: 700 }}>내 선택</span>}
          </button>
        ))}
      </div>
      {result && (
        <div className="card reveal" style={{ background: result.correct ? '#e3eddd' : '#fbe1dc', boxShadow: 'none' }}>
          <div className="between">
            <span className="hand" style={{ fontSize: 26, color: result.correct ? '#5f8a6c' : 'var(--stamp)' }}>{result.correct ? '정답!' : `아쉬워요, 정답은 ${result.answer}`}</span>
            <b>+{result.points}P</b>
          </div>
          <div style={{ fontSize: 13, lineHeight: 1.55, marginTop: 4 }}>{result.explain}</div>
        </div>
      )}
      {result && <button className="btn wide" onClick={onBack}>좋아요</button>}
    </>
  )
}
