// 오늘의 게임: 스크래치 · 돌림판 · 카드 뽑기 · 자세 OX 중 하루 1번
// 결과는 서버(play_game)에서 뽑아요. 화면은 그 결과를 보여주는 연출이에요.
import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { GAME_META, GAME_ORDER, type GameId, type Prize } from '../data/daily'
import { BOX_PRICE } from '../data/rewards'
import { shortLabel, todayKey } from '../lib/date'
import { gameStatus, useStore, type GameResult } from '../lib/store'
import Page from './Page'

const buzz = (p: number[]) => {
  try {
    navigator.vibrate?.(p)
  } catch {
    /* noop */
  }
}

const ICONS: Record<GameId, ReactNode> = {
  scratch: <><rect x="4" y="12" width="48" height="32" fill="#D8452E" /><rect x="11" y="20" width="34" height="16" fill="#C9D0CE" /><path d="M15 32 L24 23 L28 31 L38 22" stroke="#fff" strokeWidth="5" fill="none" /></>,
  wheel: <><circle cx="28" cy="30" r="22" fill="#FFD24A" /><path d="M28 30 V8 A22 22 0 0 1 50 30 Z" fill="#D8452E" /><path d="M28 30 V52 A22 22 0 0 1 6 30 Z" fill="#3F63B8" /><circle cx="28" cy="30" r="5" fill="#fff" /><path d="M22 2 H34 L28 13 Z" fill="#1D2B28" /></>,
  card: <><rect x="6" y="12" width="26" height="36" rx="3" fill="#3F63B8" transform="rotate(-10 19 30)" /><rect x="24" y="10" width="26" height="36" rx="3" fill="#fff" stroke="#1D2B28" strokeWidth="2.5" transform="rotate(8 37 28)" /><path d="M37 22 l5 6 l-5 6 l-5 -6 Z" fill="#D8452E" /></>,
  ox: <><circle cx="17" cy="28" r="11" fill="none" stroke="#2E5A52" strokeWidth="6" /><path d="M34 18 L53 38 M53 18 L34 38" stroke="#D8452E" strokeWidth="6" /></>,
}
const GameIcon = ({ id, size = 48 }: { id: GameId; size?: number }) => (
  <svg viewBox="0 0 56 56" width={size} height={size} aria-hidden="true" style={{ flex: 'none', display: 'block' }}>{ICONS[id]}</svg>
)

/** 홈에 붙는 반 칸 */
export function GameTile() {
  const store = useStore()
  const [open, setOpen] = useState(false)
  const { plays, canPlay, extra } = gameStatus(store, todayKey())
  const played = canPlay ? undefined : plays[0]
  return (
    <>
      <button onClick={() => setOpen(true)}>
        <b>오늘의 게임</b>
        <span>{played ? (played.points ? `${played.points}P 받았어요` : played.label) : extra ? '한 판 더 생겼어요!' : '아직 안 했어요'}</span>
      </button>
      {open && <GamesSheet onClose={() => setOpen(false)} />}
    </>
  )
}

