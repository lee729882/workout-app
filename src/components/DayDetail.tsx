// 하루치 운동 목록 + 완료 요청. 운동 목록 페이지와 캘린더 창에서 같이 써요.
import { useRef, useState } from 'react'
import { KIND_LABEL, SHIFT_COLOR, isWorkout, type DayPlan } from '../data/plan'
import { EXTRA_POINTS, POINTS_PER_WORKOUT } from '../data/rewards'
import { isHard, movesFor, repsOf, videoUrl } from '../data/routines'
import { isSetDone, setKey } from '../lib/checks'
import { shortLabel } from '../lib/date'
import { weekDays } from '../lib/schedule'
import { shrinkPhoto, useStore } from '../lib/store'
import { legsOf, type Leg } from '../lib/title'
import { Pig } from './Art'
import { IconCalendar, IconCamera } from './Icons'
import MoveSheet from './MoveSheet'
import MoveVideo from './MoveVideo'
import Page from './Page'
import WorkoutMode from './WorkoutMode'

const TITLE = { upper: '상체', upperWalk: '상체', lower: '하체', lowerWalk: '하체', treadmill: '런닝머신', cardio: '유산소', rest: '쉬는 날', recovery: '회복하는 날' }

/** 동작 이름과 동그라미 3개. 이름을 누르면 영상·횟수·자세 */
export function DayCard({ plan }: { plan: DayPlan }) {
  const { checks, toggleCheck, moveWorkout } = useStore()
  const moves = movesFor(plan)
  const checked = checks[plan.date] ?? []
  const [open, setOpen] = useState<number | null>(null)

  if (!isWorkout(plan.kind)) {
    if (!plan.movedTo) return <p className="muted" style={{ margin: 0, fontSize: 18 }}>{plan.note ?? '쉬는 날'}</p>
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <p style={{ margin: 0, fontSize: 18 }}>{plan.movedKind ? KIND_LABEL[plan.movedKind] : '운동'}은 {shortLabel(plan.movedTo)}로 옮겼어요</p>
        <button
          className="btn text"
          onClick={() => {
            if (window.confirm(`${shortLabel(plan.movedTo!)}로 옮긴 운동을 다시 ${shortLabel(plan.date)}로 되돌릴까요?`)) moveWorkout(plan.date, plan.date).catch(() => undefined)
          }}
        >
          되돌리기
        </button>
      </div>
    )
  }

  const legs = legsOf(plan.cardio)
  const cardioKey = setKey(moves.length, 0) // 걷고 뛰기는 동작 다음 번호에 체크해 둬요
  const box = { padding: '2px 0 18px', lineHeight: 1.6, fontSize: 17, display: 'flex', flexDirection: 'column', gap: 10 } as const

  return (
    <div>
      {moves.map((m, i) => (
        <div key={m.name}>
          <div className="move">
            <button className="move-name" onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}>{m.name}</button>
            {[0, 1, 2].map((n) => {
              const on = isSetDone(checked, i, n)
              return <button key={n} className="set-dot" aria-pressed={on} aria-label={`${m.name} ${n + 1}세트`} disabled={checked.includes(i)} onClick={() => toggleCheck(plan.date, setKey(i, n))}><span /></button>
            })}
          </div>
          {open === i && (
            <div style={box}>
              {m.yt && <div style={{ borderRadius: 24, overflow: 'hidden' }}><MoveVideo id={m.yt} name={m.name} clip={m.clip} /></div>}
              <b>{[m.secs ? `${m.secs}초` : `${repsOf(plan)}번`, m.weight, m.bothSides && '양쪽'].filter(Boolean).join(', ')}</b>
              <span>{m.tip}</span>
              <a href={videoUrl(m.video)} target="_blank" rel="noreferrer">다른 영상</a>
            </div>
          )}
        </div>
      ))}

      {plan.cardio && moves.length > 0 && (
        <>
          <div className="move">
            <button className="move-name" onClick={() => setOpen(open === 99 ? null : 99)} aria-expanded={open === 99}>걷고 뛰기 20분</button>
            <button className="set-dot" aria-pressed={checked.includes(cardioKey)} aria-label="걷고 뛰기 완료" onClick={() => toggleCheck(plan.date, cardioKey)}><span /></button>
          </div>
          {open === 99 && <div style={box}>{legs.length > 0 && <LegBar legs={legs} />}{plan.cardio.map((c) => <span key={c}>{c}</span>)}</div>}
        </>
      )}
      {plan.cardio && moves.length === 0 && (
        <div style={{ ...box, gap: 12, fontSize: 19 }}>{legs.length > 0 && <LegBar legs={legs} />}{plan.cardio.map((c) => <span key={c}>{c}</span>)}</div>
      )}
    </div>
  )
}

