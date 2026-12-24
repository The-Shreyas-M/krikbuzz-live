import { useState, type ReactNode } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Tab, TabList } from '@astryxdesign/core/TabList'
import type { Ball } from '../shared/types'
import type { Session } from './api'
import { Ask, Chat, Leaders, Predict, Summary } from './Panels'
import { useLiveMatch } from './useLiveMatch'

function outcome(b: Ball) {
  if (b.wicket) return 'W'
  if (b.extraType === 'wide') return `${b.extras}wd`
  if (b.extraType === 'noball') return `${b.runsBat + b.extras}nb`
  return String(b.runsBat + b.extras)
}

function Chip({ ball }: { ball: Ball }) {
  const tone = ball.wicket ? 'wicket' : ball.runsBat >= 4 ? 'boundary' : ''
  return <span className={`chip ${tone}`}>{outcome(ball)}</span>
}

// Balls arrive oldest first; group them into overs, newest over first.
function byOver(balls: Ball[]) {
  const overs = new Map<string, Ball[]>()
  for (const b of balls) {
    const key = `${b.innings}-${b.over}`
    overs.set(key, [...(overs.get(key) ?? []), b])
  }
  return [...overs.entries()].reverse()
}

interface Props {
  matchId: string
  session: Session | null
  onLogin: () => void
  actions?: ReactNode
}

export function LiveMatch({ matchId, session, onLogin, actions }: Props) {
  const { balls, messages, status, paused } = useLiveMatch(matchId)
  const [tab, setTab] = useState('balls')
  const user = { matchId, session, onLogin }
  const latest = balls.at(-1)
  const overs = byOver(balls)

  return (
    <div className="layout">
      <div className="side">
        <Card padding={4}>
          <div className="row">
            <h1>Mumbai Meteors v Chennai Comets</h1>
            <Badge variant={status === 'live' ? 'success' : 'warning'} label={status === 'live' ? 'Live' : `${status}…`} />
          </div>
          {latest ? (
            <div aria-live="polite">
              <p className="muted">
                {latest.battingTeam} batting · innings {latest.innings}
              </p>
              <div className="scoreline">
                <p className="score">
                  {latest.score.runs}/{latest.score.wickets}
                </p>
                <p>
                  {latest.score.overs} overs
                  <br />
                  Run rate {latest.score.runRate.toFixed(2)}
                  {latest.score.target !== null && ` · Target ${latest.score.target}`}
                </p>
              </div>
              <p className="muted">
                {latest.batter} on strike, {latest.bowler} bowling
              </p>
              <div className="this-over" aria-label="This over">
                {overs[0][1].map((b) => (
                  <Chip key={b.seq} ball={b} />
                ))}
              </div>
            </div>
          ) : (
            <div className="loading" aria-label="Loading score">
              <Skeleton width="50%" height={48} />
              <Skeleton width="80%" height={20} />
              <Skeleton width="65%" height={20} />
            </div>
          )}
        </Card>
        {status === 'reconnecting' && (
          <Banner status="warning" title="Connection lost" description="Showing the last saved score. Reconnecting, and missed balls will be filled in." />
        )}
        {paused && (
          <>
            <Banner status="info" title="Match paused" description="It ran for two hours with nobody new watching." />
            <Button label="Resume match" variant="primary" clickAction={() => location.reload()} />
          </>
        )}
        {latest?.next && <Predict {...user} next={latest.next} />}
        {actions}
      </div>

      <Card padding={4}>
        <div className="feed-title">
          {latest && (
            <span className="mini">
              {latest.score.runs}/{latest.score.wickets} ({latest.score.overs})
            </span>
          )}
          <TabList layout="fill" value={tab} onChange={setTab} size="sm" aria-label="Match sections">
            <Tab value="balls" label="Balls" />
            <Tab value="chat" label="Chat" />
            <Tab value="ask" label="Ask" />
            <Tab value="leaders" label="Leaders" />
          </TabList>
        </div>
        {tab === 'chat' && <Chat {...user} messages={messages} />}
        {tab === 'leaders' && <Leaders matchId={matchId} refresh={`${latest?.next?.innings}-${latest?.next?.over}`} />}
        {/* kept mounted so earlier answers are not lost when switching tabs */}
        <div hidden={tab !== 'ask'}>
          <Ask {...user} />
        </div>
        <div hidden={tab !== 'balls'}>
        {latest && <Summary matchId={matchId} refresh={`${latest.game}-${latest.innings}`} />}
        {overs.length === 0 && <p className="muted">No balls yet.</p>}
        {overs.slice(0, 12).map(([key, overBalls]) => {
          const last = overBalls.at(-1)!
          const runs = overBalls.reduce((sum, b) => sum + b.runsBat + b.extras, 0)
          return (
            <section key={key}>
              <h3>
                <span>
                  Over {last.over}
                  {last.innings === 2 && ' · 2nd innings'}
                </span>
                <span className="muted">
                  {runs} {runs === 1 ? 'run' : 'runs'} · {last.score.runs}/{last.score.wickets}
                </span>
              </h3>
              <ol className="feed">
                {[...overBalls].reverse().map((b) => (
                  <li key={b.seq}>
                    <span className="muted">
                      {b.over - 1}.{b.ball}
                    </span>
                    <Chip ball={b} />
                    <span>
                      {b.bowler} to {b.batter}
                      {b.commentary && <span className="commentary">{b.commentary}</span>}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          )
        })}
        </div>
      </Card>
    </div>
  )
}
