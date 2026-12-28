// 돼지 성장 앨범 + 컸을 때 축하 화면
import { useState } from 'react'
import { STAGES } from '../lib/pig'
import { Art, Confetti, Dots, GrowBar, Pig, usePig } from './Art'
import Page from './Page'

const SEEN = 'oww.pig.stage'

/** 단계가 올랐으면 한 번만 보여줘요 */
export function GrowUp() {
  const { stage, name } = usePig()
  const [seen, setSeen] = useState(() => {
    try {
      return Number(localStorage.getItem(SEEN) ?? 1)
    } catch {
      return 5
    }
  })
  if (stage <= seen) return null
  const close = () => {
    setSeen(stage)
    try {
      localStorage.setItem(SEEN, String(stage))
    } catch {
      /* noop */
    }
  }
  return (
    <div className="full sunny" role="dialog" aria-modal="true" aria-label={`${name}가 됐어요`} style={{ background: '#fad9cf' }}>
      <Confetti />
      <h1 className="title big">쑥 컸어요!</h1>
      <Art name={`grown-${stage}`} alt={name} className="alive pop-in" style={{ width: 'min(330px, 46dvh)' }} />
      <h2 className="title" style={{ fontSize: 27 }}>{name}</h2>
      <button className="btn wide" onClick={close}>좋아요</button>
    </div>
  )
}

export function PigPage({ onClose }: { onClose: () => void }) {
  const pig = usePig()
  return (
    <Page label="돼지 성장" onClose={onClose}>
      <div style={{ paddingTop: 'calc(34px + var(--safe-t))', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
        <Pig w={270} />
        <h1 className="title" style={{ marginTop: 4 }}>{pig.name}</h1>
        <div style={{ marginTop: 14 }}><GrowBar value={pig.progress} w={190} /></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', width: '76%', marginTop: 38 }}>
          {([['i-arm', pig.dots.arm, '팔'], ['i-leg', pig.dots.leg, '다리'], ['i-beat', pig.dots.run, '심장']] as const).map(([a, n, l]) => (
            <div key={l} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
              <Art name={a} w={46} />
              <Dots n={n} label={l} />
            </div>
          ))}
        </div>
        <ol className="album">
          {STAGES.map((s, i) => {
            const got = i < pig.stage
            return (
              <li key={s.name} className={i + 1 === pig.stage ? 'now' : got ? 'got' : ''} aria-label={got ? s.name : '아직 비밀'}>
                <Art name={`album-${i + 1}`} w="100%" style={got ? undefined : { filter: 'brightness(0)', opacity: 0.13 }} />
              </li>
            )
          })}
        </ol>
      </div>
    </Page>
  )
}