/** 걷기·뛰기 순서를 길이대로 그린 막대 (낮은 칸 걷기, 높은 칸 뛰기) */
function LegBar({ legs }: { legs: Leg[] }) {
  return (
    <div role="img" aria-label={`걷기와 뛰기 순서, 모두 ${Math.round(legs.reduce((a, l) => a + l.min, 0))}분`} style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 44, marginBottom: 4 }}>
      {legs.map((l, i) => <span key={i} style={{ flex: l.min, minWidth: 3, borderRadius: 5, height: l.run ? 44 : 18, background: l.run ? '#f4a09a' : '#e3d3c6' }} />)}
    </div>
  )
}

export function DayHeaderChips({ plan }: { plan: DayPlan }) {
  return (
    <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
      <span className="chip solid" style={{ background: SHIFT_COLOR[plan.shift] }}>{plan.shift}</span>
      {plan.place && isWorkout(plan.kind) && <span className="chip">{plan.place === 'home' ? '집' : '본가'}</span>}
      {plan.origin && <span className="chip">{shortLabel(plan.origin)}에서 옮김</span>}
    </div>
  )
}

/** 운동 목록 페이지 */
export function WorkoutPage({ plan, today, onClose }: { plan: DayPlan; today: string; onClose: () => void }) {
  const { whyNot } = useStore()
  const [moving, setMoving] = useState(false)
  const canMove = weekDays(plan.origin ?? plan.date).some((d) => d !== plan.date && !whyNot(plan, d, today))
  return (
    <Page label="오늘 운동" onClose={onClose}>
      {canMove && (
        <button className="icon-btn" aria-label="날짜 옮기기" onClick={() => setMoving(true)} style={{ position: 'absolute', zIndex: 2, right: 10, top: 'calc(8px + var(--safe-t))' }}><IconCalendar size={25} /></button>
      )}
      <div style={{ minHeight: '100%', padding: 'calc(58px + var(--safe-t)) 26px 0', display: 'flex', flexDirection: 'column' }}>
        <div className="between" style={{ marginBottom: 14 }}>
          <div>
            <h1 className="title" style={{ fontSize: 38 }}>{TITLE[plan.kind]}</h1>
            {plan.note && <p className="muted" style={{ margin: '4px 0 0', fontSize: 17 }}>{plan.note}</p>}
          </div>
          <Pig w={124} style={{ margin: '-16px -8px 0 0' }} />
        </div>
        <DayCard plan={plan} />
        <div style={{ marginTop: 'auto', paddingTop: 22, display: 'flex', flexDirection: 'column', gap: 4 }}>
          <RequestBar plan={plan} today={today} inPage onDone={onClose} />
          {isHard(plan) && <p className="muted" style={{ margin: '6px 0 0', fontSize: 15, textAlign: 'center' }}>어지러우면 바로 멈추기</p>}
        </div>
      </div>
      {moving && <MoveSheet plan={plan} today={today} onClose={() => { setMoving(false); onClose() }} />}
    </Page>
  )
}

