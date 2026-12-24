import { describe, expect, it } from 'vitest'
import { codeAnswer, highlights } from '../shared/facts'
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

describe('codeAnswer', () => {
  const at = (innings: 1 | 2, target: number | null) =>
    [{ ...ball(1, 4), innings, battingTeam: 'Meteors', score: { runs: 100, wickets: 2, overs: '10.1', runRate: 9.8, target } }] as Ball[]

  it('says where the match stands without predicting', () => {
    expect(codeAnswer('Which team is winninng', at(1, null))).toContain('no winner yet')
    expect(codeAnswer('who is winning?', at(2, 190))).toContain('need 90 more from 59 balls')
    expect(codeAnswer('who will win', at(2, 190))).toBeNull()
  })

  it('answers "best player" from the data', () => {
    expect(codeAnswer("who's the best playa", at(1, null))).toContain('Top scorer: A Rao')
  })
})
