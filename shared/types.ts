export type ExtraType = 'wide' | 'noball' | null

export interface Delivery {
  innings: 1 | 2
  over: number // 1-based over being bowled
  ball: number // legal balls bowled in this over, after this delivery
  legal: boolean
  batter: string
  bowler: string
  runsBat: number
  extras: number
  extraType: ExtraType
  wicket: boolean
}

export interface Score {
  runs: number
  wickets: number
  overs: string // "4.2" = 4 overs and 2 legal balls
  runRate: number
  target: number | null // runs needed to win, second innings only
}

export interface Ball extends Delivery {
  type: 'ball'
  seq: number // only ever increases
  game: number // which loop of the demo match
  battingTeam: string
  score: Score
  commentary: string | null
  next: { innings: 1 | 2; over: number } // the over fans can predict now
  ts: number
}

export interface ChatMessage {
  id: number
  name: string
  text: string
  ts: number
}

export interface InningsSummary {
  innings: 1 | 2
  team: string
  text: string
  highlights: string[]
}

export interface Leader {
  name: string
  points: number
  played: number
}