/** 시작·다 했어요 버튼과 지금 상태. inPage = 운동 목록 페이지(날짜 옮기기는 위쪽 달력 버튼) */
export function RequestBar({ plan, today, inPage = false, onDone }: { plan: DayPlan; today: string; inPage?: boolean; onDone?: () => void }) {
  const { requestFor, whyNot, submitRequest } = useStore()
  const [sheet, setSheet] = useState(false)
  const [moving, setMoving] = useState(false)
  const [working, setWorking] = useState(false)
  const req = requestFor(plan.date)
  const extra = !isWorkout(plan.kind)

  if (req?.status === 'approved') {
    return (
      <div className="note">
        <b>+{extra ? EXTRA_POINTS : POINTS_PER_WORKOUT}P</b>{req.comment && ` ${req.comment}`}
      </div>
    )
  }
  if (req?.status === 'pending') return <div className="note">신님이 보고 있어요</div>

  if (extra) {
    if (plan.date > today) return null
    return (
      <>
        <button className="btn ghost" onClick={() => setSheet(true)}>쉬는 날인데 운동했어</button>
        {sheet && <RequestSheet plan={plan} extra onClose={() => setSheet(false)} />}
      </>
    )
  }

  const hasMoves = movesFor(plan).length > 0
  const past = plan.date <= today
  const canMove = !inPage && weekDays(plan.origin ?? plan.date).some((d) => d !== plan.date && !whyNot(plan, d, today))

  return (
    <>
      {req?.status === 'rejected' && <div className="note" style={{ marginBottom: 8 }}>다시 해볼까?{req.comment && ` ${req.comment}`}</div>}
      {past && hasMoves && <button className="btn wide" onClick={() => setWorking(true)}>시작</button>}
      {past && <button className={hasMoves ? 'btn text' : 'btn wide'} onClick={() => setSheet(true)}>다 했어요</button>}
      {canMove && <button className="btn text" onClick={() => setMoving(true)}>{plan.date < today ? '다른 날 하기' : '날짜 옮기기'}</button>}
      {sheet && <RequestSheet plan={plan} onClose={() => setSheet(false)} onSent={onDone} />}
      {moving && <MoveSheet plan={plan} today={today} onClose={() => setMoving(false)} />}
      {working && (
        <WorkoutMode
          plan={plan}
          onClose={() => setWorking(false)}
          onPhoto={() => {
            setWorking(false)
            setSheet(true)
          }}
          onFinish={async () => {
            await submitRequest(plan.date, '')
            setWorking(false)
            onDone?.()
          }}
        />
      )}
    </>
  )
}

export function RequestSheet({ plan, extra = false, onClose, onSent }: { plan: DayPlan; extra?: boolean; onClose: () => void; onSent?: () => void }) {
  const { submitRequest } = useStore()
  const [memo, setMemo] = useState('')
  const [photo, setPhoto] = useState<string>()
  const [sending, setSending] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="완료 요청 보내기" onClick={(e) => e.stopPropagation()}>
        <h2 className="title" style={{ textAlign: 'center' }}>{extra ? '뭐 했어요?' : '자랑하기'}</h2>
        <button
          onClick={() => fileRef.current?.click()}
          style={{ border: 0, background: 'var(--soft)', borderRadius: 24, minHeight: 150, padding: 0, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, color: 'var(--muted)', fontSize: 18 }}
        >
          {photo ? <img src={photo} alt="첨부한 인증 사진" style={{ width: '100%', maxHeight: 280, objectFit: 'cover' }} /> : (<><IconCamera /> 사진</>)}
        </button>
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          hidden
          onChange={async (e) => {
            const f = e.target.files?.[0]
            if (f) setPhoto(await shrinkPhoto(f))
          }}
        />
        {extra && (
          <div className="row" style={{ flexWrap: 'wrap', gap: 6 }}>
            {['등산', '수영', '걷기 1시간', '자전거', '요가', '러닝'].map((c) => (
              <button
                key={c}
                className="chip"
                aria-pressed={memo === c}
                onClick={() => setMemo(c)}
                style={{ border: 0, minHeight: 44, padding: '0 16px', fontSize: 17, background: memo === c ? 'var(--brown)' : 'var(--soft)', color: memo === c ? '#fff' : undefined }}
              >
                {c}
              </button>
            ))}
          </div>
        )}
        <input className="say" style={{ flex: 'none' }} aria-label={extra ? '어떤 운동을 했는지' : '한마디'} value={memo} onChange={(e) => setMemo(e.target.value)} placeholder={extra ? '친구랑 등산 1시간' : '한마디'} />
        <button
          className="btn"
          disabled={sending || (extra && !memo.trim())}
          onClick={async () => {
            setSending(true)
            try {
              await submitRequest(plan.date, memo.trim(), photo)
              onClose()
              onSent?.()
            } catch {
              setSending(false)
            }
          }}
        >
          {sending ? '보내는 중' : '보내기'}
        </button>
      </div>
    </div>
  )
}
