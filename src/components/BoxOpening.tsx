// 랜덤 상자 여는 연출: 두근두근 → 펑 → 결과
import { GRADE_COLOR, GRADE_LABEL, type Reward } from '../data/rewards'
import { Floor, GiftArt, GiftLid, GodBody, PigBody } from './Characters'

export type Phase = 'shake' | 'burst' | 'result'

const CONF_COLORS = ['#FFD24A', '#F7AFBF', '#A9D3F0', '#FFFFFF', '#D8452E']
const CONFETTI = Array.from({ length: 28 }, (_, i) => ({
  left: `${(i * 37) % 100}%`,
  background: CONF_COLORS[i % CONF_COLORS.length],
  animationDelay: `${((i * 0.23) % 3).toFixed(2)}s`,
  animationDuration: `${(2.4 + (i % 5) * 0.35).toFixed(2)}s`,
}))

export default function BoxOpening(props: {
  phase: Phase
  reward: Reward | null
  canAgain: boolean
  againPrice: number
  onClose: () => void
  onAgain: () => void
  onCoupons: () => void
}) {
  const { phase, reward } = props

  if (phase !== 'result' || !reward) {
    return (
      <div className="open-stage" style={{ background: 'var(--green)', color: '#fff' }} role="status" aria-live="polite">
        <div className="open-inner" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 40 }}>
          <div className="hand" style={{ fontSize: 40, position: 'relative', zIndex: 1 }}>{phase === 'shake' ? '두근두근' : '펑!'}</div>
          <svg viewBox="-60 -70 212 170" width="300" height="240" aria-hidden="true" className={phase === 'shake' ? 'shake-fast' : undefined} style={{ overflow: 'visible' }}>
            {phase === 'burst' && <circle className="flash" cx="46" cy="30" r="150" fill="#FFF3C4" style={{ transformOrigin: '46px 30px' }} />}
            <GiftArt lid={phase === 'shake'} />
            {phase === 'burst' && <GiftLid className="lid-fly" />}
          </svg>
        </div>
      </div>
    )
  }

  const miss = !!reward.refund
  const legend = reward.grade === 'legend'
  const wish = reward.id === 'wish'
  // 전설은 밤하늘, 꽝은 회색, 나머지는 초록 벽
  const bg = miss ? '#5B6965' : legend ? '#1B2C4F' : 'var(--green)'
  const ray = miss ? 'transparent' : legend ? 'rgba(255,210,74,.30)' : 'rgba(255,255,255,.09)'
  const color = GRADE_COLOR[reward.grade]

  return (
    <div className="open-stage" style={{ background: bg, color: '#fff' }} role="dialog" aria-modal="true" aria-label={`뽑기 결과: ${reward.name}`}>
      <div className="open-inner" style={{ display: 'flex', flexDirection: 'column' }}>
        <span className="rays" style={{ background: `repeating-conic-gradient(from 0deg, ${ray} 0deg 10deg, transparent 10deg 24deg)` }} />
        {legend && CONFETTI.map((c, i) => <span key={i} className="conf" style={c} />)}

        <div style={{ position: 'relative', flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', paddingTop: 'calc(34px + var(--safe-t))' }}>
          <h1 className="title" style={{ fontSize: legend ? 32 : 24, textAlign: 'center' }}>
            {miss ? '꽝!' : wish ? '그 소원, 들어주마' : legend ? '전설이 나왔어요!' : reward.grade === 'rare' ? '레어가 나왔어요' : '하나 나왔어요'}
          </h1>

          <div style={{ flex: 1, minHeight: 0, width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '10px 28px' }}>
            {miss ? (
              <div style={{ textAlign: 'center', fontSize: 18, fontWeight: 700, lineHeight: 1.6 }}>그래도 {reward.refund}P는<br />돌려받았어요</div>
            ) : (
              <div className="result-ticket" style={{ width: '100%', maxWidth: 330 }}>
                <div style={{ display: 'flex', background: '#fff', color: 'var(--ink)', borderRadius: 16, minHeight: 176, transform: 'rotate(-3deg)', boxShadow: '0 18px 30px -16px rgba(0,0,0,.6)' }}>
                  <div className="stub" style={{ width: 88, background: color, fontSize: 23 }}>{reward.stub}</div>
                  <div style={{ flex: 1, minWidth: 0, borderLeft: '2px dashed #b9cfc8', padding: 18, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 9 }}>
                    <span style={{ fontSize: 14, fontWeight: 800, color }}>{GRADE_LABEL[reward.grade]}</span>
                    <span style={{ fontSize: 24, fontWeight: 900, lineHeight: 1.3 }}>{reward.name}</span>
                    <span className="muted" style={{ fontSize: 15, lineHeight: 1.45 }}>{reward.desc}</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <svg viewBox="0 0 390 214" aria-hidden="true" preserveAspectRatio="xMidYMax slice" style={{ display: 'block', width: '100%', height: 'min(214px, 30dvh)', flex: 'none' }}>
            <Floor y={134} h={80} />
            {legend ? <><PigBody x={62} y={20} pose="cheer" /><GodBody x={206} y={20} /></> : <PigBody x={135} y={18} pose={miss ? 'sad' : 'cheer'} />}
          </svg>
        </div>

        <div style={{ position: 'relative', background: '#fff', padding: '20px 20px calc(20px + var(--safe-b))', display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button className="btn" onClick={miss ? props.onClose : props.onCoupons}>{miss ? '다음에 또 할래요' : '쿠폰함에서 보기'}</button>
          <div className="row">
            {!miss && <button className="btn ghost" style={{ flex: 1 }} onClick={props.onClose}>닫기</button>}
            <button className="btn ghost" style={{ flex: 1.6, padding: '0 8px' }} disabled={!props.canAgain} onClick={props.onAgain}>한 번 더 열기 {props.againPrice}P</button>
          </div>
        </div>
      </div>
    </div>
  )
}
