// 하루치 운동 카드 + 완료 요청. 오늘 화면과 캘린더에서 같이 써요.
import { useRef, useState } from 'react'
import { KIND_LABEL, SHIFT_COLOR, isWorkout, type DayPlan } from '../data/plan'
import { EXTRA_POINTS, POINTS_PER_WORKOUT } from '../data/rewards'
import { isHard, movesFor, repsOf, restFor, videoUrl, type Move } from '../data/routines'
import { isSetDone, setKey, setsDone } from '../lib/checks'
import { shortLabel } from '../lib/date'
import { weekDays } from '../lib/schedule'
import { shrinkPhoto, useStore } from '../lib/store'
import { IconCamera, IconCheck, IconClose, IconPlay } from './Icons'
import MoveSheet from './MoveSheet'
import WorkoutMode from './WorkoutMode'

/** 동작 이름 옆 작은 글씨: 30초 동작은 시간, 아니면 무게(맨몸이면 생략)와 양쪽 */
function moveMeta(m: Move) {
  if (m.secs) return `⏱ ${m.secs}초`
  return [m.weight !== '맨몸' && m.weight, m.bothSides && '양쪽'].filter(Boolean).join(' · ')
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
      <div className="card" style={{ textAlign: 'center' }}>
        <span className="tape" style={{ top: -11, left: '50%', marginLeft: -42, transform: 'rotate(-3deg)' }} />
        <div className="hand" style={{ fontSize: 28 }}>{movedTo ? '운동을 옮긴 날' : plan.kind === 'recovery' ? '회복하는 날' : '쉬는 날'}</div>
        <p className="muted small" style={{ margin: '6px 0 0' }}>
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

  return (
    <div className="card" style={{ paddingTop: 22 }}>
      <span className="tape" style={{ top: -11, left: '50%', marginLeft: -42, transform: 'rotate(-3deg)' }} />
      {/* 제목 한 줄, 횟수 안내는 그 아래 한 줄 (좁은 화면에서 서로 밀어내지 않게) */}
      <div className="hand" style={{ fontSize: 24, lineHeight: 1.2 }}>
        {plan.kind === 'upper' || plan.kind === 'upperWalk' ? '상체 (팔뚝 집중)' : KIND_LABEL[plan.kind]}
      </div>
      {moves.length > 0 && (
        <div className="between muted" style={{ fontSize: 12, marginTop: 2, marginBottom: 4 }}>
          <span><b style={{ color: 'var(--ink)', fontSize: 14 }}>{reps}회 × 3세트</b></span>
          <span>{isHard(plan) ? `세트 사이 ${restFor(plan).set}초 · 동작 사이 ${restFor(plan).move}초` : '세트를 눌러 채워요'}</span>
        </div>
      )}

      {moves.map((m, i) => {
        const done = [0, 1, 2].every((s) => isSetDone(checked, i, s))
        return (
          <div key={m.name}>
            <div className="move">
              {/* 한 줄: 이름 + 작은 글씨(무게·양쪽·시간). 누르면 자세 설명이 펼쳐져요 */}
              <button className={`move-name${done ? ' done' : ''}`} onClick={() => setOpen(open === i ? null : i)} aria-expanded={open === i}>
                <span>{m.name}</span>
                <span className="muted move-meta">{moveMeta(m)} ›</span>
              </button>
              <span className="row" style={{ gap: 5 }}>
                {[0, 1, 2].map((s) => {
                  const on = isSetDone(checked, i, s)
                  return (
                    <button
                      key={s}
                      className="set-dot"
                      aria-pressed={on}
                      aria-label={`${m.name} ${s + 1}세트`}
                      disabled={checked.includes(i)}
                      onClick={() => toggleCheck(plan.date, setKey(i, s))}
                    >
                      {on && <IconCheck size={13} strokeWidth={3.2} />}
                    </button>
                  )
                })}
              </span>
            </div>
            {open === i && (
              <div className="small" style={{ background: 'var(--paper)', borderRadius: 10, padding: '10px 12px', margin: '0 0 8px', lineHeight: 1.5 }}>
                <b>{m.secs ? `${m.secs}초 동안` : `${reps}회`} · {m.weight}{m.bothSides ? ' · 양쪽 각각' : ''}</b>
                <div>{m.tip}</div>
                <div style={{ marginTop: 6 }}>
                  <a href={videoUrl(m.video)} target="_blank" rel="noreferrer" className="row" style={{ gap: 4, display: 'inline-flex' }}>
                    <IconPlay size={14} /> 자세 영상 보기
                  </a>
                </div>
              </div>
            )}
          </div>
        )
      })}

      {moves.length > 0 && (
        <div className="row" style={{ marginTop: 10, gap: 8 }}>
          <div style={{ flex: 1, height: 8, borderRadius: 99, background: 'var(--paper-2)', overflow: 'hidden' }}>
            <div style={{ width: `${(setsDone(checked, moves.length) / (moves.length * 3)) * 100}%`, height: '100%', background: 'var(--brown)', transition: 'width .2s' }} />
          </div>
          <span className="muted" style={{ fontSize: 12 }}>{setsDone(checked, moves.length)}/{moves.length * 3}세트</span>
        </div>
      )}

      {plan.cardio && (
        <div style={{ marginTop: moves.length ? 10 : 6, display: 'flex', flexDirection: 'column', gap: 6 }}>
          {moves.length > 0 && <div className="hand" style={{ fontSize: 20 }}>+ 런닝머신</div>}
          {plan.cardio.map((c) => (
            <div key={c} className="small" style={{ lineHeight: 1.5 }}>{c}</div>
          ))}
        </div>
      )}
    </div>
  )
}

