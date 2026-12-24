// The scoreboard: score, who is batting and bowling, the chase, and this over.
import { ProgressBar } from '@astryxdesign/core/ProgressBar'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { StatusDot } from '@astryxdesign/core/StatusDot'
import { playerStats } from '../shared/facts'
import type { Ball } from '../shared/types'
import { Ground } from './Ground'
import type { Status } from './useLiveMatch'

function outcome(b: Ball) {
  if (b.wicket) return 'W'
  if (b.extraType === 'wide') return `${b.extras}wd`
  if (b.extraType === 'noball') return `${b.runsBat + b.extras}nb`
  return String(b.runsBat + b.extras)
}

export function Chip({ ball }: { ball: Ball }) {
  const tone = ball.wicket ? 'wicket' : ball.runsBat === 6 ? 'six' : ball.runsBat === 4 ? 'four' : ''
  return <span className={`chip ${tone}`}>{outcome(ball)}</span>
}

// Balls are the current game, oldest first.
export function Scoreboard({ balls, status }: { balls: Ball[]; status: Status }) {
  const latest = balls.at(-1)
  if (!latest)
    return (
      <section className="board" aria-label="Loading score">
        <Skeleton width="40%" height={56} />
        <Skeleton width="70%" height={20} />
      </section>
    )

  const { score, battingTeam } = latest
  const innings = balls.filter((b) => b.innings === latest.innings)
  const stats = playerStats(innings)
  const batter = stats.batters.find((p) => p.name === latest.batter)!
  const bowler = stats.bowlers.find((p) => p.name === latest.bowler)!
  const first = latest.innings === 2 ? balls.filter((b) => b.innings === 1).at(-1) : undefined
  const [overs, extra] = score.overs.split('.').map(Number)
  const left = 120 - overs * 6 - extra
  const need = score.target === null ? 0 : Math.max(score.target - score.runs, 0)

  return (
    <section className="board" aria-label="Scoreboard">
      <div className="board-score">
        <p className="team">
          <StatusDot variant={status === 'live' ? 'success' : 'warning'} label={status === 'live' ? 'Live' : status} isPulsing={status === 'live'} />
          {battingTeam}
        </p>
        <p className="score" aria-live="polite">
          {score.runs}/{score.wickets}
          <span> {score.overs} overs</span>
        </p>
        <p className="faint">{first ? `${first.battingTeam} made ${first.score.runs}/${first.score.wickets}` : 'First innings'}</p>
      </div>

      <dl className="board-players">
        <div>
          <dt>Batting</dt>
          <dd>
            {batter.name}
            <b>
              {batter.runs} <span>({batter.balls})</span>
            </b>
          </dd>
        </div>
        <div>
          <dt>Bowling</dt>
          <dd>
            {bowler.name}
            <b>
              {bowler.wickets}/{bowler.runs}
            </b>
          </dd>
        </div>
      </dl>

      <div className="board-chase">
        {score.target === null ? (
          <p>
            Run rate <b>{score.runRate.toFixed(2)}</b>
          </p>
        ) : (
          <>
            <p>
              Need <b>{need}</b> from <b>{left}</b> balls
            </p>
            <ProgressBar label={`${score.runs} of ${score.target} runs`} isLabelHidden value={Math.min(score.runs, score.target)} max={score.target} />
            <p className="faint">
              Target {score.target}, run rate {score.runRate.toFixed(2)}
            </p>
          </>
        )}
        <div className="this-over" aria-label="This over">
          {innings
            .filter((b) => b.over === latest.over)
            .map((b) => (
              <Chip key={b.seq} ball={b} />
            ))}
        </div>
      </div>

      <Ground key={latest.seq} ball={latest} />
    </section>
  )
}
