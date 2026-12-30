import { LogIn } from 'lucide-react'
import { useState } from 'react'
import { fetchLeague, login, toAuth } from '../../lib/api'
import { Logo } from '../ui'

export default function Login({ onLogin }) {
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [shown, setShown] = useState(false)

  async function submit(e) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const auth = toAuth(form.get('id'), form.get('password'))
    setBusy(true)
    setError('')
    try {
      await login(auth)
      return onLogin(auth, await fetchLeague())
    } catch (e) {
      setError(e.message)
    }
    setBusy(false)
  }

  return (
    <main className="loginstage">
      <div className="loginart" aria-hidden="true" />
      <form className="login" onSubmit={submit}>
        <div className="loginhead">
          <Logo size={40} />
          <h1>관리자 로그인</h1>
        </div>
        <label className="field">
          아이디
          <input name="id" autoComplete="username" autoCapitalize="none" required autoFocus />
        </label>
        <label className="field">
          비밀번호
          <input
            name="password"
            type={shown ? 'text' : 'password'}
            autoComplete="current-password"
            autoCapitalize="none"
            required
          />
        </label>
        <label className="check">
          <input type="checkbox" checked={shown} onChange={() => setShown(!shown)} />
          비밀번호 표시
        </label>
        <p className="notice err" role="alert">
          {error}
        </p>
        <button className="btn primary" disabled={busy}>
          <LogIn /> {busy ? '확인 중' : '로그인'}
        </button>
        <a href="../">랭킹보드로 돌아가기</a>
      </form>
    </main>
  )
}
