import { useState } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { post, type Session } from './api'
import { AuthPanel } from './AuthPanel'
import { LiveMatch } from './LiveMatch'

const MATCH = 'demo'

export function App() {
  const [session, setSession] = useState<Session | null>(() => JSON.parse(localStorage.getItem('session') ?? 'null'))

  function save(next: Session | null) {
    setSession(next)
    if (next) localStorage.setItem('session', JSON.stringify(next))
    else localStorage.removeItem('session')
  }

  return (
    <main>
      <header className="row">
        <div>
          <h1>Krikbuzz Live</h1>
          <p className="muted">Mumbai Meteors v Chennai Comets · simulated T20</p>
        </div>
        {session && (
          <div className="row">
            <span>{session.user.name}</span>
            <Button variant="secondary" label="Log out" onClick={() => save(null)} />
          </div>
        )}
      </header>

      {session?.user.role === 'admin' && (
        <Button label="Bowl next ball (admin)" clickAction={async () => void (await post(`/api/matches/${MATCH}/simulate`, {}, session.token).catch(() => save(null)))} />
      )}
      <LiveMatch matchId={MATCH} />
      {!session && <AuthPanel onLogin={save} />}
    </main>
  )
}
