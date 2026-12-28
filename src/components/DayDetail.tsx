// 하루치 운동 목록 + 완료 요청. 홈, 운동 목록, 캘린더에서 같이 써요.
import { useRef, useState } from 'react'
import { KIND_LABEL, SHIFT_COLOR, isWorkout, type DayPlan } from '../data/plan'
import { EXTRA_POINTS, POINTS_PER_WORKOUT } from '../data/rewards'
import { isHard, movesFor, repsOf, restFor, tipFor, videoUrl, type Move } from '../data/routines'
import { isSetDone, setKey, setsDone } from '../lib/checks'
import { shortLabel } from '../lib/date'
import { weekDays } from '../lib/schedule'
import { shrinkPhoto, useStore } from '../lib/store'
import { legsOf, workoutTitle, type Leg } from '../lib/title'
import { PigBody } from './Characters'
import { IconCamera, IconCheck, IconClose } from './Icons'
import MoveSheet from './MoveSheet'
import MoveVideo from './MoveVideo'
import Page from './Page'
import WorkoutMode from './WorkoutMode'

/** 동작 이름 아래 작은 글씨: 30초 동작은 시간, 아니면 무게와 양쪽 */
function moveMeta(m: Move) {
  return [m.secs && `${m.secs}초`, m.weight, m.bothSides && '양쪽'].filter(Boolean).join(' · ')
}

export function DayCard({ plan }: { plan: DayPlan }) {
  const { checks, toggleCheck, moveWorkout } = useStore()
  const moves = movesFor(plan)
  const reps = repsOf(plan)
  const checked = checks[plan.date] ?? []
  const [open, setOpen] = useState<number | null>(null)

  if (!isWorkout(plan.kind)) {
    const movedTo = plan.movedTo
    return (
      <div className="card">
        <div className="h2">{movedTo ? '운동을 옮긴 날' : plan.kind === 'recovery' ? '회복하는 날' : '쉬는 날'}</div>
        <p className="muted small" style={{ margin: '6px 0 0', lineHeight: 1.5 }}>
          {movedTo
            ? `이 날 ${plan.movedKind ? KIND_LABEL[plan.movedKind] : '운동'}은 ${shortLabel(movedTo)}로 옮겼어요`
            : (plan.note ?? '푹 쉬는 것도 운동이에요.')}
        </p>
        {movedTo && (
          <button
            className="btn sm ghost"
            style={{ marginTop: 12 }}
            onClick={() => {
              if (window.confirm(`${shortLabel(movedTo)}로 옮긴 운동을 다시 ${shortLabel(plan.date)}로 되돌릴까요?`)) moveWorkout(plan.date, plan.date).catch(() => undefined)
            }}
          >
            원래 날짜로 되돌리기
          </button>
        )}
      </div>
    )
  }

  const legs = legsOf(plan.cardio)
  return (
    <div>
      {moves.length > 0 && (
        <div className="between muted small" style={{ paddingBottom: 8, borderBottom: '1px solid var(--line)' }}>
          <b style={{ color: 'var(--ink)', fontSize: 16, fontWeight: 800 }}>{reps}회씩 3세트</b>
          <span>{isHard(plan) ? `세트 사이 ${restFor(plan).set}초 쉬기` : `${setsDone(checked, moves.length)}/${moves.length * 3}세트`}</span>
        </div>
      )}

      {moves.map((m, i) => {
        const done = [0, 1, 2].every((n) => isSetDone(checked, i, n))
        return (
          <div key={m.name}>
            <div className="move">
              <button className={`move-name${done ? ' done' : ''}`} onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}>
                <span>{m.name}</span>
                <span className="move-meta">{moveMeta(m)}</span>
              </button>
              <span style={{ display: 'flex' }}>
                {[0, 1, 2].map((n) => {
                  const on = isSetDone(checked, i, n)
                  return (
                    <button
                      key={n}
                      className="set-dot"
                      aria-pressed={on}
                      aria-label={`${m.name} ${n + 1}세트`}
                      disabled={checked.includes(i)}
                      onClick={() => toggleCheck(plan.date, setKey(i, n))}
                    >
                      <span>{on ? <IconCheck size={17} strokeWidth={3} /> : n + 1}</span>
                    </button>
                  )
                })}
              </span>
            </div>
            {open === i && (
              <div style={{ padding: '14px 0 16px', borderBottom: '1px solid var(--line)', lineHeight: 1.6, fontSize: 15, display: 'flex', flexDirection: 'column', gap: 10 }}>
                {m.yt && <MoveVideo id={m.yt} name={m.name} clip={m.clip} />}
                <div>{m.tip}</div>
                <a href={videoUrl(m.video)} target="_blank" rel="noreferrer" className="small">다른 영상 찾아보기</a>
              </div>
            )}
          </div>
        )
      })}

      {plan.cardio && (
        <div style={{ paddingTop: moves.length ? 20 : 0, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {legs.length > 0 && <LegBar legs={legs} />}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 15, lineHeight: 1.5 }}>
            {plan.cardio.map((c, i) => <div key={c} style={i === 0 ? { fontWeight: 800, fontSize: 16 } : undefined}>{c}</div>)}
          </div>
        </div>
      )}
    </div>
  )
}

