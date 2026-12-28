// 돼지(운동러)와 신(관리자). 모든 화면이 이 그림을 같이 써요.
// <g> 는 120 x 150 크기 그림판 기준이에요. 방·상점 같은 장면 안에 그대로 넣어요.

export type Pose = 'stand' | 'cheer' | 'tired' | 'sad'

const DUMBBELL = (x: number) => (
  <g transform={`translate(${x} 0)`} fill="#23302D">
    <rect x="2" y="60" width="20" height="5" rx="2" />
    <rect x="-1" y="55" width="6" height="15" rx="2" />
    <rect x="19" y="55" width="6" height="15" rx="2" />
  </g>
)

export function PigBody({ x = 0, y = 0, s = 1, pose = 'stand' }: { x?: number; y?: number; s?: number; pose?: Pose }) {
  const up = pose === 'cheer'
  const down = pose === 'sad' || pose === 'tired'
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="60" cy="146" rx="40" ry="6" fill="#000" opacity=".16" />
      <g className="breathe">
        <g fill="none" stroke="#F09DB0" strokeWidth="13" strokeLinecap="round">
          {up ? (
            <><path d="M28 92 Q14 84 12 70" /><path d="M92 92 Q106 84 108 70" /></>
          ) : (
            <><path d="M30 92 Q18 100 20 114" /><path d="M90 92 Q102 100 100 114" /></>
          )}
          <path d="M47 124 L46 140" /><path d="M73 124 L74 140" />
        </g>
        <path d="M28 98 Q28 76 60 76 Q92 76 92 98 Q94 132 60 132 Q26 132 28 98 Z" fill="#F7AFBF" />
        <path d="M29 104 Q60 114 91 104 Q93 132 60 132 Q27 132 29 104 Z" fill="#2B63C9" />
        <path d="M27 36 L17 8 L47 20 Z" fill="#F09DB0" /><path d="M93 36 L103 8 L73 20 Z" fill="#F09DB0" />
        <path d="M18 52 Q18 16 60 16 Q102 16 102 52 Q102 88 60 88 Q18 88 18 52 Z" fill="#FBC2CE" />
        <path d="M22 37 Q60 24 98 37 L100 47 Q60 34 20 47 Z" fill="#fff" />
        <path d="M21 41 Q60 28 99 41" fill="none" stroke="#E5533D" strokeWidth="2.5" />
        {down ? (
          <g fill="none" stroke="#23302D" strokeWidth="3" strokeLinecap="round">
            <path d="M35 53 q5 5 10 0" /><path d="M75 53 q5 5 10 0" />
          </g>
        ) : (
          <><circle cx="40" cy="55" r="3.6" fill="#23302D" /><circle cx="80" cy="55" r="3.6" fill="#23302D" /></>
        )}
        <ellipse cx="60" cy="65" rx="15" ry="10.5" fill="#EE8CA2" />
        <ellipse cx="54.5" cy="65" rx="2.4" ry="3.8" fill="#A9465E" /><ellipse cx="65.5" cy="65" rx="2.4" ry="3.8" fill="#A9465E" />
        {up && <>{DUMBBELL(0)}{DUMBBELL(96)}</>}
      </g>
      {pose === 'tired' && (
        <g fill="#A9D3F0">
          <path d="M10 34 q-7 11 0 15 q7 -4 0 -15" /><path d="M112 22 q-7 11 0 15 q7 -4 0 -15" /><path d="M116 50 q-5 8 0 11 q5 -3 0 -11" />
        </g>
      )}
      {pose === 'sad' && <path d="M88 60 q-6 9 0 13 q6 -4 0 -13" fill="#7FB3E6" />}
    </g>
  )
}

