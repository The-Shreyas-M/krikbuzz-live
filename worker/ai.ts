// Every Workers AI call. Each one has a fallback, so the app keeps working if the AI is down.
import { CANT_ANSWER, numbersMatch } from '../shared/facts'
import type { Ball } from '../shared/types'
import type { Env } from './env'

const MODEL = '@cf/meta/llama-4-scout-17b-16e-instruct'
const TIMEOUT_MS = 5000

// Returns the model's text, or null on any error, timeout or used-up free quota.
async function ask(env: Env, system: string, user: string, maxTokens: number, timeoutMs = TIMEOUT_MS): Promise<string | null> {
  try {
    const call = env.AI.run(MODEL, {
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
      max_tokens: maxTokens,
      temperature: 0.2,
    }) as Promise<{ response?: string }>
    const timeout = new Promise<never>((_, reject) => setTimeout(() => reject(new Error('AI timeout')), timeoutMs))
    const { response } = await Promise.race([call, timeout])
    return response?.trim() || null
  } catch (error) {
    console.warn('Workers AI failed:', error)
    return null
  }
}

const BAD_WORDS = /\b(fuck\w*|shit\w*|bitch\w*|bastard|asshole|cunt|slut|whore|retard\w*|chutiya|madarchod|bhenchod|bhosdi\w*|gandu)\b/i

export async function isAbusive(env: Env, text: string, useAi: boolean) {
  if (BAD_WORDS.test(text)) return true // the word filter always runs, even with no AI
  if (!useAi) return false
  const verdict = await ask(
    env,
    'You moderate a cricket fan chat. Reply with one word. BLOCK for insults, abuse, slurs, harassment, threats or sexual content aimed at a person or group, in English or Hinglish. ALLOW for everything else, including cricket talk like "smashed him" or "that killed the chase".',
    text,
    5,
    1500, // chat must feel instant; if the AI is slow, the word filter above has already run
  )
  return verdict?.toUpperCase().startsWith('BLOCK') ?? false
}

function resultOf(b: Ball) {
  if (b.wicket) return 'WICKET, the batter is out'
  if (b.extraType === 'wide') return 'wide ball'
  if (b.extraType === 'noball') return 'no-ball'
  if (b.runsBat === 6) return 'SIX, 6 runs'
  if (b.runsBat === 4) return 'FOUR, 4 runs'
  if (b.runsBat === 0) return 'dot ball, no run'
  return `${b.runsBat} run${b.runsBat > 1 ? 's' : ''}`
}

export const plainLine = (b: Ball) => `${b.bowler} to ${b.batter}: ${resultOf(b)}.`

// Things the ball data never says (shot direction, type of delivery, maidens), so a line must not either.
const INVENTED = /\b(leg side|off side|on side|covers?|mid-?wicket|mid-?on|mid-?off|square|third man|long[- ](on|off)|fine leg|maiden|yorker|bouncer|full toss|googly|catch|stumped|lbw)\b/i

// One line from the ball data only. An unsupported line is swapped for the plain one (and cached, so it is
// not asked for again). Returns null only if the AI itself failed.
export async function commentaryLine(env: Env, b: Ball) {
  const facts = `Bowler: ${b.bowler}. Batter: ${b.batter}. Result: ${resultOf(b)}.`
  const line = await ask(
    env,
    'You are a cricket commentator. Write ONE lively sentence, under 18 words, about this delivery. Use only the facts given and spell the names exactly as given. Never describe where the ball went, the kind of delivery, fielders, maidens, scores or totals.',
    facts,
    50,
  )
  if (!line) return null
  const unsupported =
    line.length > 160 ||
    !numbersMatch(line, facts) ||
    INVENTED.test(line) ||
    !(line.includes(b.batter) || line.includes(b.bowler)) ||
    (b.runsBat < 4 && /\b(boundary|four|six)\b/i.test(line)) ||
    (!b.wicket && /\b(wicket|bowled him|caught|gone|is out)\b/i.test(line))
  if (unsupported) return plainLine(b)
  return line.replace(/^"|"$/g, '')
}

// A short recap of a finished innings. Returns null if the AI failed or said something unsupported.
export async function summaryLine(env: Env, facts: string) {
  const text = await ask(
    env,
    'You are a cricket reporter. Sum up this finished innings in two short sentences, under 45 words in total. Use only the facts given. Copy names and numbers exactly, as digits. Never describe shots, deliveries, fielders or maidens.',
    facts,
    90,
    20_000, // longer text than a commentary line, and nothing on screen waits for it
  )
  return text && text.length <= 400 && numbersMatch(text, facts) && !INVENTED.test(text) ? text : null
}

export async function answerFromFacts(env: Env, question: string, facts: string) {
  const answer = await ask(
    env,
    `You answer questions about one cricket match. Use ONLY the facts below. Copy numbers exactly, as digits. Do not calculate new numbers, predict, or use outside knowledge. If the facts do not answer the question, reply exactly: ${CANT_ANSWER}\n\nFACTS\n${facts}`,
    question,
    120,
  )
  return answer && numbersMatch(answer, facts) ? answer : CANT_ANSWER
}
