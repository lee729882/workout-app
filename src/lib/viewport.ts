// 안드로이드 크롬에서 '데스크톱 사이트'가 켜져 있으면, 크롬이 휴대폰 화면을 PC처럼
// 약 980px 너비로 그려요. 그러면 앱이 가운데에 작게 쪼그라들어 보여요.
// 그 상태를 알아채서 앱 전체를 휴대폰 너비에 맞게 키워요. (꺼져 있으면 아무것도 안 해요)

let zoom = 1
const listeners = new Set<() => void>()

/** 지금 데스크톱 사이트 모드라서 크기를 맞추고 있는지 */
export const desktopModeZoom = () => zoom

function measure() {
  const root = document.documentElement
  root.style.removeProperty('zoom')
  root.style.removeProperty('--zoom')
  // 손가락으로만 쓰는 기기(휴대폰)일 때만. 터치 노트북은 마우스·터치패드가 있어서 빠져요.
  const touchOnly = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches
  const vw = root.clientWidth
  // 실제로 눈에 보이는 화면 너비 (크롬이 screen.width 까지 속이면 확대 배율로 계산)
  const seen = screen.width < vw / 1.4 ? screen.width : vw * (window.visualViewport?.scale ?? 1)
  const next = touchOnly && seen > 0 && seen <= 600 && vw >= seen * 1.4 ? vw / seen : 1
  if (next !== 1) {
    root.style.setProperty('zoom', next.toFixed(3))
    // 확대하면 100dvh 같은 화면 높이 단위도 같이 커져서, CSS 에서 이 값으로 나눠요
    root.style.setProperty('--zoom', next.toFixed(3))
  }
  if (next !== zoom) {
    zoom = next
    listeners.forEach((f) => f())
  }
}

export function fitDesktopMode() {
  measure()
  let t: number | undefined
  window.addEventListener('resize', () => {
    window.clearTimeout(t)
    t = window.setTimeout(measure, 150)
  })
}

export function onDesktopModeChange(f: () => void) {
  listeners.add(f)
  return () => {
    listeners.delete(f)
  }
}