export function DayHeaderChips({ plan }: { plan: DayPlan }) {
  return (
    <div className="row" style={{ gap: 8, flexWrap: 'wrap' }}>
      <span className="chip solid" style={{ background: SHIFT_COLOR[plan.shift] }}>{plan.shift} 근무</span>
      {plan.place && <span className="chip">{plan.place === 'home' ? '집에서' : '본가'}</span>}
      {isWorkout(plan.kind) && <span className="chip">약 {plan.kind === 'upperWalk' || plan.kind === 'lowerWalk' ? 40 : 30}분</span>}
      {plan.origin && <span className="chip solid" style={{ background: 'var(--note)' }}>🔁 {shortLabel(plan.origin)}에서 옮김</span>}
    </div>
  )
}

/** 완료 요청 버튼 + 상태 */
export function RequestBar({ plan, today }: { plan: DayPlan; today: string }) {
  const { requestFor, whyNot } = useStore()
  const [sheet, setSheet] = useState(false)
  const [moving, setMoving] = useState(false)
  const [working, setWorking] = useState(false)
  const req = requestFor(plan.date)
  const extra = !isWorkout(plan.kind)

  if (req?.status === 'approved') {
    return (
      <div className="card row" style={{ gap: 14 }}>
        <span className="stamp" style={{ width: 54, height: 54, fontSize: 18 }}>완료</span>
        <div>
          <div style={{ fontWeight: 700 }}>{extra ? `추가 운동 승인! +${EXTRA_POINTS}P` : `승인 완료! +${POINTS_PER_WORKOUT}P`}</div>
          {req.comment && <div className="hand" style={{ fontSize: 19 }}>관리자: {req.comment}</div>}
        </div>
      </div>
    )
  }
  if (req?.status === 'pending') {
    return <div className="note" style={{ textAlign: 'center' }}>관리자 확인을 기다리는 중이에요</div>
  }

  // 운동이 없는 날: 따로 운동했으면 추가 운동으로 요청 (+30P)
  if (extra) {
    if (plan.date > today) return null
    return (
      <>
        {req?.status === 'rejected' && (
          <div className="note" style={{ background: '#fde2dc' }}>
            추가 운동이 반려됐어요 {req.comment && <>— {req.comment}</>}
          </div>
        )}
        <button className="btn ghost" style={{ minHeight: 50, fontSize: 15 }} onClick={() => setSheet(true)}>
          ➕ 쉬는 날이지만 운동했어요 (+{EXTRA_POINTS}P)
        </button>
        {sheet && <RequestSheet plan={plan} extra onClose={() => setSheet(false)} />}
      </>
    )
  }

  const hasMoves = movesFor(plan).length > 0
  // 같은 주에 옮길 수 있는 날이 하나라도 있을 때만 버튼을 보여줘요
  const canMove = weekDays(plan.origin ?? plan.date).some((d) => d !== plan.date && !whyNot(plan, d, today))

  return (
    <>
      {req?.status === 'rejected' && (
        <div className="note" style={{ background: '#fde2dc' }}>
          다시 해볼까요? {req.comment && <>— {req.comment}</>}
        </div>
      )}
      {plan.date > today ? (
        <p className="muted small" style={{ textAlign: 'center', margin: 0 }}>그날이 되면 완료 요청을 보낼 수 있어요</p>
      ) : (
        hasMoves && (
          <button className="btn" style={{ background: 'var(--stamp)' }} onClick={() => setWorking(true)}>
            ▶ 운동 시작 (휴식 타이머)
          </button>
        )
      )}
      {/* 확인 요청 · 날짜 옮기기는 한 줄에 나란히 (세로로 길어지지 않게) */}
      {(plan.date <= today || canMove) && (
        <div className="row" style={{ gap: 8 }}>
          {plan.date <= today && (
            <button className={hasMoves ? 'btn ghost' : 'btn'} style={{ flex: 1, minHeight: 50, fontSize: 15, padding: '0 10px' }} onClick={() => setSheet(true)}>
              ✅ 다 했어요
            </button>
          )}
          {canMove && (
            <button className="btn ghost" style={{ flex: 1, minHeight: 50, fontSize: 15, padding: '0 10px' }} onClick={() => setMoving(true)}>
              🔁 {plan.date < today ? '다른 날 하기' : '날짜 옮기기'}
            </button>
          )}
        </div>
      )}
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
          <h2 className="hand" style={{ fontSize: 28, margin: 0 }}>{extra ? `추가 운동 요청 (+${EXTRA_POINTS}P)` : '완료 요청 보내기'}</h2>
          <button aria-label="닫기" onClick={onClose} style={{ background: 'none', border: 0, padding: 8 }}><IconClose /></button>
        </div>
        <button
          onClick={() => fileRef.current?.click()}
          style={{ border: '2px dashed var(--line-2)', background: '#fffdf8', borderRadius: 12, minHeight: 160, padding: 0, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 6, color: 'var(--muted)' }}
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
            {['🥾 등산', '🏊 수영', '🚶 걷기 1시간', '🚴 자전거', '🧘 요가', '🏃 러닝'].map((c) => (
              <button
                key={c}
                className="chip"
                aria-pressed={memo === c}
                onClick={() => setMemo(c)}
                style={{ border: 0, padding: '8px 12px', fontSize: 14, background: memo === c ? 'var(--butter)' : '#fff' }}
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
            placeholder={extra ? '예: 친구랑 등산 1시간, 수영 30분' : '팔이 덜덜 떨려요 ㅠ 그래도 다 했다!'}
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
