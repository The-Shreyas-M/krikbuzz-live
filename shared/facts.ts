// Match facts are computed here, in code. The AI only words them, and its numbers are checked.
import { TEAMS } from './script'
import type { Ball } from './types'

export const CANT_ANSWER = "I can't answer that from this match's data."

interface Batter { name: string; runs: number; balls: number; fours: number; sixes: number; outTo: string | null }
interface Bowler { name: string; runs: number; balls: number; wickets: number }

const oversText = (balls: number) => `${Math.floor(balls / 6)}.${balls % 6}`

export function playerStats(balls: Ball[]) {
  const batters = new Map<string, Batter>()
  const bowlers = new Map<string, Bowler>()
  for (const b of balls) {
    const bat = batters.get(b.batter) ?? { name: b.batter, runs: 0, balls: 0, fours: 0, sixes: 0, outTo: null }
    bat.runs += b.runsBat
    if (b.extraType !== 'wide') bat.balls++
    if (b.runsBat === 4) bat.fours++
    if (b.runsBat === 6) bat.sixes++
    if (b.wicket) bat.outTo = b.bowler
    batters.set(b.batter, bat)

    const bowl = bowlers.get(b.bowler) ?? { name: b.bowler, runs: 0, balls: 0, wickets: 0 }
    bowl.runs += b.runsBat + b.extras
    if (b.legal) bowl.balls++
    if (b.wicket) bowl.wickets++
    bowlers.set(b.bowler, bowl)
  }
  return {
    batters: [...batters.values()].sort((a, b) => b.runs - a.runs || a.balls - b.balls),
    bowlers: [...bowlers.values()].sort((a, b) => b.wickets - a.wickets || a.runs - b.runs),
  }
}

// Plain-text fact sheet for the current game. Balls are oldest first.
export function factSheet(balls: Ball[]) {
  const lines = [`Match: ${TEAMS[0]} v ${TEAMS[1]}, 20 overs a side. This match is still in progress.`]
  for (const innings of [1, 2]) {
    const own = balls.filter((b) => b.innings === innings)
    const last = own.at(-1)
    if (!last) continue
    const { score } = last
    lines.push(
      `Innings ${innings}: ${last.battingTeam} ${score.runs} runs for ${score.wickets} wickets after ${score.overs} overs, run rate ${score.runRate}.` +
        (score.target !== null ? ` Target ${score.target}, needs ${Math.max(score.target - score.runs, 0)} more.` : ''),
    )
    const { batters, bowlers } = playerStats(own)
    for (const p of batters)
      lines.push(`Batter ${p.name} (${last.battingTeam}): ${p.runs} runs off ${p.balls} balls, ${p.fours} fours, ${p.sixes} sixes, ${p.outTo ? `out, bowled by ${p.outTo}` : 'not out'}.`)
    for (const p of bowlers)
      lines.push(`Bowler ${p.name}: ${p.wickets} wickets for ${p.runs} runs in ${oversText(p.balls)} overs.`)
  }
  return lines.join('\n')
}

// Three innings highlights, picked by code so they are always true. Takes one innings, oldest ball first.
export function highlights(balls: Ball[]) {
  const { batters, bowlers } = playerStats(balls)
  const overs = new Map<number, number>()
  for (const b of balls) overs.set(b.over, (overs.get(b.over) ?? 0) + b.runsBat + b.extras)
  const [over, runs] = [...overs].sort((a, b) => b[1] - a[1])[0]
  return [
    `Top scorer: ${batters[0].name}, ${batters[0].runs} off ${batters[0].balls} balls`,
    `Best bowler: ${bowlers[0].name}, ${bowlers[0].wickets} for ${bowlers[0].runs}`,
    `Biggest over: over ${over}, ${runs} runs`,
  ]
}

// Where the match stands, with no prediction.
function standing({ innings, battingTeam, score }: Ball) {
  const now = `${battingTeam} are ${score.runs}/${score.wickets} after ${score.overs} overs`
  if (innings === 1 || score.target === null) return `${now}, batting first. There is no winner yet.`
  const [overs, extra] = score.overs.split('.').map(Number)
  const need = score.target - score.runs
  if (need <= 0) return `${battingTeam} have reached the target of ${score.target}.`
  return `${now}. They need ${need} more from ${120 - overs * 6 - extra} balls.`
}

// The most common questions never reach the AI. Returns null if code cannot answer.
export function codeAnswer(question: string, balls: Ball[]): string | null {
  const q = question.toLowerCase()
  const last = balls.at(-1)
  if (!last) return null
  const { batters, bowlers } = playerStats(balls)
  const { score } = last
  if (/top ?scorer|most runs|highest scorer/.test(q))
    return `${batters[0].name} is the top scorer with ${batters[0].runs} runs off ${batters[0].balls} balls.`
  if (/most wickets|best bowler|top wicket/.test(q))
    return bowlers[0].wickets
      ? `${bowlers[0].name} has the most wickets: ${bowlers[0].wickets} for ${bowlers[0].runs} runs.`
      : 'No wickets have fallen yet.'
  if (/^(what('s| is) the )?(current )?score\??$/.test(q.trim()))
    return `${last.battingTeam} are ${score.runs}/${score.wickets} after ${score.overs} overs.`
  if (/best (play|perform)|man of the match/.test(q))
    return `Top scorer: ${batters[0].name}, ${batters[0].runs} off ${batters[0].balls} balls. Best bowler: ${bowlers[0].name}, ${bowlers[0].wickets} for ${bowlers[0].runs}.`
  if (/\bwin+(in+)?g\b|who('s| is) ahead/.test(q)) return standing(last)
  if (/run ?rate/.test(q) && !/required/.test(q)) return `The run rate is ${score.runRate}.`
  return null
}

const WORDS = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen twenty'.split(' ')

function numbersIn(text: string) {
  const digits = text.toLowerCase().replace(new RegExp(`\\b(${WORDS.join('|')})\\b`, 'g'), (w) => String(WORDS.indexOf(w)))
  return (digits.match(/\d+(\.\d+)?/g) ?? []).map(Number)
}

// True only if every number in the answer also appears in the facts.
export function numbersMatch(answer: string, facts: string) {
  // bigger number words are not converted, so an answer using one is rejected outright
  if (/\b(thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred)\b/i.test(answer)) return false
  const allowed = new Set(numbersIn(facts))
  return numbersIn(answer).every((n) => allowed.has(n))
}
