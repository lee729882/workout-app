import { useEffect, useState, type ReactNode } from 'react'
import { IconCalendar, IconGift, IconHome, IconList, IconLogout, IconSliders, IconTicket } from './components/Icons'
import { CheckInPopup, useAutoCheckIn } from './components/Attendance'
import { useStore } from './lib/store'
import Login from './screens/Login'
import Today from './screens/Today'
import Calendar from './screens/Calendar'
import Shop from './screens/Shop'
import Coupons from './screens/Coupons'
import { AdminApprove, AdminPoints, AdminShop } from './screens/Admin'

type Tab = { id: string; label: string; icon: ReactNode; screen: ReactNode; badge?: number }

export default function App() {
  const store = useStore()
  const [tab, setTab] = useState('home')
  // 무료 박스 "지금 열기": 상점으로 가서 바로 열어요
  const [freeTick, setFreeTick] = useState(0)
  const openFree = () => {
    setTab('shop')
    setFreeTick((n) => n + 1)
  }
  const checkIn = useAutoCheckIn()

  // 관리자는 팝업 대신 잠깐 뜨는 알림만
  const [toast, setToast] = useState<string | null>(null)
  const adminCheckIn = store.role === 'admin' ? checkIn.result : null
  useEffect(() => {
    if (!adminCheckIn) return
    setToast(adminCheckIn.both ? '💕 둘 다 출석! 운동러에게 보너스가 들어갔어요' : '출석 완료! 운동러도 들어오면 💕 보너스')
    checkIn.clear()
    const t = window.setTimeout(() => setToast(null), 3000)
    return () => window.clearTimeout(t)
  }, [adminCheckIn, checkIn])

  if (!store.ready) {
    return (
      <div className="app" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <span className="hand" style={{ fontSize: 28 }}>불러오는 중…</span>
      </div>
    )
  }
  if (!store.role) return <div className="app"><Login /></div>

  const pendingReq = store.requests.filter((r) => r.status === 'pending').length
  const pendingCoupon = store.coupons.filter((c) => c.status === 'requested').length

  const tabs: Tab[] =
    store.role === 'user'
      ? [
          { id: 'home', label: '오늘', icon: <IconHome />, screen: <Today onOpenFree={openFree} /> },
          { id: 'cal', label: '캘린더', icon: <IconCalendar />, screen: <Calendar /> },
          { id: 'shop', label: '상점', icon: <IconGift />, screen: <Shop onGoCoupons={() => setTab('coupon')} freeTick={freeTick} /> },
          { id: 'coupon', label: '쿠폰함', icon: <IconTicket />, screen: <Coupons /> },
        ]
      : [
          { id: 'home', label: '홈', icon: <IconHome />, screen: <AdminApprove onGo={setTab} />, badge: pendingReq + pendingCoupon },
          { id: 'cal', label: '캘린더', icon: <IconCalendar />, screen: <Calendar /> },
          { id: 'shop', label: '상점 설정', icon: <IconSliders />, screen: <AdminShop /> },
          { id: 'points', label: '포인트', icon: <IconList />, screen: <AdminPoints /> },
        ]

  const current = tabs.find((t) => t.id === tab) ?? tabs[0]

  return (
    <div className="app">
      {current.screen}
      <nav className="tabs" aria-label="메뉴">
        {tabs.map((t) => (
          <button key={t.id} className="tab" aria-current={t.id === current.id ? 'page' : undefined} onClick={() => setTab(t.id)}>
            {t.icon}
            {t.label}
            {!!t.badge && <span className="badge">{t.badge}</span>}
          </button>
        ))}
        <button
          className="tab"
          onClick={() => {
            store.signOut()
            setTab('home')
          }}
        >
          <IconLogout />
          나가기
        </button>
      </nav>
      {store.role === 'user' && checkIn.result && (
        <CheckInPopup
          result={checkIn.result}
          onClose={checkIn.clear}
          onOpenFree={() => {
            checkIn.clear()
            openFree()
          }}
        />
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
    </div>
  )
}
