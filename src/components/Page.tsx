import { useEffect, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { IconBack } from './Icons'

/** 화면 전체를 덮는 페이지 (뒤로 버튼 포함). light = 어두운 배경 위라 흰 화살표 */
export default function Page({ label, light = false, onClose, children }: { label: string; light?: boolean; onClose: () => void; children: ReactNode }) {
  // 뒤 화면이 같이 스크롤되지 않게
  useEffect(() => {
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [])
  // 부모 칸의 모양에 영향받지 않게 body 바로 아래에 띄워요
  return createPortal(
    <div className="page-bg" role="dialog" aria-modal="true" aria-label={label}>
      <div className="page">
        <button className="page-back" aria-label="뒤로" onClick={onClose} style={{ color: light ? '#fff' : 'var(--ink)' }}><IconBack size={26} /></button>
        {children}
      </div>
    </div>,
    document.body,
  )
}