export function GodBody({ x = 0, y = 0, s = 1 }: { x?: number; y?: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx="60" cy="146" rx="42" ry="6" fill="#000" opacity=".16" />
      <g className="breathe late">
        <ellipse cx="60" cy="4" rx="25" ry="6.5" fill="none" stroke="#FFD24A" strokeWidth="5" />
        <path d="M36 80 Q60 68 84 80 L98 143 Q60 150 22 143 Z" fill="#F4F6F5" />
        <path d="M78 78 L92 143 Q80 146 70 146 L52 72 Q66 71 78 78 Z" fill="#DDE5E3" />
        <path d="M36 88 Q20 98 24 116" fill="none" stroke="#F4F6F5" strokeWidth="15" strokeLinecap="round" />
        <path d="M84 88 Q104 92 106 72" fill="none" stroke="#F4F6F5" strokeWidth="15" strokeLinecap="round" />
        <circle cx="24" cy="120" r="7" fill="#F3CBA6" /><circle cx="106" cy="66" r="7" fill="#F3CBA6" />
        <circle cx="60" cy="50" r="29" fill="#F3CBA6" />
        <path d="M30 52 Q24 18 58 18 Q96 16 91 52 Q86 36 74 34 Q60 42 42 36 Q33 40 30 52 Z" fill="#2A2A33" />
        <g fill="none" stroke="#2A2A33" strokeWidth="3" strokeLinecap="round">
          <path d="M44 53 q5 -5 10 0" /><path d="M66 53 q5 -5 10 0" /><path d="M53 64 q7 6 14 0" />
        </g>
      </g>
    </g>
  )
}

/** 그림 하나만 따로 쓸 때 */
export function PigArt({ size = 120, pose = 'stand' }: { size?: number; pose?: Pose }) {
  return (
    <svg viewBox="-8 0 136 154" width={size} height={(size * 154) / 136} role="img" aria-label="돼지" style={{ display: 'block', flex: 'none' }}>
      <PigBody pose={pose} />
    </svg>
  )
}

/** 동그란 얼굴 */
export function Face({ who, size = 44 }: { who: 'user' | 'admin'; size?: number }) {
  return (
    <svg viewBox={who === 'user' ? '10 0 100 96' : '14 -8 92 92'} width={size} height={size} aria-hidden="true" style={{ display: 'block', flex: 'none', borderRadius: '50%', background: who === 'user' ? '#FBE3E8' : '#BBD6E6' }}>
      {who === 'user' ? <PigBody /> : <GodBody />}
    </svg>
  )
}

/** 나무 바닥 */
export function Floor({ y, h, w = 390 }: { y: number; h: number; w?: number }) {
  const rows = Array.from({ length: Math.ceil(h / 36) }, (_, i) => y + 30 + i * 36)
  return (
    <g>
      <rect y={y} width={w} height={h} fill="#D9A55B" /><rect y={y - 7} width={w} height="8" fill="#24483F" />
      <g stroke="#C08F49" strokeWidth="2">
        {rows.map((r, i) => (
          <g key={r}>
            <path d={`M0 ${r} H${w}`} />
            {[60, 192, 324].map((x) => <path key={x} d={`M${x + (i % 2) * 66} ${i ? r - 36 : y} V${r}`} />)}
          </g>
        ))}
      </g>
    </g>
  )
}

/** 선물 상자. lid=false 면 뚜껑이 열린 상자 */
export function GiftArt({ x = 0, y = 0, s = 1, lid = true }: { x?: number; y?: number; s?: number; lid?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x="0" y="26" width="92" height="64" fill="#D8452E" /><rect x="38" y="26" width="16" height="64" fill="#FFD24A" />
      {lid ? <GiftLid /> : <rect x="0" y="22" width="92" height="9" fill="#8F2A18" />}
    </g>
  )
}

export function GiftLid({ className }: { className?: string }) {
  return (
    <g className={className}>
      <rect x="-6" y="12" width="104" height="20" fill="#B93721" /><rect x="38" y="12" width="16" height="20" fill="#FFD24A" />
      <path d="M46 12 Q22 -14 18 2 Q18 12 46 12 Q70 -14 74 2 Q74 12 46 12" fill="none" stroke="#FFD24A" strokeWidth="7" />
    </g>
  )
}
