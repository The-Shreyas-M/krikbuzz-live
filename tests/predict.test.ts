import { describe, expect, it } from 'vitest'
import { codeAnswer, numbersMatch } from '../shared/facts'
import { bucketOf, endsOver, openOver, pointsFor } from '../shared/predict'
import { SCRIPT } from '../shared/script'
import type { Ball } from '../shared/types'

describe('predictions', () => {
  it('buckets the edge runs', () => {
    expect([5, 6, 10, 11].map(bucketOf)).toEqual(['0-5', '6-10', '6-10', '11+'])
  })

  it('scores exact, adjacent and distant picks', () => {
    expect(pointsFor('6-10', 8)).toBe(10)
    expect(pointsFor('6-10', 12)).toBe(3)
    expect(pointsFor('0-5', 12)).toBe(0)
  })

  it('opens the first over, then the next unstarted one', () => {
    expect(openOver(0)).toEqual({ game: 1, innings: 1, over: 1 })
    expect(openOver(1)).toEqual({ game: 1, innings: 1, over: 2 })
  })

  it('ends an over exactly when the next ball starts another', () => {
    expect(endsOver(5)).toBe(false)
    expect(endsOver(6)).toBe(true)
    for (let i = 1; i < SCRIPT.length; i++) {
      const a = SCRIPT[i - 1]
      const b = SCRIPT[i]
      expect(endsOver(i)).toBe(a.innings !== b.innings || a.over !== b.over)
    }
  })
})

describe('facts', () => {
  it('validates numbers, including number words, against the facts', () => {
    const facts = 'Rane: 10 runs off 10 balls.'
    expect(numbersMatch('Rane scored ten runs.', facts)).toBe(true)
    expect(numbersMatch('Rane scored 99 runs.', facts)).toBe(false)
    expect(numbersMatch('Rane scored forty runs.', facts)).toBe(false)
  })

  it('answers the top scorer and refuses a weather question', () => {
    const balls: Ball[] = SCRIPT.slice(0, 20).map((b, i) => ({
      ...b, type: 'ball', seq: i + 1, game: 1, commentary: null,
      next: { innings: b.innings, over: b.over }, ts: 0,
    }))
    const runs = new Map<string, number>()
    for (const b of balls) runs.set(b.batter, (runs.get(b.batter) ?? 0) + b.runsBat)
    const [name, top] = [...runs].sort((a, b) => b[1] - a[1])[0]
    expect(codeAnswer('who is the top scorer?', balls)).toContain(`${name} is the top scorer with ${top} runs`)
    expect(codeAnswer('what is the weather in Mumbai?', balls)).toBeNull()
  })
})
