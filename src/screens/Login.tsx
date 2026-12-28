import { useState } from 'react'
import { Face } from '../components/Characters'
import InstallBanner from '../components/InstallBanner'
import { PIN_LENGTH, useStore, type Role } from '../lib/store'

export default function Login() {
  const { signIn, mode } = useStore()
  const [who, setWho] = useState<Role>('user')
  const [pin, setPin] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const ready = pin.length === PIN_LENGTH && !busy

  const enter = async () => {
    setBusy(true)
    setError(null)
    const err = await signIn(who, pin)
    setBusy(false)
    if (err) {
      setError(err)
      setPin('')
    }
  }

  return (
    <main style={{ minHeight: 'calc(100dvh / var(--zoom, 1))', display: 'flex', flexDirection: 'column' }}>
      {/* 우리 사진: 넓은 하늘 자리에 인사말 */}
      <div style={{ position: 'relative', flex: '1 1 380px', minHeight: 320, background: '#6f9df0' }}>
        <img
          src="/images/login-couple.webp"
          alt="둘이 나란히 걷는 겨울 산책 사진"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', objectPosition: '46% 100%' }}
        />
        <h1 className="title" style={{ position: 'absolute', left: 20, top: 'calc(28px + var(--safe-t))', fontSize: 36, lineHeight: 1.2, color: '#0f2350' }}>누가 왔어요?</h1>
      </div>

      <div style={{ padding: '22px 20px calc(20px + var(--safe-b))', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div role="radiogroup" aria-label="누구로 들어갈지 고르기" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
          {([['user', '운동러'], ['admin', '신님']] as [Role, string][]).map(([id, label]) => (
            <button
              key={id}
              role="radio"
              aria-checked={who === id}
              onClick={() => setWho(id)}
              style={{ minHeight: 64, border: 0, borderRadius: 16, padding: '0 12px', display: 'flex', alignItems: 'center', gap: 10, fontSize: 17, fontWeight: 800, background: who === id ? 'var(--green)' : '#fff', color: who === id ? '#fff' : 'var(--ink)', boxShadow: who === id ? 'none' : 'inset 0 0 0 2px var(--line-2)' }}
            >
              <Face who={id} size={42} />
              {label}
            </button>
          ))}
        </div>

        <label className="pin">
          <span style={{ fontSize: 15, fontWeight: 700 }}>비밀번호 {PIN_LENGTH}자리</span>
          <span className="pin-dots" aria-hidden="true">
            {Array.from({ length: PIN_LENGTH }, (_, i) => <i key={i} className={i < pin.length ? 'on' : undefined} />)}
          </span>
          <input
            type="password"
            inputMode="numeric"
            autoComplete="current-password"
            maxLength={PIN_LENGTH}
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, PIN_LENGTH))}
            onKeyDown={(e) => e.key === 'Enter' && ready && enter()}
          />
        </label>
        {error && <p role="alert" style={{ margin: 0, color: 'var(--stamp)', fontSize: 15, fontWeight: 700 }}>{error}</p>}

        <button className="btn" style={{ minHeight: 60 }} disabled={!ready} onClick={enter}>{busy ? '들어가는 중' : '들어가기'}</button>
        {mode === 'local' && <p className="muted small" style={{ margin: 0, textAlign: 'center' }}>임시 모드라 이 기기에만 저장돼요</p>}
        <InstallBanner />
      </div>
    </main>
  )
}
