import { useState, type FormEvent } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { TextInput } from '@astryxdesign/core/TextInput'
import { post, type Session } from './api'

export function AuthForm({ onLogin }: { onLogin: (s: Session) => void }) {
  const [isSignup, setSignup] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  function submit(event: FormEvent) {
    event.preventDefault()
    send(isSignup ? 'signup' : 'login', { email, password, name })
  }

  async function send(action: 'login' | 'signup', body: object) {
    setError('')
    setBusy(true)
    try {
      onLogin(await post<Session>(`/api/auth/${action}`, body))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
      <form onSubmit={submit}>
        {isSignup && <TextInput label="Name" value={name} onChange={setName} />}
        <TextInput label="Email" type="email" value={email} onChange={setEmail} />
        <TextInput label="Password" type="password" value={password} onChange={setPassword} />
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <div className="row">
          <Button type="submit" variant="primary" label={isSignup ? 'Sign up' : 'Log in'} isLoading={busy} />
          <Button variant="ghost" label={isSignup ? 'I have an account' : 'Create account'} onClick={() => setSignup(!isSignup)} />
        </div>
        {/* Public demo account (also in the README), so a visitor can try everything in one tap. */}
        <Button label="Try as demo fan" isDisabled={busy} onClick={() => send('login', { email: 'fan@krikbuzz.test', password: 'fanpass123' })} />
      </form>
  )
}
