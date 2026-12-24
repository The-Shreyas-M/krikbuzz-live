import { Badge } from '@astryxdesign/core/Badge'
import { Card } from '@astryxdesign/core/Card'
import type { Ball } from '../shared/types'
import { useLiveMatch } from './useLiveMatch'

function outcome(b: Ball) {
  if (b.wicket) return 'W'
  if (b.extraType === 'wide') return `${b.extras}wd`
  if (b.extraType === 'noball') return `${b.runsBat + b.extras}nb`
  return String(b.runsBat + b.extras)
}

export function LiveMatch({ matchId }: { matchId: string }) {
  const { balls, status } = useLiveMatch(matchId)
  const latest = balls.at(-1)

  return (
    <>
      <Card padding={4}>
        <div className="row">
          <h2>{latest ? latest.battingTeam : 'Waiting for the first ball'}</h2>
          <Badge variant={status === 'live' ? 'success' : 'warning'} label={status === 'live' ? 'Live' : `${status}…`} />
        </div>
        {latest ? (
          <div aria-live="polite">
            <p className="score">
              {latest.score.runs}/{latest.score.wickets}
            </p>
            <p>
              Overs {latest.score.overs} · Run rate {latest.score.runRate.toFixed(2)}
              {latest.score.target !== null && ` · Target ${latest.score.target}`}
            </p>
            <p className="muted">
              {latest.batter} batting, {latest.bowler} bowling
            </p>
          </div>
        ) : (
          <p className="muted">The score appears here as soon as the feed connects.</p>
        )}
      </Card>

      <Card padding={4}>
        <h2>Ball by ball</h2>
        {balls.length === 0 && <p className="muted">No balls yet.</p>}
        <ol className="feed">
          {balls
            .slice(-60)
            .reverse()
            .map((b) => (
              <li key={b.seq}>
                <span className="over">
                  {b.innings === 2 && '2nd · '}
                  {b.over - 1}.{b.ball}
                </span>
                <span className={b.wicket ? 'chip wicket' : b.runsBat >= 4 ? 'chip boundary' : 'chip'}>{outcome(b)}</span>
                <span>
                  {b.bowler} to {b.batter}
                  {b.commentary && <span className="muted"> · {b.commentary}</span>}
                </span>
              </li>
            ))}
        </ol>
      </Card>
    </>
  )
}
