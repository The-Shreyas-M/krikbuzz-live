import { describe, expect, it } from 'vitest'
import { scoreOf } from '../shared/scorer'
import { SCRIPT } from '../shared/script'
import type { Delivery } from '../shared/types'

const ball = (over: Partial<Delivery> = {}): Delivery => ({
  innings: 1, over: 1, ball: 1, legal: true, batter: 'a', bowler: 'b',
  runsBat: 0, extras: 0, extraType: null, wicket: false, ...over,
})

describe('scorer', () => {
  it('does not count wides and no-balls as balls in the over', () => {
    const score = scoreOf([
      ball({ runsBat: 4 }),
      ball({ legal: false, extras: 1, extraType: 'wide' }),
      ball({ legal: false, extras: 1, extraType: 'noball', runsBat: 6 }),
      ball({ wicket: true }),
    ])
    expect(score).toMatchObject({ runs: 12, wickets: 1, overs: '0.2', runRate: 36 })
  })

  it('rolls six legal balls into one over', () => {
    expect(scoreOf(Array.from({ length: 6 }, () => ball({ runsBat: 1 })))).toMatchObject({ overs: '1.0', runRate: 6 })
  })
})

describe('demo match script', () => {
  it('keeps both innings within the rules', () => {
    for (const innings of [1, 2]) {
      const balls = SCRIPT.filter((b) => b.innings === innings)
      const last = balls[balls.length - 1].score
      expect(balls.filter((b) => b.legal).length).toBeLessThanOrEqual(120)
      expect(last.wickets).toBeLessThanOrEqual(10)
      expect(last).toEqual(scoreOf(balls, last.target))
    }
  })
})
