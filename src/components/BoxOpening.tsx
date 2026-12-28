// 상자 여는 연출: 두근두근 → 펑 → 나온 선물
import { type Reward } from '../data/rewards'
import { Ticket } from '../screens/Coupons'
import { Art, Confetti, Pig } from './Art'
import { IconClose } from './Icons'

export type Phase = 'shake' | 'burst' | 'result'

const BG = { common: '#dde9dc', rare: '#fad9cf', legend: '#f9dfa6' }

export default function BoxOpening(props: { phase: Phase; reward: Reward | null; canAgain: boolean; againPrice: number; onClose: () => void; onAgain: () => void; onCoupons: () => void }) {
  const { phase, reward } = props

  if (phase !== 'result' || !reward) {
    return (
      <div className="full" style={{ background: '#fbe6df' }} role="status" aria-live="polite">
        <div className={phase === 'shake' ? 'shake-fast' : undefined} style={{ position: 'relative', width: 240 }}>
          {phase === 'burst' && <span className="flash" style={{ position: 'absolute', left: '50%', top: '40%', width: 520, height: 520, margin: '-260px 0 0 -260px', borderRadius: '50%', background: 'radial-gradient(circle, #fff 0%, #fff3cf 34%, rgba(255,243,207,0) 68%)' }} />}
          <Art name={phase === 'shake' ? 'gift' : 'gift-open'} w="100%" style={{ position: 'relative' }} />
          {phase === 'burst' && <Art name="gift-lid" w="100%" className="lid-fly" style={{ position: 'absolute', left: 0, top: 0 }} />}
        </div>
      </div>
    )
  }

  const miss = !!reward.refund
  return (
    <div className={miss ? 'full' : 'full sunny'} style={{ background: miss ? '#e9e4de' : BG[reward.grade], justifyContent: 'flex-start', paddingTop: 'calc(80px + var(--safe-t))', gap: 14 }} role="dialog" aria-modal="true" aria-label={`뽑기 결과: ${reward.name}`}>
      {reward.grade === 'legend' && <Confetti />}
      {miss ? (
        <>
          <h1 className="title big">꽝!</h1>
          <p style={{ margin: 0, fontSize: 20 }}>{reward.refund}P는 돌려받았어</p>
        </>
      ) : (
        <div className="result-ticket" style={{ width: 'min(350px, 94%)' }}><div style={{ transform: 'rotate(-3deg)' }}><Ticket reward={reward} /></div></div>
      )}
      <Pig pose={miss ? 'tired' : 'cheer'} className="pop-in" style={{ width: 'min(330px, 42dvh)', marginTop: 'auto' }} />
      <button className="btn wide" style={{ marginTop: 'auto' }} onClick={miss ? props.onClose : props.onCoupons}>{miss ? '다음에 또' : '쿠폰함에 넣기'}</button>
      <button className="btn text" style={{ marginTop: -6 }} disabled={!props.canAgain} onClick={props.onAgain}>{props.againPrice}P로 한 번 더</button>
      <button className="icon-btn" aria-label="닫기" onClick={props.onClose} style={{ position: 'absolute', right: 10, top: 'calc(8px + var(--safe-t))' }}><IconClose size={26} /></button>
    </div>
  )
}