export function GamesSheet({ onClose }: { onClose: () => void }) {
  const store = useStore()
  const { gamePlays, role } = store
  const { plays, canPlay, extra } = gameStatus(store, todayKey())
  const played = canPlay ? undefined : plays[0]
  const [game, setGame] = useState<GameId | null>(null)

  return (
    <Page label="오늘의 게임" onClose={() => (game ? setGame(null) : onClose())}>
      <div style={{ padding: 'calc(62px + var(--safe-t)) 20px 0', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <h1 className="title" style={{ fontSize: 30 }}>{game ? GAME_META[game].title : '오늘의 게임'}</h1>

        {game === 'scratch' && <Scratch onBack={() => setGame(null)} />}
        {game === 'wheel' && <Wheel onBack={() => setGame(null)} />}
        {game === 'card' && <Cards onBack={() => setGame(null)} />}
        {game === 'ox' && <OX onBack={() => setGame(null)} />}

        {!game && (
          <>
            {role !== 'user' ? (
              <div className="empty">게임은 운동러만 할 수 있어요.</div>
            ) : played ? (
              <div style={{ background: 'var(--mint)', borderRadius: 16, padding: '26px 18px', display: 'flex', alignItems: 'center', gap: 18 }}>
                <GameIcon id={played.game} size={72} />
                <div>
                  <div className="hand" style={{ fontSize: 34, lineHeight: 1.1 }}>{played.points ? `${played.points}P` : played.label}</div>
                  <div className="muted small" style={{ marginTop: 6 }}>내일 0시에 다시 열려요</div>
                </div>
              </div>
            ) : (
              <>
                {extra ? <div className="note"><b>신님이 한 판 더 하게 해줬어요!</b></div> : <p className="muted" style={{ margin: 0, fontSize: 15 }}>하루에 하나만 할 수 있어요.</p>}
                <div className="list">
                  {GAME_ORDER.map((g) => (
                    <button key={g} onClick={() => setGame(g)} style={{ minHeight: 82, gap: 18 }}>
                      <GameIcon id={g} size={52} />
                      <b style={{ flex: 1, fontSize: 18 }}>{GAME_META[g].title}</b>
                      <span>{GAME_META[g].desc}</span>
                    </button>
                  ))}
                </div>
              </>
            )}

            {gamePlays.length > 0 && (
              <div style={{ marginTop: 8 }}>
                <h2 className="h2" style={{ marginBottom: 8 }}>지난 기록</h2>
                <div className="list">
                  {gamePlays.slice(0, 7).map((g, i) => (
                    <div key={`${g.date}-${i}`} style={{ minHeight: 48 }}>
                      <span style={{ color: 'var(--ink)', fontSize: 15 }}>{shortLabel(g.date)} {GAME_META[g.game].title}</span>
                      <b style={{ color: g.points >= 10 ? 'var(--stamp)' : undefined }}>{g.points ? `${g.points}P` : g.label}</b>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </>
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
      <button className="btn" onClick={onBack}>좋아요</button>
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
      <p className="muted small" style={{ margin: 0 }}>손가락으로 문질러 은박을 벗겨요. 반쯤 긁으면 결과가 나와요.</p>
      <div className="card" style={{ padding: 18, background: 'var(--main)', color: '#fff', boxShadow: 'none' }}>
        <div className="between">
          <span className="hand" style={{ fontSize: 20 }}>오운완 복권</span>
          <span style={{ fontSize: 14 }}>No. {todayKey().slice(5).replace('-', '')}</span>
        </div>
        <div style={{ position: 'relative', height: 180, marginTop: 12, userSelect: 'none', WebkitUserSelect: 'none', borderRadius: 14, background: '#fff', color: 'var(--ink)', display: 'flex', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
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
        <button className="btn ghost" style={{ minHeight: 44 }} onClick={() => setRevealed(true)}>
          한 번에 다 벗기기
        </button>
      )}
      {revealed && <ResultBar r={result} onBack={onBack} />}
    </>
  )
}

/* ───────── 돌림판 ───────── */
const WHEEL_COLORS = ['#ffd24a', '#ffffff', '#b9cfc8', '#ffffff', '#f7afbf', '#ffffff', '#a9c4ea', '#ffffff']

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
      <p className="muted small" style={{ margin: 0 }}>한 번 돌려요. 할인권이 나오면 다음 상자가 싸져요.</p>
      <div style={{ position: 'relative', width: 300, height: 300, margin: '16px auto 0' }}>
        <span aria-hidden="true" style={{ position: 'absolute', left: '50%', top: -14, marginLeft: -16, borderLeft: '16px solid transparent', borderRight: '16px solid transparent', borderTop: '30px solid var(--stamp)', zIndex: 2 }} />
        <div
          onTransitionEnd={() => {
            setDone(true)
            buzz([80, 40, 80])
          }}
          style={{ position: 'absolute', inset: 0, borderRadius: '50%', boxShadow: '0 0 0 8px var(--ink)', background: bg, transform: `rotate(${angle}deg)`, transition: angle ? 'transform 4s cubic-bezier(.12,.7,.15,1)' : 'none' }}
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
        <button className="btn" style={{ marginTop: 24 }} disabled={busy} onClick={spin}>{busy ? '…' : '돌리기'}</button>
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
      <p className="muted small" style={{ margin: 0 }}>셋 중 하나를 골라요.</p>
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
                background: open ? (mine ? 'var(--note)' : '#fff') : 'var(--green)',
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
      background: result ? (right ? 'var(--mint)' : mine ? '#fbdcd6' : '#fff') : mine ? 'var(--note)' : '#fff',
      boxShadow: result && right ? 'inset 0 0 0 3px var(--green)' : mine ? 'inset 0 0 0 3px var(--brown)' : 'inset 0 0 0 2px var(--line-2)',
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
            <span className="hand" style={{ fontSize: 72, lineHeight: 1, color: c === 'O' ? 'var(--green)' : 'var(--stamp)' }}>{c}</span>
            {choice === c && <span style={{ fontSize: 14, fontWeight: 700 }}>내 선택</span>}
          </button>
        ))}
      </div>
      {result && (
        <div className="card reveal" style={{ background: result.correct ? 'var(--mint)' : '#fbdcd6', boxShadow: 'none' }}>
          <div className="between">
            <span className="hand" style={{ fontSize: 26, color: result.correct ? 'var(--green)' : 'var(--stamp)' }}>{result.correct ? '정답!' : `아쉬워요, 정답은 ${result.answer}`}</span>
            <b>+{result.points}P</b>
          </div>
          <div style={{ fontSize: 13, lineHeight: 1.55, marginTop: 4 }}>{result.explain}</div>
        </div>
      )}
      {result && <button className="btn" onClick={onBack}>좋아요</button>}
    </>
  )
}
