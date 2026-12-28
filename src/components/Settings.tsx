import { useStore } from '../lib/store'
import { Face } from './Characters'

/** 홈 오른쪽 위 메뉴: 누구로 들어와 있는지 + 나가기 */
export default function SettingsSheet({ onClose }: { onClose: () => void }) {
  const { role, signOut } = useStore()
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-label="메뉴" onClick={(e) => e.stopPropagation()}>
        <div className="row" style={{ gap: 14 }}>
          <Face who={role ?? 'user'} size={56} />
          <div>
            <h2 className="title" style={{ fontSize: 22 }}>{role === 'admin' ? '신님' : '운동러'}</h2>
            <div className="muted small">지금 이 이름으로 들어와 있어요</div>
          </div>
        </div>
        <button className="btn ghost" onClick={() => signOut()}>나가기</button>
        <button className="btn dark" onClick={onClose}>닫기</button>
      </div>
    </div>
  )
}