/** 걷기·뛰기 순서를 길이대로 그린 막대 */
function LegBar({ legs }: { legs: Leg[] }) {
  return (
    <div>
      <div role="img" aria-label={`걷기와 뛰기 순서, 모두 ${Math.round(legs.reduce((a, l) => a + l.min, 0))}분`} style={{ display: 'flex', alignItems: 'flex-end', gap: 2, height: 34 }}>
        {legs.map((l, i) => <span key={i} style={{ flex: l.min, minWidth: 3, height: l.run ? 34 : 15, background: l.run ? 'var(--main)' : '#b9cfc8' }} />)}
      </div>
      <div className="muted small" style={{ display: 'flex', gap: 16, marginTop: 8 }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><i style={{ width: 12, height: 12, background: '#b9cfc8' }} />걷기</span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}><i style={{ width: 12, height: 12, background: 'var(--main)' }} />뛰기</span>
      </div>
    </div>
  )
}

export function DayHeaderChips({ plan }: { plan: DayPlan }) {
  return (
    <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
      <span className="chip solid" style={{ background: SHIFT_COLOR[plan.shift] }}>{plan.shift} 근무</span>
      {plan.place && <span className="chip">{plan.place === 'home' ? '집에서' : '본가'}</span>}
      {isWorkout(plan.kind) && <span className="chip">약 {plan.kind === 'upperWalk' || plan.kind === 'lowerWalk' ? 40 : 30}분</span>}
      {plan.origin && <span className="chip solid" style={{ background: 'var(--note)' }}>{shortLabel(plan.origin)}에서 옮김</span>}
    </div>
  )
}

