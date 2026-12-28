import { useEffect, useState } from 'react'
import { enablePush, pushState, type PushState } from '../lib/push'

/** 알림이 꺼져 있으면 보여주는 카드. 켜지면 사라져요 */
export default function PushCard() {
  const [state, setState] = useState<PushState | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)

  useEffect(() => {
    pushState().then(setState, () => setState('unavailable'))
  }, [])

  if (!state || state === 'on' || state === 'unavailable') return null

  const why = state === 'need-install' ? '홈 화면에 추가한 앱에서 켤 수 있어요' : state === 'denied' ? '휴대폰 설정에서 알림을 허용해 주세요' : null
  return (
    <div className="card between" style={{ padding: '10px 12px 10px 18px', minHeight: 64 }}>
      <div>
        <b style={{ fontSize: 18 }}>알림 켜기</b>
        {(err || why) && <div className="muted small" style={{ marginTop: 2 }}>{err ?? why}</div>}
      </div>
      {state === 'off' && (
        <button
          className="btn sm"
          disabled={busy}
          onClick={async () => {
            setBusy(true)
            setErr(null)
            try {
              setState(await enablePush())
            } catch (e) {
              setErr(e instanceof Error ? e.message : '알림을 켜지 못했어요')
            } finally {
              setBusy(false)
            }
          }}
        >
          켜기
        </button>
      )}
    </div>
  )
}
