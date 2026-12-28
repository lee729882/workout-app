import { useEffect, useRef, useState } from 'react'
import BoxOpening, { type Phase } from '../components/BoxOpening'
import { GiftArt, GodBody } from '../components/Characters'
import { BOX_PRICE, GRADE_COLOR, GRADE_LABEL, PITY, REWARD_BY_ID, gradeOdds, percent, type Grade, type Reward } from '../data/rewards'
import { useStore } from '../lib/store'

const SHAKE_MS = 1100
const BURST_MS = 450
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms))
const buzz = (pattern: number[]) => {
  try {
    navigator.vibrate?.(pattern)
  } catch {
    /* 아이폰은 진동을 지원하지 않아요 */
  }
}

/** 연출 미리보기: 주소 뒤에 ?box=wish 처럼 붙이면 그 결과 화면만 보여줘요 (포인트는 안 써요) */
const previewReward = () => {
  const id = new URLSearchParams(window.location.search).get('box')
  return id ? (REWARD_BY_ID[id] ?? null) : null
}

/** 이미 처리한 "지금 열기" 신호 번호 (상점 화면이 다시 떠도 기억해요) */
let handledFreeTick = 0

export default function Shop({ onGoCoupons, freeTick = 0 }: { onGoCoupons?: () => void; freeTick?: number }) {
  const { balance, pity, openBox, shopRewards: rewards, nums } = useStore()
  const [phase, setPhase] = useState<Phase | null>(() => (previewReward() ? 'result' : null))
  const [result, setResult] = useState<Reward | null>(previewReward)
  const freeBoxes = nums.free_box_count || 0
  const discounts = nums.box_discount_count || 0
  const price = discounts > 0 ? Math.max(BOX_PRICE - (nums.box_discount || 0), 0) : BOX_PRICE

  const busy = useRef(false)
  const [showOdds, setShowOdds] = useState(false)

  const open = async (useFree = false) => {
    if (busy.current) return
    busy.current = true
    setResult(null)
    setPhase('shake')
    buzz([40, 60, 40, 60, 40, 60, 80])
    try {
      const [reward] = await Promise.all([openBox(useFree), wait(SHAKE_MS)])
      if (!reward) {
        setPhase(null)
        return
      }
      setPhase('burst')
      buzz([60])
      await wait(BURST_MS)
      setResult(reward)
      setPhase('result')
      if (reward.grade === 'legend') buzz([120, 60, 120, 60, 400])
      else if (reward.grade === 'rare') buzz([80, 50, 80])
    } catch {
      setPhase(null)
    } finally {
      busy.current = false
    }
  }

  const close = () => {
    setPhase(null)
    setResult(null)
  }

  // 출석 보상 "지금 열기"로 들어오면 무료 박스를 바로 열어요 (상점이 새로 떠도 한 번만)
  useEffect(() => {
    if (freeTick && freeTick !== handledFreeTick) {
      handledFreeTick = freeTick
      open(true)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [freeTick])

  return (
    <main style={{ paddingBottom: 'calc(84px + var(--safe-b))' }}>
      <div className="scene">
        <ShopScene />
        <div className="scene-bar" style={{ right: 20 }}>
          <h1 className="title" style={{ fontSize: 22 }}>상점</h1>
          <span>{balance}P</span>
        </div>
      </div>
      <div className="screen under" style={{ paddingBottom: 20, gap: 14 }}>
        {freeBoxes > 0 && (
          <button className="btn" style={{ minHeight: 60 }} disabled={!!phase} onClick={() => open(true)}>무료 상자 열기 ({freeBoxes}개)</button>
        )}
        <button className={freeBoxes > 0 ? 'btn ghost' : 'btn'} style={{ minHeight: 60 }} disabled={balance < price || !!phase} onClick={() => open()}>
          {balance < price ? `${price - balance}P 더 모으면 열 수 있어요` : `상자 열기 ${price}P`}
        </button>
        {discounts > 0 && <div className="note">할인권 {discounts}장이 있어서 {BOX_PRICE}P 대신 {price}P예요.</div>}

        <div className="between" style={{ fontSize: 15, padding: '6px 0 14px', borderBottom: '1px solid var(--line)' }}>
          <b style={{ fontWeight: 700 }}>{PITY - pity <= 1 ? '이번엔 레어 이상이 꼭 나와요' : `${PITY - pity}번 안에 레어 이상이 꼭 나와요`}</b>
          <span className="muted" style={{ whiteSpace: 'nowrap' }}>{pity} / {PITY}</span>
        </div>

        {/* 등급마다 한 줄. 누르면 상품별 확률 */}
        <div className="list" style={{ borderTop: 0, marginTop: -14 }}>
          {(['legend', 'rare', 'common'] as Grade[]).map((g) => {
            const list = rewards.filter((x) => x.grade === g)
            if (!list.length) return null
            return (
              <button key={g} onClick={() => setShowOdds(!showOdds)} aria-expanded={showOdds} style={{ alignItems: 'flex-start', gap: 14, padding: '14px 0' }}>
                <div style={{ width: 62, flex: 'none' }}>
                  <b style={{ color: GRADE_COLOR[g] }}>{GRADE_LABEL[g]}</b>
                  <div className="muted small" style={{ marginTop: 3 }}>{gradeOdds(g, rewards)}%</div>
                </div>
                <div style={{ flex: 1, fontSize: 15, lineHeight: 1.6 }}>
                  {showOdds
                    ? list.map((x) => (
                        <div key={x.id} className="between"><span style={{ color: 'var(--ink)', fontSize: 15 }}>{x.refund ? `꽝, ${x.refund}P 돌려줌` : x.name}</span><span>{percent(x.weight, rewards)}%</span></div>
                      ))
                    : list.map((x) => (x.refund ? `꽝은 ${x.refund}P 돌려줌` : x.name)).join(', ')}
                </div>
              </button>
            )
          })}
        </div>
      </div>

      {phase && (
        <BoxOpening
          phase={phase}
          reward={result}
          canAgain={balance >= price}
          againPrice={price}
          onClose={close}
          onAgain={() => {
            close()
            setTimeout(() => open(), 50)
          }}
          onCoupons={() => {
            close()
            onGoCoupons?.()
          }}
        />
      )}
    </main>
  )
}

function ShopScene() {
  return (
    <svg viewBox="0 24 390 294" role="img" aria-label="신이 지키는 상점" style={{ display: 'block', width: '100%', height: 'auto' }}>
      <rect width="390" height="318" fill="var(--green)" />
      <rect y="86" width="390" height="34" fill="#fff" />
      {Array.from({ length: 7 }, (_, i) => <rect key={i} x={i * 56} y="86" width="28" height="34" fill="#D8452E" />)}
      {Array.from({ length: 14 }, (_, i) => <circle key={i} cx={14 + i * 28} cy="120" r="14" fill={i % 2 ? '#fff' : '#D8452E'} />)}
      <GodBody x={36} y={146} />
      <rect y="252" width="390" height="66" fill="#B9803A" /><rect y="246" width="390" height="12" fill="#D9A55B" />
      <GiftArt x={216} y={150} s={1.12} />
    </svg>
  )
}
