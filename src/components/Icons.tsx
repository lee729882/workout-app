import type { SVGProps } from 'react'

type P = SVGProps<SVGSVGElement> & { size?: number }

const base = ({ size = 22, ...rest }: P) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 2,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  ...rest,
})

export const IconHome = (p: P) => (
  <svg {...base(p)}><path d="M4 11.5Q8 6.5 12 4.5Q16 7 20 11.5V18Q20 20 18 20H6Q4 20 4 18Z" /><path d="M10 20v-4.500Q12 13.500 14 15.500V20" /></svg>
)
export const IconCalendar = (p: P) => (
  <svg {...base(p)}><rect x="4" y="5.5" width="16" height="14.500" rx="3.500" /><path d="M4 10.500H20M8.500 3.500V7M15.500 3.500V7" /></svg>
)
export const IconGift = (p: P) => (
  <svg {...base(p)}><path d="M4.500 10H19.500V18Q19.500 20 17.500 20H6.500Q4.500 20 4.500 18Z" /><path d="M3.500 7.500H20.500V10H3.500ZM12 7.500V20M12 7.500Q7 6 8 4Q10 2.500 12 7.500Q14 2.500 16 4Q17 6 12 7.500" /></svg>
)
export const IconTicket = (p: P) => (
  <svg {...base(p)}><path d="M4 7H20V10a2 2 0 0 0 0 4V17H4V14a2 2 0 0 0 0-4Z" /><path d="M14.500 8.500V15.500" strokeDasharray="1.500 3" /></svg>
)
export const IconCheck = (p: P) => (
  <svg {...base(p)}><path d="M5 12l5 5 9-10" /></svg>
)
export const IconCamera = (p: P) => (
  <svg {...base(p)}><rect x="3" y="7" width="18" height="13" rx="2" /><circle cx="12" cy="13.5" r="3.5" /><path d="M8 7l2-3h4l2 3" /></svg>
)
export const IconPlay = (p: P) => (
  <svg {...base(p)}><path d="M8 5l11 7-11 7z" /></svg>
)
export const IconList = (p: P) => (
  <svg {...base(p)}><path d="M4 6h16M4 12h16M4 18h10" /></svg>
)
export const IconLogout = (p: P) => (
  <svg {...base(p)}><path d="M15 4h4a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-4M10 8l-4 4 4 4M6 12h10" /></svg>
)
export const IconTrash = (p: P) => (
  <svg {...base(p)}><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6" /></svg>
)
export const IconSliders = (p: P) => (
  <svg {...base(p)}><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" /><circle cx="16" cy="6" r="2" /><circle cx="10" cy="12" r="2" /><circle cx="18" cy="18" r="2" /></svg>
)
export const IconClose = (p: P) => (
  <svg {...base(p)}><path d="M6 6l12 12M18 6L6 18" /></svg>
)
export const IconBack = (p: P) => (
  <svg {...base(p)}><path d="M15 5l-7 7 7 7" /></svg>
)
export const IconNext = (p: P) => (
  <svg {...base(p)}><path d="M9 5l7 7-7 7" /></svg>
)
export const IconMenu = (p: P) => (
  <svg {...base(p)}><path d="M5 8.500H19M5 15.500H19" /></svg>
)
export const IconCoin = (p: P) => (
  <svg {...base(p)}><circle cx="12" cy="12" r="8.5" /><path d="M10 16V8h3a2.5 2.5 0 0 1 0 5h-3" /></svg>
)
export const IconInfo = (p: P) => (
  <svg {...base(p)}><circle cx="12" cy="12" r="8.5" /><path d="M12 11.500V16M12 8V8.200" /></svg>
)
