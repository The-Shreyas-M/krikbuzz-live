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

  const account = session ? (
    <div className="account">
      <span className="name">{session.user.name}</span>
      <Button variant="secondary" label="Log out" onClick={() => save(null)} />
    </div>
  ) : (
    <Button variant="primary" label="Log in" onClick={() => setLoginOpen(true)} />
  )

  const admin = session?.user.role === 'admin' && (
    <Button
      label="Bowl next ball (admin)"
      clickAction={async () => void (await post(`/api/matches/${MATCH}/simulate`, {}, session.token).catch(() => save(null)))}
    />
  )

  return (
    <AppShell
      height="auto"
      mobileNav={false}
      contentPadding={4}
      topNav={<TopNav label="Main" heading={<TopNavHeading heading="Krikbuzz Live" />} endContent={account} />}
    >
      <LiveMatch matchId={MATCH} session={session} onLogin={() => setLoginOpen(true)} actions={admin} />
      <Dialog isOpen={isLoginOpen} onOpenChange={setLoginOpen} purpose="form" width="min(420px, 100vw - 32px)">
        <DialogHeader title="Your account" onOpenChange={setLoginOpen} />
        <AuthForm onLogin={save} />
      </Dialog>
    </AppShell>
  )
}
