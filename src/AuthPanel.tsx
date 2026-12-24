import { useState, type FormEvent } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { TextInput } from '@astryxdesign/core/TextInput'
import { post, type Session } from './api'

export function AuthPanel({ onLogin }: { onLogin: (s: Session) => void }) {
  const [isSignup, setSignup] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setBusy(true)
    try {
      onLogin(await post<Session>(`/api/auth/${isSignup ? 'signup' : 'login'}`, { email, password, name }))
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Card padding={4}>
      <h2>{isSignup ? 'Create a fan account' : 'Log in'}</h2>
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
      </form>
    </Card>
  )
}
