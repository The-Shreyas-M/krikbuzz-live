// One screen: the scoreboard on top, charts and predictions on the left, the feeds on the right.
// On a phone everything under the scoreboard is a tab.
import { useState, type ReactNode } from 'react'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { useMediaQuery } from '@astryxdesign/core/hooks'
import { Tab, TabList } from '@astryxdesign/core/TabList'
import type { Ball } from '../shared/types'
import type { Session } from './api'
import { RunRace, RunsPerOver } from './Charts'
import { Ask, Chat, Leaders, Predict, Summary } from './Panels'
import { Chip, Scoreboard } from './Scoreboard'
import { useLiveMatch } from './useLiveMatch'

// Balls arrive oldest first; group them into overs, newest over first.
function byOver(balls: Ball[]) {
  const overs = new Map<string, Ball[]>()
  for (const b of balls) {
    const key = `${b.innings}-${b.over}`
    overs.set(key, [...(overs.get(key) ?? []), b])
  }
  return [...overs.entries()].reverse()
}

function Commentary({ balls }: { balls: Ball[] }) {
  if (!balls.length) return <EmptyState title="No balls yet" description="The next ball is a few seconds away." isCompact />
  return (
    <>
      {byOver(balls)
        .slice(0, 12)
        .map(([key, overBalls]) => {
          const last = overBalls.at(-1)!
          const runs = overBalls.reduce((sum, b) => sum + b.runsBat + b.extras, 0)
          return (
            <section key={key}>
              <h3>
                <span>
                  Over {last.over}
                  {last.innings === 2 && ', 2nd innings'}
                </span>
                <span className="muted">
                  {runs} {runs === 1 ? 'run' : 'runs'}, {last.score.runs}/{last.score.wickets}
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
    </>
  )
}

interface Props {
  matchId: string
  session: Session | null
  onLogin: () => void
}

export function LiveMatch({ matchId, session, onLogin }: Props) {
  const { balls, messages, status, paused } = useLiveMatch(matchId)
  const isPhone = useMediaQuery('(max-width: 879px)')
  const [chosen, setTab] = useState('feed')
  // the charts tab only exists on phones
  const tab = !isPhone && chosen === 'charts' ? 'feed' : chosen
  const user = { matchId, session, onLogin }
  const latest = balls.at(-1)

  const charts = (
    <>
      <RunsPerOver balls={balls} />
      <RunRace balls={balls} />
    </>
  )
  const predict = latest?.next && <Predict {...user} next={latest.next} />
  const leaders = <Leaders matchId={matchId} refresh={`${latest?.next?.innings}-${latest?.next?.over}`} />

  return (
    <div className="match">
      <div className="top">
        {status === 'reconnecting' && (
          <Banner status="warning" title="Connection lost" description="Showing the last saved score. Reconnecting, and missed balls will be filled in." />
        )}
        {paused && (
          <Banner
            status="info"
            title="Match paused"
            description="It ran for two hours with nobody new watching."
            endContent={<Button label="Resume match" variant="primary" clickAction={() => location.reload()} />}
          />
        )}
        <Scoreboard balls={balls} status={status} />
      </div>

      {!isPhone && (
        <div className="stats">
          {charts}
          {predict}
        </div>
      )}

      <Card padding={0}>
        <div className="feed-card">
          <TabList layout="fill" value={tab} onChange={setTab} size="sm" aria-label="Match sections">
            <Tab value="feed" label={isPhone ? 'Live' : 'Commentary'} />
            {isPhone && <Tab value="charts" label="Charts" />}
            {isPhone && <Tab value="predict" label="Predict" />}
            <Tab value="chat" label="Chat" />
            <Tab value="ask" label="Ask" />
            {!isPhone && <Tab value="predict" label="Leaderboard" />}
          </TabList>
          <div className="panel">
            <div hidden={tab !== 'feed'}>
              {latest && <Summary matchId={matchId} refresh={`${latest.game}-${latest.innings}`} innings={latest.innings} />}
              <Commentary balls={balls} />
            </div>
            {tab === 'charts' && <div className="stats">{charts}</div>}
            {tab === 'predict' && (
              <>
                {isPhone && predict}
                <h2>Top predictors</h2>
                {leaders}
              </>
            )}
            {tab === 'chat' && <Chat {...user} messages={messages} />}
            {/* kept mounted so earlier answers are not lost when switching tabs */}
            <div hidden={tab !== 'ask'}>
              <Ask {...user} />
            </div>
          </div>
        </div>
      </Card>
    </div>
  )
}
