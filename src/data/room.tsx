// 방에 놓이는 물건들. 승인된 운동 ITEM_EVERY 번마다 위에서부터 하나씩 생겨요.
// 새 물건은 맨 뒤에 붙이면 돼요. (box = 방 그림 390 x 452 안에서 차지하는 자리)
import type { ReactNode } from 'react'

export const ITEM_EVERY = 2

export interface RoomItem {
  id: string
  name: string
  box: [number, number, number, number]
  /** 그리는 순서: 작을수록 뒤쪽 */
  z: number
  art: ReactNode
}

const RED = '#D8452E'
const Shelf = <rect x="262" y="150" width="104" height="8" fill="#B9803A" />

export const ROOM_ITEMS: RoomItem[] = [
  { id: 'rug', name: '러그', box: [40, 372, 312, 68], z: 5, art: <><ellipse cx="196" cy="406" rx="152" ry="30" fill="#EFE7D6" /><ellipse cx="196" cy="406" rx="128" ry="22" fill="none" stroke={RED} strokeWidth="4" /></> },
  { id: 'plant', name: '화분', box: [258, 96, 58, 64], z: 1, art: <>{Shelf}<path d="M278 150 V132 H296 V150 Z" fill={RED} /><path d="M287 132 Q276 112 268 108 M287 132 Q288 108 292 100 M287 132 Q300 116 308 114" stroke="#8CC08A" strokeWidth="6" strokeLinecap="round" fill="none" /></> },
  { id: 'dumbbell', name: '아령', box: [18, 376, 54, 32], z: 6, art: <g fill="#23302D"><rect x="28" y="388" width="34" height="7" /><rect x="22" y="380" width="9" height="23" rx="2" /><rect x="59" y="380" width="9" height="23" rx="2" /></g> },
  { id: 'lamp', name: '조명', box: [168, 86, 56, 66], z: 1, art: <><path d="M196 44 V120" stroke="#F4F6F5" strokeWidth="2" /><path d="M176 146 L186 120 H206 L216 146 Z" fill="#FFD24A" /><ellipse cx="196" cy="147" rx="20" ry="4" fill="#FFF3C4" /></> },
  {
    id: 'photo',
    name: '우리 사진',
    box: [318, 110, 40, 46],
    z: 1,
    art: (
      <>
        {Shelf}
        <rect x="319" y="112" width="36" height="38" fill="#F4F6F5" />
        <svg x="323" y="116" width="28" height="30" viewBox="720 860 420 450" preserveAspectRatio="xMidYMid slice"><image href="/images/login-couple.webp" width="2000" height="1500" /></svg>
      </>
    ),
  },
  { id: 'mat', name: '요가매트', box: [322, 346, 54, 36], z: 6, art: <><rect x="326" y="352" width="46" height="24" rx="12" fill="#6C8FD8" /><circle cx="338" cy="364" r="7" fill="#4869B4" /></> },
  { id: 'clock', name: '시계', box: [28, 236, 40, 40], z: 1, art: <><circle cx="48" cy="256" r="16" fill="#F4F6F5" stroke="#B9803A" strokeWidth="4" /><path d="M48 247 V256 L55 260" stroke="#23302D" strokeWidth="2.5" strokeLinecap="round" fill="none" /></> },
  { id: 'sofa', name: '소파', box: [84, 268, 224, 86], z: 3, art: <g fill="#4869B4"><rect x="104" y="272" width="184" height="60" rx="6" /><rect x="90" y="296" width="26" height="48" rx="6" fill="#3B579A" /><rect x="276" y="296" width="26" height="48" rx="6" fill="#3B579A" /><rect x="112" y="318" width="168" height="24" fill="#5D7FCC" /><path d="M196 318 V342" stroke="#3B579A" strokeWidth="2" /></g> },
  { id: 'speaker', name: '스피커', box: [18, 286, 38, 62], z: 4, art: <><rect x="22" y="290" width="30" height="54" rx="3" fill="#23302D" /><circle cx="37" cy="304" r="6" fill="#5B6965" /><circle cx="37" cy="326" r="10" fill="#5B6965" /><circle cx="37" cy="326" r="4" fill="#23302D" /></> },
  { id: 'lights', name: '알전구', box: [0, 84, 390, 32], z: 2, art: <><path d="M0 86 Q98 118 196 90 Q294 118 390 86" fill="none" stroke="#24483F" strokeWidth="2.5" />{[[24, 93], [66, 101], [108, 104], [150, 100], [240, 100], [282, 104], [326, 101], [368, 92]].map(([x, y], i) => <circle key={x} cx={x} cy={y + 4} r="5" fill={['#FFD24A', '#F7AFBF', '#A9D3F0'][i % 3]} />)}</> },
  { id: 'cat', name: '고양이', box: [318, 384, 60, 54], z: 9, art: <><ellipse cx="348" cy="434" rx="22" ry="4" fill="#000" opacity=".16" /><path d="M330 434 Q328 408 348 408 Q368 408 366 434 Z" fill="#F4F6F5" /><path d="M366 430 Q380 428 374 414" fill="none" stroke="#F4F6F5" strokeWidth="6" strokeLinecap="round" /><path d="M334 402 L333 388 L342 394 H354 L363 388 L362 402 Q362 414 348 414 Q334 414 334 402 Z" fill="#F4F6F5" /><path d="M333 388 L342 394 L334 402 Z" fill="#E9A15B" /><circle cx="342" cy="402" r="2" fill="#23302D" /><circle cx="354" cy="402" r="2" fill="#23302D" /><path d="M346 406 h4 l-2 2.5 Z" fill="#EE8CA2" /></> },
  { id: 'trophy', name: '트로피', box: [38, 182, 44, 50], z: 2, art: <><path d="M50 188 H70 V200 Q70 212 60 212 Q50 212 50 200 Z" fill="#FFD24A" /><path d="M50 191 Q42 191 43 198 Q45 204 51 204 M70 191 Q78 191 77 198 Q75 204 69 204" fill="none" stroke="#FFD24A" strokeWidth="3" /><rect x="58" y="211" width="4" height="8" fill="#E0B02E" /><rect x="51" y="218" width="18" height="6" fill="#B9803A" /></> },
]

/** 승인된 운동 횟수 → 가진 물건 수와 다음 물건까지 */
export function roomProgress(approved: number) {
  const have = Math.min(Math.floor(approved / ITEM_EVERY), ROOM_ITEMS.length)
  const next = ROOM_ITEMS[have]
  return { have, next, step: next ? approved % ITEM_EVERY : ITEM_EVERY, left: next ? ITEM_EVERY - (approved % ITEM_EVERY) : 0 }
}
