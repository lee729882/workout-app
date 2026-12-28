// 로그인: 우리 사진 + 누군지 누르기 → 비밀번호 6자리를 다 치면 바로 들어가요
import { useRef, useState } from 'react'
import { Art } from '../components/Art'
import InstallBanner from '../components/InstallBanner'
import { PIN_LENGTH, useStore, type Role } from '../lib/store'

export default function Login() {
  const { signIn } = useStore()
  const [who, setWho] = useState<Role | null>(null)
  const [pin, setPin] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)

  const choose = (r: Role) => {
    setWho(r)
    setPin('')
    setError(null)
    input.current?.focus()
  }
  const type = async (v: string) => {
    const p = v.replace(/\D/g, '').slice(0, PIN_LENGTH)
    setPin(p)
    setError(null)
    if (p.length < PIN_LENGTH || !who || busy) return
    setBusy(true)
    const err = await signIn(who, p)
    setBusy(false)
    if (err) {
      setError(err)
      setPin('')
      input.current?.focus()
    }
  }

  return (
    <main className="login">
      <div className="login-photo">
        <img src="/images/login-couple.webp" alt="둘이 나란히 걷는 겨울 산책 사진" />
        <svg viewBox="0 0 390 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 22Q46 6 100 18T200 16T300 20T390 14V41H0Z" fill="var(--paper)" /></svg>
        <div className="login-hi">
          <h1 className="title" style={{ fontSize: 38 }}>{error ? '어? 다시!' : who ? '어서 와!' : '누가 왔어요?'}</h1>
          <label className={`pin${error ? ' no' : ''}`} style={{ opacity: who ? 1 : 0 }}>
            {Array.from({ length: PIN_LENGTH }, (_, i) => <i key={i} className={i < pin.length ? 'on' : undefined} />)}
            <input ref={input} type="password" inputMode="numeric" autoComplete="current-password" aria-label={`비밀번호 ${PIN_LENGTH}자리`} maxLength={PIN_LENGTH} value={pin} readOnly={busy} onChange={(e) => type(e.target.value)} />
          </label>
          {error && <p role="alert" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden' }}>{error}</p>}
        </div>
      </div>

      <div role="radiogroup" aria-label="누구로 들어갈지 고르기" className="login-who">
        {([['user', '돼지', who === 'user' ? 'pig-2-n-cheer' : 'pig-2-n-wave'], ['admin', '신님', 'god-cloud']] as [Role, string, string][]).map(([id, label, art]) => (
          <button key={id} role="radio" aria-checked={who === id} onClick={() => choose(id)} style={{ opacity: who && who !== id ? 0.35 : 1 }}>
            <Art name={art} w="100%" className="alive" />
            {label}
          </button>
        ))}
      </div>
      <InstallBanner />
    </main>
  )
}