/** 운동 목록 페이지: 동작마다 세트 체크, 자세 영상 */
export function WorkoutPage({ plan, today, onClose }: { plan: DayPlan; today: string; onClose: () => void }) {
  return (
    <Page label="오늘 운동 목록" light onClose={onClose}>
      <div className="page-head">
        <h1 className="title" style={{ fontSize: 26 }}>{workoutTitle(plan).split(', ').map((t) => <span key={t} style={{ display: 'block' }}>{t}</span>)}</h1>
        <svg viewBox="0 0 120 100" width="140" height="117" aria-hidden="true" style={{ position: 'absolute', right: 10, bottom: 0, display: 'block' }}><PigBody y={4} pose="cheer" /></svg>
      </div>
      <div style={{ padding: '18px 20px 0', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <DayCard plan={plan} />
        <DayNote plan={plan} />
        <RequestBar plan={plan} today={today} />
      </div>
    </Page>
  )
}

/** 그날 메모 + 강도 안내 (강도 올린 날은 안전 안내가 꼭 보이게) */
export function DayNote({ plan }: { plan: DayPlan }) {
  const work = isWorkout(plan.kind)
  if (!plan.note && !work) return null
  return (
    <div className="note" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      {plan.note && <b>{plan.note}</b>}
      {work && (!plan.note || isHard(plan)) && <span>{tipFor(plan)}</span>}
    </div>
  )
}

/** 완료 요청 버튼 + 상태. onList 를 주면(홈) 날짜 옮기기 대신 "동작 보기"가 나와요 */
export function RequestBar({ plan, today, onList }: { plan: DayPlan; today: string; onList?: () => void }) {
  const { requestFor, whyNot } = useStore()
  const [sheet, setSheet] = useState(false)
  const [moving, setMoving] = useState(false)
  const [working, setWorking] = useState(false)
  const req = requestFor(plan.date)
  const extra = !isWorkout(plan.kind)

  if (req?.status === 'approved') {
    return (
      <div className="note" style={{ background: 'var(--mint)' }}>
        <b>{extra ? `추가 운동 승인! ${EXTRA_POINTS}P 받았어요` : `운동 끝! ${POINTS_PER_WORKOUT}P 받았어요`}</b>
        {req.comment && <div style={{ marginTop: 2 }}>신님: {req.comment}</div>}
      </div>
    )
  }
  if (req?.status === 'pending') {
    return <div className="note">보냈어요. 신님이 확인하면 포인트가 들어와요.</div>
  }

  // 운동이 없는 날: 따로 운동했으면 추가 운동으로 요청 (+30P)
  if (extra) {
    if (plan.date > today) return null
    return (
      <>
        {req?.status === 'rejected' && <div className="note" style={{ background: '#fbdcd6' }}>추가 운동이 반려됐어요{req.comment && `: ${req.comment}`}</div>}
        <button className="btn ghost" onClick={() => setSheet(true)}>쉬는 날인데 운동했어요 +{EXTRA_POINTS}P</button>
        {sheet && <RequestSheet plan={plan} extra onClose={() => setSheet(false)} />}
      </>
    )
  }

  const hasMoves = movesFor(plan).length > 0
  // 같은 주에 옮길 수 있는 날이 하나라도 있을 때만 버튼을 보여줘요
  const canMove = weekDays(plan.origin ?? plan.date).some((d) => d !== plan.date && !whyNot(plan, d, today))
  const half = { flex: 1, padding: '0 8px', fontSize: 16 }

  return (
    <>
      {req?.status === 'rejected' && <div className="note" style={{ background: '#fbdcd6' }}>다시 해볼까요?{req.comment && ` ${req.comment}`}</div>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {plan.date > today ? (
          <p className="muted small" style={{ textAlign: 'center', margin: 0 }}>그날이 되면 완료 요청을 보낼 수 있어요</p>
        ) : (
          hasMoves && <button className="btn" style={{ minHeight: 60, fontSize: 18 }} onClick={() => setWorking(true)}>운동 시작</button>
        )}
        <div className="row">
          {onList ? (
            <button className="btn ghost" style={half} onClick={onList}>{hasMoves ? '동작 보기' : '순서 보기'}</button>
          ) : (
            canMove && <button className="btn ghost" style={half} onClick={() => setMoving(true)}>{plan.date < today ? '다른 날 하기' : '날짜 옮기기'}</button>
          )}
          {plan.date <= today && <button className={hasMoves ? 'btn ghost' : 'btn'} style={half} onClick={() => setSheet(true)}>다 했어요</button>}
        </div>
      </div>
      {sheet && <RequestSheet plan={plan} onClose={() => setSheet(false)} />}
      {moving && <MoveSheet plan={plan} today={today} onClose={() => setMoving(false)} />}
      {working && (
        <WorkoutMode
          plan={plan}
          onClose={() => setWorking(false)}
          onFinish={() => {
            setWorking(false)
            setSheet(true)
          }}
        />
      )}
    </>
  )
}

function RequestSheet({ plan, extra = false, onClose }: { plan: DayPlan; extra?: boolean; onClose: () => void }) {
  const { submitRequest } = useStore()
  const [memo, setMemo] = useState('')
  const [photo, setPhoto] = useState<string>()
  const [sending, setSending] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="완료 요청 보내기" onClick={(e) => e.stopPropagation()}>
        <div className="between">
          <h2 className="title">{extra ? `추가 운동 요청 +${EXTRA_POINTS}P` : '다 했다고 알리기'}</h2>
          <button className="icon-btn" aria-label="닫기" onClick={onClose}><IconClose /></button>
        </div>
        <button
          onClick={() => fileRef.current?.click()}
          style={{ border: 0, background: 'var(--mint)', borderRadius: 16, minHeight: 150, padding: 0, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 6, color: 'var(--green)', fontWeight: 700 }}
        >
          {photo ? <img src={photo} alt="첨부한 인증 사진" style={{ width: '100%', maxHeight: 280, objectFit: 'cover' }} /> : (<><IconCamera /> 인증 사진 붙이기 (선택)</>)}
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
                style={{ border: 0, minHeight: 44, padding: '0 14px', fontSize: 15, background: memo === c ? 'var(--green)' : 'var(--paper-2)', color: memo === c ? '#fff' : undefined }}
              >
                {c}
              </button>
            ))}
          </div>
        )}
        <label className="field">
          {extra ? '어떤 운동을 했나요? (필수, 위에서 고르거나 직접 써요)' : '한마디 (선택)'}
          <textarea
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            placeholder={extra ? '예: 친구랑 등산 1시간, 수영 30분' : '팔이 덜덜 떨려요. 그래도 다 했다!'}
          />
        </label>
        <button
          className="btn"
          disabled={sending || (extra && !memo.trim())}
          onClick={async () => {
            setSending(true)
            try {
              await submitRequest(plan.date, memo.trim(), photo)
              onClose()
            } catch {
              setSending(false)
            }
          }}
        >
          {sending ? '보내는 중…' : '보내기'}
        </button>
      </div>
    </div>
  )
}
