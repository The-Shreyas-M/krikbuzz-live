import { useState } from 'react'
import { AppShell } from '@astryxdesign/core/AppShell'
import { Button } from '@astryxdesign/core/Button'
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog'
import { TopNav, TopNavHeading } from '@astryxdesign/core/TopNav'
import { post, type Session } from './api'
import { AuthForm } from './AuthForm'
import { LiveMatch } from './LiveMatch'

const MATCH = 'demo'

export function App() {
  const [session, setSession] = useState<Session | null>(() => JSON.parse(localStorage.getItem('session') ?? 'null'))
  const [isLoginOpen, setLoginOpen] = useState(false)

  function save(next: Session | null) {
    setSession(next)
    setLoginOpen(false)
    if (next) localStorage.setItem('session', JSON.stringify(next))
    else localStorage.removeItem('session')
  }

  const admin = session?.user.role === 'admin' && (
    <Button
      label="Next ball"
      clickAction={async () => void (await post(`/api/matches/${MATCH}/simulate`, {}, session.token).catch(() => save(null)))}
    />
  )

  const account = session ? (
    <div className="account">
      {admin}
      <span className="name">{session.user.name}</span>
      <Button variant="secondary" label="Log out" onClick={() => save(null)} />
    </div>
  ) : (
    <Button variant="primary" label="Log in" onClick={() => setLoginOpen(true)} />
  )

  return (
    <AppShell
      height="fill"
      mobileNav={false}
      contentPadding={3}
      topNav={<TopNav label="Main" heading={<TopNavHeading logo={<img src="/bat-ball.svg" alt="" width="28" height="28" />} heading="Krikbuzz Live" />} endContent={account} />}
    >
      <LiveMatch matchId={MATCH} session={session} onLogin={() => setLoginOpen(true)} />
      <Dialog isOpen={isLoginOpen} onOpenChange={setLoginOpen} purpose="form" width="min(420px, 100vw - 32px)">
        <DialogHeader title="Your account" onOpenChange={setLoginOpen} />
        <AuthForm onLogin={save} />
      </Dialog>
    </AppShell>
  )
}
