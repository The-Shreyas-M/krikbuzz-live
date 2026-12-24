import { describe, expect, it } from 'vitest'
import { highlights } from '../shared/facts'
import type { Ball } from '../shared/types'

// Only the fields highlights() reads matter here.
const ball = (over: number, runsBat: number, wicket = false) =>
  ({ over, runsBat, extras: 0, extraType: null, wicket, legal: true, batter: 'A Rao', bowler: 'B Khan' }) as Ball

describe('highlights', () => {
  it('names the top scorer, best bowler and biggest over', () => {
    expect(highlights([ball(1, 1), ball(1, 0, true), ball(2, 6), ball(2, 4)])).toEqual([
      'Top scorer: A Rao, 11 off 4 balls',
      'Best bowler: B Khan, 1 for 11',
      'Biggest over: over 2, 10 runs',
    ])
  })
})
