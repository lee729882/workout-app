import { useEffect, useRef, useState } from 'react'
import BoxOpening, { type Phase } from '../components/BoxOpening'
import { Art } from '../components/Art'
import { IconInfo } from '../components/Icons'
import { BOX_PRICE, GRADE_COLOR, PITY, REWARD_BY_ID, percent, type Grade, type Reward } from '../data/rewards'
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

  const free = freeBoxes > 0
  const short = !free && balance < price
  return (
    <main className="shop">
      <div className="shop-top">
        <button className="icon-btn" aria-label="나올 수 있는 선물 보기" onClick={() => setShowOdds(true)}><IconInfo size={26} /></button>
        <b aria-label={`${balance}포인트`}>{balance}</b>
      </div>
      <Art name="awning" w="100%" />
      <div className="shop-desk">
        <Art name="god" alt="가게 주인 신님" className="alive" />
        <Art name="gift" alt="선물 상자" className="alive" />
      </div>
      <div className="shop-counter">
        <button className="btn" style={{ minWidth: 250 }} disabled={short || !!phase} onClick={() => open(free)}>
          {free ? '공짜로 열기' : short ? `${price - balance}P 더 모으기` : `${price}P로 열기`}
        </button>
      </div>

      {showOdds && (
        <div className="sheet-bg" onClick={() => setShowOdds(false)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-label="나올 수 있는 선물" onClick={(e) => e.stopPropagation()}>
            <p className="muted" style={{ margin: 0, fontSize: 17 }}>{PITY - pity <= 1 ? '이번엔 레어 이상!' : `${PITY - pity}번 안에 레어 이상`}</p>
            <div className="list">
              {(['legend', 'rare', 'common'] as Grade[]).flatMap((g) =>
                rewards.filter((x) => x.grade === g).map((x) => (
                  <div key={x.id} style={{ minHeight: 50 }}>
                    <b>{x.refund ? '꽝' : x.name}</b>
                    <span style={{ color: GRADE_COLOR[g] }}>{percent(x.weight, rewards)}%</span>
                  </div>
                )),
              )}
            </div>
          </div>
        </div>
      )}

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
