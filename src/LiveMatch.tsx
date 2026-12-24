import type { ReactNode } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Banner } from '@astryxdesign/core/Banner'
import { Card } from '@astryxdesign/core/Card'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import type { Ball } from '../shared/types'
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

export function LiveMatch({ matchId, actions }: { matchId: string; actions?: ReactNode }) {
  const { balls, status } = useLiveMatch(matchId)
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
          <Banner status="warning" title="Connection lost" description="Reconnecting. Missed balls will be filled in." />
        )}
        {actions}
      </div>

      <Card padding={4}>
        <h2 className="feed-title">
          Ball by ball
          {latest && (
            <span className="mini">
              {latest.score.runs}/{latest.score.wickets} ({latest.score.overs})
            </span>
          )}
        </h2>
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
                      {b.commentary && <span className="muted"> · {b.commentary}</span>}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          )
        })}
      </Card>
    </div>
  )
}
