// The demo match: one fixed two-innings game, generated from a seed so it is identical on every run.
import { scoreOf } from './scorer'
import type { Delivery, Score } from './types'

export const TEAMS = ['Mumbai Meteors', 'Chennai Comets'] as const

const PLAYERS = [
  ['A. Rane', 'V. Sethi', 'K. Menon', 'R. Dalvi', 'S. Kohar', 'N. Pillai', 'I. Qureshi', 'D. Bose', 'M. Thakur', 'P. Nair', 'J. Gill'],
  ['T. Iyer', 'H. Reddy', 'G. Varma', 'L. Fernando', 'C. Raju', 'B. Sundar', 'F. Ali', 'O. Joseph', 'U. Shankar', 'Y. Das', 'E. Mathew'],
]

export interface ScriptBall extends Delivery {
  battingTeam: string
  score: Score
}

// Small seeded random number generator (mulberry32).
function rng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function playInnings(innings: 1 | 2, random: () => number, target: number | null): ScriptBall[] {
  const batting = PLAYERS[innings - 1]
  const bowlers = PLAYERS[2 - innings].slice(6) // last five players bowl
  const balls: ScriptBall[] = []
  let striker = 0
  let nonStriker = 1
  let next = 2
  let legal = 0
  let score = scoreOf([], target)

  while (legal < 120 && score.wickets < 10 && (target === null || score.runs < target)) {
    const over = Math.floor(legal / 6) + 1
    const roll = random()
    const extraType = roll < 0.03 ? 'wide' : roll < 0.04 ? 'noball' : null
    const wicket = extraType === null && random() < 0.055
    const r = random()
    const runsBat = extraType === 'wide' || wicket ? 0 : r < 0.33 ? 0 : r < 0.68 ? 1 : r < 0.78 ? 2 : r < 0.79 ? 3 : r < 0.92 ? 4 : 6
    if (extraType === null) legal++
    const delivery: Delivery = {
      innings,
      over,
      ball: legal - (over - 1) * 6,
      legal: extraType === null,
      batter: batting[striker],
      bowler: bowlers[(over - 1) % bowlers.length],
      runsBat,
      extras: extraType ? 1 : 0,
      extraType,
      wicket,
    }
    score = scoreOf([...balls, delivery], target)
    balls.push({ ...delivery, battingTeam: TEAMS[innings - 1], score })

    if (wicket) striker = next++
    else if (runsBat % 2 === 1) [striker, nonStriker] = [nonStriker, striker]
    if (delivery.legal && legal % 6 === 0) [striker, nonStriker] = [nonStriker, striker]
  }
  return balls
}

function playMatch(): ScriptBall[] {
  const random = rng(2026)
  const first = playInnings(1, random, null)
  const second = playInnings(2, random, first[first.length - 1].score.runs + 1)
  return [...first, ...second]
}

export const SCRIPT = playMatch()
