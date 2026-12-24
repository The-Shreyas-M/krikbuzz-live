// Predict, chat, ask and leaderboard. Reading is public; sending needs a login.
import { useEffect, useState, type FormEvent } from 'react'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Collapsible } from '@astryxdesign/core/Collapsible'
import { TextInput } from '@astryxdesign/core/TextInput'
import { BUCKETS } from '../shared/predict'
import type { Ball, ChatMessage, InningsSummary, Leader } from '../shared/types'
import { post, type Session } from './api'

interface Props {
  matchId: string
  session: Session | null
  onLogin: () => void
}

const api = (matchId: string, path: string) => `/api/matches/${matchId}/${path}`

export function Predict({ matchId, session, onLogin, next }: Props & { next: Ball['next'] }) {
  const key = `${next.innings}-${next.over}`
  const [sent, setSent] = useState<{ key: string; text: string } | null>(null)

  async function pick(bucket: string) {
    if (!session) return onLogin()
    try {
      await post(api(matchId, 'predictions'), { ...next, bucket }, session.token)
      setSent({ key, text: `You picked ${bucket} runs. Locked in.` })
    } catch (error) {
      setSent({ key, text: (error as Error).message })
    }
  }

  return (
    <Card padding={4}>
      <h2>
        Runs in over {next.over}?
        {next.innings === 2 && ' (2nd innings)'}
      </h2>
      <div className="buckets" role="group" aria-label="Runs in the over">
        {BUCKETS.map((bucket) => (
          <Button key={bucket} label={bucket} clickAction={() => pick(bucket)} />
        ))}
      </div>
      <p className="muted" role="status">
        {sent?.key === key ? sent.text : '10 points if right, 3 if next door. Locks when the over starts.'}
      </p>
    </Card>
  )
}

// A one-line input with a send button, shared by chat and ask.
function SendForm({ label, button, onSend }: { label: string; button: string; onSend: (text: string) => Promise<void> }) {
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [isBusy, setBusy] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (!text.trim() || isBusy) return
    setBusy(true)
    setError('')
    try {
      await onSend(text.trim())
      setText('')
    } catch (e) {
      setError((e as Error).message)
    }
    setBusy(false)
  }

  return (
    <form onSubmit={submit}>
      <div className="send">
        <TextInput label={label} isLabelHidden placeholder={label} value={text} onChange={setText} />
        <Button type="submit" variant="primary" label={button} isLoading={isBusy} />
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
    </form>
  )
}

export function Chat({ matchId, session, onLogin, messages }: Props & { messages: ChatMessage[] }) {
  return (
    <>
      {session ? (
        <SendForm label="Say something" button="Send" onSend={async (text) => void (await post(api(matchId, 'chat'), { text }, session.token))} />
      ) : (
        <p>
          <Button label="Log in to chat" onClick={onLogin} />
        </p>
      )}
      {messages.length === 0 && <p className="muted">No messages yet. Start the conversation.</p>}
      <ul className="list" aria-live="polite">
        {[...messages].reverse().map((m) => (
          <li key={m.id}>
            <strong>{m.name}</strong> {m.text}
          </li>
        ))}
      </ul>
    </>
  )
}

export function Ask({ matchId, session, onLogin }: Props) {
  const [answers, setAnswers] = useState<{ question: string; answer: string }[]>([])

  async function send(question: string) {
    const { answer } = await post<{ answer: string }>(api(matchId, 'ask'), { question }, session!.token)
    setAnswers((old) => [{ question, answer }, ...old])
  }

  if (!session)
    return (
      <p>
        <Button label="Log in to ask" onClick={onLogin} />
      </p>
    )
  return (
    <>
      <SendForm label="Ask the match" button="Ask" onSend={send} />
      {answers.length === 0 && <p className="muted">Try "Who is the top scorer?" Answers come only from this match's data.</p>}
      <ul className="list" aria-live="polite">
        {answers.map((a, i) => (
          <li key={answers.length - i}>
            <strong>{a.question}</strong>
            <br />
            {a.answer}
          </li>
        ))}
      </ul>
    </>
  )
}

// Shows the last finished innings. Stays empty until there is one.
export function Summary({ matchId, refresh, innings }: { matchId: string; refresh: string; innings: number }) {
  const [summary, setSummary] = useState<InningsSummary | null>(null)

  useEffect(() => {
    fetch(api(matchId, 'summary'))
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((data: { summary: InningsSummary | null }) => setSummary(data.summary))
      .catch(() => {}) // extra content: the live feed works without it
  }, [matchId, refresh]) // reload when the innings changes

  if (!summary) return null
  // A finished innings numbered at or above the one being played belongs to the previous match.
  const when = summary.innings >= innings ? 'Last match, innings' : 'Innings'
  return (
    <section className="summary" aria-label="Innings summary">
      <Collapsible trigger={`${when} ${summary.innings} summary: ${summary.team}`} defaultIsOpen={false}>
        <p>{summary.text}</p>
        <ul>
          {summary.highlights.map((h) => (
            <li key={h}>{h}</li>
          ))}
        </ul>
      </Collapsible>
    </section>
  )
}

export function Leaders({ matchId, refresh }: { matchId: string; refresh: string }) {
  const [leaders, setLeaders] = useState<Leader[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    fetch(api(matchId, 'leaderboard'))
      .then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
      .then((data: { leaderboard: Leader[] }) => {
        setLeaders(data.leaderboard)
        setFailed(false)
      })
      .catch(() => setFailed(true))
  }, [matchId, refresh]) // reload when a new over opens

  if (failed) return <p className="error">Could not load the leaderboard. It retries next over.</p>
  if (!leaders) return <p className="muted">Loading…</p>
  if (!leaders.length) return <p className="muted">No points yet. Predict an over to get on the board.</p>
  return (
    <ol className="list">
      {leaders.map((l, i) => (
        <li key={i} className="row">
          <span>
            {i + 1}. {l.name}
          </span>
          <strong>{l.points} pts</strong>
        </li>
      ))}
    </ol>
  )
}
