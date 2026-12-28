// 손그림 이미지(public/art). 그림을 바꾸려면 scripts/art/draw.py, make.py 를 고치고 다시 뽑아요.
import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { pigOf, type PigState } from '../lib/pig'
import { useStore } from '../lib/store'

export type Pose = 'wave' | 'sleep' | 'cheer' | 'tired'

/** 그림 비율. 그림이 늦게 떠도 화면이 밀리지 않게 자리를 미리 비워 둬요 (이름 앞부분으로 찾고, 없으면 정사각형) */
const RATIO: [RegExp, string][] = [
  [/^(pig|grown|album|walk)-/, '684 / 750'],
  [/^god-cloud$/, '593 / 650'],
  [/^clouds$/, '1014 / 848'],
  [/^awning$/, '1014 / 239'],
  [/^window-/, '468 / 564'],
  [/^shelf$/, '372 / 234'],
  [/^capsule$/, '288 / 366'],
  [/^rug$/, '822 / 260'],
]
const ratioOf = (name: string) => `auto ${RATIO.find(([re]) => re.test(name))?.[1] ?? '1 / 1'}`

export function Art({ name, alt = '', w, className, style }: { name: string; alt?: string; w?: number | string; className?: string; style?: CSSProperties }) {
  return <img src={`/art/${name}.webp`} alt={alt} draggable={false} className={className} style={{ display: 'block', width: w, height: 'auto', aspectRatio: ratioOf(name), flex: 'none', ...style }} />
}

const file = (p: PigState, pose: Pose) => `pig-${p.stage}-${p.build}-${pose}`

/** 지금 운동러의 돼지 */
// eslint-disable-next-line react-refresh/only-export-components
export function usePig() {
  const { requests, planOn } = useStore()
  const pig = pigOf(requests, planOn)
  // 자세가 바뀔 때 깜빡이지 않게 미리 받아 둬요
  const key = `${pig.stage}-${pig.build}`
  const loaded = useRef('')
  useEffect(() => {
    if (loaded.current === key) return
    loaded.current = key
    for (const pose of ['wave', 'sleep', 'cheer', 'tired']) new Image().src = `/art/pig-${key}-${pose}.webp`
  }, [key])
  return pig
}

export function Pig({ pose = 'wave', w, className, style }: { pose?: Pose; w?: number | string; className?: string; style?: CSSProperties }) {
  const pig = usePig()
  return <Art name={file(pig, pose)} alt={pig.name} w={w} className={`alive ${className ?? ''}`} style={style} />
}

/** 다음 성장까지 막대 */
export function GrowBar({ value, w = 124 }: { value: number; w?: number }) {
  return (
    <span className="growbar" role="img" aria-label={`다음 성장까지 ${Math.round(value * 100)}%`} style={{ width: w }}>
      <i style={{ width: `${Math.max(value * 100, 6)}%` }} />
    </span>
  )
}

/** 말풍선. tail = 꼬리 위치(왼쪽에서 %) */
export function Bubble({ children, tail = 14, className, style }: { children: ReactNode; tail?: number; className?: string; style?: CSSProperties }) {
  return (
    <div className={`bubble ${className ?? ''}`} style={style}>
      <div>{children}</div>
      <svg width="26" height="20" viewBox="0 0 26 20" aria-hidden="true" style={{ marginLeft: `${tail}%` }}>
        <path d="M2 0 Q8 12 5 18 Q18 14 23 0" fill="#fff" stroke="#6E4C46" strokeWidth="3" strokeLinejoin="round" />
        <path d="M4 0 H22" stroke="#fff" strokeWidth="5" />
      </svg>
    </div>
  )
}

/** 다섯 칸 동그라미 */
export function Dots({ n, of = 5, size = 11, label }: { n: number; of?: number; size?: number; label: string }) {
  return (
    <span role="img" aria-label={`${label} ${of}칸 중 ${n}칸`} style={{ display: 'flex', gap: size * 0.45, justifyContent: 'center' }}>
      {Array.from({ length: of }, (_, i) => <i key={i} style={{ width: size, height: size, borderRadius: '50%', background: i < n ? 'var(--coral)' : 'var(--line)' }} />)}
    </span>
  )
}

/** 꽃가루 */
export function Confetti() {
  const colors = ['#FBD36B', '#F4A9AE', '#A9CFE6', '#A9CFB0', '#EF9A86']
  return (
    <>
      {Array.from({ length: 24 }, (_, i) => (
        <span key={i} className="conf" aria-hidden="true" style={{ left: `${(i * 41) % 100}%`, background: colors[i % 5], animationDelay: `${((i * 0.27) % 3).toFixed(2)}s` }} />
      ))}
    </>
  )
}
