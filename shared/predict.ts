// Over predictions: which over is open, and how many points a pick earns. Pure functions.
import { SCRIPT } from './script'

export const BUCKETS = ['0-5', '6-10', '11+'] as const
export type Bucket = (typeof BUCKETS)[number]

export const bucketOf = (runs: number): Bucket => (runs <= 5 ? '0-5' : runs <= 10 ? '6-10' : '11+')

// 10 for the right bucket, 3 for the one next to it.
export function pointsFor(pick: Bucket, runs: number) {
  const gap = Math.abs(BUCKETS.indexOf(pick) - BUCKETS.indexOf(bucketOf(runs)))
  return gap === 0 ? 10 : gap === 1 ? 3 : 0
}

// Where the ball number `index` (0-based, counted for ever) sits in the looping script.
const placeOf = (index: number) => {
  const { innings, over } = SCRIPT[index % SCRIPT.length]
  return { game: Math.floor(index / SCRIPT.length) + 1, innings, over }
}

// The next over that has not started, after `bowled` balls. Only this one can be predicted.
export function openOver(bowled: number) {
  let index = bowled
  if (bowled > 0) {
    const last = placeOf(bowled - 1)
    const same = (p: typeof last) => p.game === last.game && p.innings === last.innings && p.over === last.over
    while (same(placeOf(index))) index++
  }
  return placeOf(index)
}

// True when ball number `bowled` (1-based) was the last one of its over.
export function endsOver(bowled: number) {
  const a = placeOf(bowled - 1)
  const b = placeOf(bowled)
  return a.game !== b.game || a.innings !== b.innings || a.over !== b.over
}
