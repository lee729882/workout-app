// 우리 방: 운동이 승인될 때마다 물건이 하나씩 채워져요.
import { ITEM_EVERY, ROOM_ITEMS, roomProgress, type RoomItem } from '../data/room'
import { eulga } from '../lib/text'
import { useStore } from '../lib/store'
import { Floor, GodBody, PigBody, type Pose } from './Characters'
import Page from './Page'

/** 방 그림. 가진 물건은 색으로, 다음 물건은 점선으로 */
export function RoomScene({ approved, pose = 'stand' }: { approved: number; pose?: Pose }) {
  const { have, next } = roomProgress(approved)
  const items = ROOM_ITEMS.slice(0, have).sort((a, b) => a.z - b.z)
  const back = items.filter((i) => i.z < 9)
  const front = items.filter((i) => i.z >= 9)
  return (
    <svg viewBox="0 44 390 408" role="img" aria-label={`돼지와 신이 같이 사는 방. 물건 ${have}개`} style={{ display: 'block', width: '100%', height: 'auto' }}>
      <rect width="390" height="452" fill="var(--green)" />
      <Floor y={336} h={116} />
      <rect x="34" y="112" width="112" height="112" fill="#F4F6F5" /><rect x="42" y="120" width="96" height="96" fill="#1B2C4F" />
      <circle cx="112" cy="146" r="13" fill="#FFE9A8" /><path d="M42 196 L70 172 L92 192 L112 178 L138 200 V216 H42 Z" fill="#E8EEF2" />
      <g fill="#fff"><circle cx="58" cy="138" r="2" /><circle cx="76" cy="154" r="2" /><circle cx="64" cy="164" r="2" /><circle cx="128" cy="170" r="2" /></g>
      <path d="M90 120 V216 M42 168 H138" stroke="#F4F6F5" strokeWidth="5" /><rect x="28" y="222" width="124" height="7" fill="#F4F6F5" />
      {back.map((i) => <g key={i.id}>{i.art}</g>)}
      {next && <g className="ghost-item">{next.art}</g>}
      <PigBody x={76} y={254} pose={pose} />
      <GodBody x={200} y={254} />
      {front.map((i) => <g key={i.id}>{i.art}</g>)}
    </svg>
  )
}

function ItemArt({ item, locked }: { item: RoomItem; locked: boolean }) {
  const [x, y, w, h] = item.box
  return (
    <svg viewBox={`${x} ${y} ${w} ${h}`} width="72" height="56" aria-hidden="true" style={{ display: 'block' }}>
      <g className={locked ? 'ghost-item dark' : undefined}>{item.art}</g>
    </svg>
  )
}

/** 모은 물건 보기 */
export function RoomPage({ onClose }: { onClose: () => void }) {
  const { requests } = useStore()
  const approved = requests.filter((r) => r.status === 'approved').length
  const { have, next, step, left } = roomProgress(approved)
  return (
    <Page label="우리 방" light onClose={onClose}>
      <RoomScene approved={approved} pose="cheer" />
      <div style={{ padding: '22px 20px 18px', display: 'flex', flexDirection: 'column', gap: 12 }}>
        <h1 className="title">{next ? <>운동 {left}번 더 하면<br />{next.name}{eulga(next.name)} 생겨요</> : '방을 다 채웠어요!'}</h1>
        {next && (
          <div aria-hidden="true" style={{ display: 'grid', gridTemplateColumns: `repeat(${ITEM_EVERY}, minmax(0, 1fr))`, gap: 5 }}>
            {Array.from({ length: ITEM_EVERY }, (_, i) => <span key={i} style={{ height: 10, background: i < step ? 'var(--main)' : 'var(--line)' }} />)}
          </div>
        )}
        <p className="muted" style={{ margin: 0, fontSize: 15 }}>승인된 운동 {ITEM_EVERY}번마다 물건이 하나씩 늘어요. 지금까지 {approved}번 했어요.</p>
      </div>
      <div className="grid-3">
        {ROOM_ITEMS.map((item, i) => (
          <div key={item.id}>
            <ItemArt item={item} locked={i >= have} />
            <span style={{ fontSize: 14, fontWeight: 700, color: i < have ? 'var(--ink)' : 'var(--muted)' }}>{item.name}</span>
          </div>
        ))}
      </div>
    </Page>
  )
}
