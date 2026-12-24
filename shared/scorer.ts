import type { Delivery, Score } from './types'

// Score of one innings, worked out from its deliveries. Pure: same input, same output.
export function scoreOf(deliveries: Delivery[], target: number | null = null): Score {
  let runs = 0
  let wickets = 0
  let legalBalls = 0
  for (const d of deliveries) {
    runs += d.runsBat + d.extras
    if (d.wicket) wickets++
    if (d.legal) legalBalls++ // wides and no-balls never count towards the over
  }
  return {
    runs,
    wickets,
    overs: `${Math.floor(legalBalls / 6)}.${legalBalls % 6}`,
    runRate: legalBalls ? Math.round((runs * 600) / legalBalls) / 100 : 0,
    target,
  }
}
