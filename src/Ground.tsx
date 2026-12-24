// A cartoon of the last ball: bowler, batter and umpire. The parent gives it key={ball.seq},
// so React rebuilds it for every ball and the animations play again.
import { useMediaQuery } from '@astryxdesign/core/hooks'
import { TEAMS } from '../shared/script'
import type { Ball } from '../shared/types'

function eventOf(b: Ball) {
  if (b.wicket) return 'out'
  if (b.extraType === 'wide') return 'wide'
  if (b.extraType === 'noball') return 'noball'
  if (b.runsBat === 6) return 'six'
  if (b.runsBat === 4) return 'four'
  return b.runsBat ? 'run' : 'dot'
}

// Where the ball goes: from the bowler's hand, then off the bat (or past it).
const DELIVERY = 'M118 60 Q165 70 205 106 L240 88'
const AFTER = {
  six: 'M240 88 Q170 -40 20 10',
  four: 'M240 88 Q200 100 160 108 L-10 108',
  run: 'M240 88 Q205 70 170 108',
  noball: 'M240 88 Q205 70 170 108',
  dot: 'M240 88 Q232 90 224 108',
  out: 'M274 92 Q285 90 292 108',
  wide: 'M300 70 L330 66',
}
const SHOUT = { six: 'SIX!', four: 'FOUR!', out: 'OUT!', wide: 'WIDE', noball: 'NO BALL', run: '', dot: '' }
// The umpire's arms, drawn from the shoulders at (40, 68), as in a real match.
const SIGNAL = {
  six: 'M33 68 L30 42 M47 68 L50 42',
  four: 'M33 68 L30 88 M47 68 L68 72',
  out: 'M33 68 L30 88 M47 68 L52 58 L52 42',
  wide: 'M33 68 L14 68 M47 68 L66 68',
  noball: 'M33 68 L30 88 M47 68 L66 68',
  run: '',
  dot: '',
}

export function Ground({ ball }: { ball: Ball }) {
  const still = useMediaQuery('(prefers-reduced-motion: reduce)')
  const event = eventOf(ball)
  const meteors = ball.battingTeam === TEAMS[0]
  const batting = meteors ? 'var(--team-a)' : 'var(--team-b)'
  const fielding = meteors ? 'var(--team-b)' : 'var(--team-a)'
  const delivery = event === 'wide' ? 'M118 60 Q180 70 225 106 L300 70' : event === 'out' ? 'M118 60 Q165 70 215 106 L274 92' : DELIVERY

  return (
    <svg className={`ground ${event}`} viewBox="0 0 320 130" role="img" aria-label={`${ball.bowler} to ${ball.batter}: ${SHOUT[event] || `${ball.runsBat + ball.extras} runs`}`}>
      {/* grass, pitch and the boundary rope */}
      <ellipse cx="160" cy="112" rx="158" ry="17" fill="#2f7d4a" />
      <rect x="82" y="106" width="204" height="9" rx="4" fill="#cdb07a" />
      <path d="M6 116 Q160 138 314 116" fill="none" stroke="#f6f3e4" strokeWidth="2" strokeDasharray="6 5" />

      {/* stumps: bowler's end, then batter's end (these fly on a wicket) */}
      <path d="M90 108 V88 M95 108 V88 M100 108 V88" stroke="#e8c98f" strokeWidth="2.5" />
      <g className="stumps" stroke="#f1d49a" strokeWidth="2.5">
        <path d="M270 108 V86" />
        <path d="M275 108 V86" />
        <path d="M280 108 V86" />
        <path d="M269 85 H281" />
      </g>

      {/* umpire: brimmed hat, white coat */}
      <g strokeLinecap="round">
        <path d="M36 92 L34 112 M44 92 L46 112" stroke="#1b1b1b" strokeWidth="5" />
        <path d="M32 66 H48 L50 94 H30 Z" fill="#f4f4f0" />
        <circle cx="40" cy="57" r="8" fill="#c98b62" />
        <path d="M27 51 H53 M33 51 Q33 40 40 40 Q47 40 47 51" stroke="#f4f4f0" strokeWidth="3.5" fill="#f4f4f0" />
        <path className="rest" d="M33 68 L28 88 M47 68 L52 88" stroke="#f4f4f0" strokeWidth="4.5" fill="none" />
        <path className="signal" d={SIGNAL[event]} stroke="#f4f4f0" strokeWidth="4.5" fill="none" />
      </g>

      {/* bowler: runs in as the ball is released */}
      <g className="bowler" strokeLinecap="round">
        <path d="M112 90 L103 108 M112 90 L122 107" stroke="#f6f3e4" strokeWidth="5" />
        <path d="M110 68 L113 91" stroke={fielding} strokeWidth="11" />
        <circle cx="110" cy="59" r="7" fill="#b77a52" />
        <path d="M103 57 Q108 47 117 55 L121 55" stroke={fielding} strokeWidth="4" fill="none" />
        <path className="arm" d="M112 70 L120 52" stroke="#b77a52" strokeWidth="4" />
      </g>

      {/* batter: helmet, pads and bat */}
      <g strokeLinecap="round">
        <path d="M252 90 L246 108 M254 90 L263 108" stroke="#f6f3e4" strokeWidth="7" />
        <path d="M255 68 L253 90" stroke={batting} strokeWidth="12" />
        <circle cx="254" cy="58" r="7" fill="#c98b62" />
        <path d="M246 57 Q248 46 257 48 Q264 50 262 58 M246 58 H240" stroke={batting} strokeWidth="5" fill="none" />
        <g className="bat">
          <path d="M254 72 L243 82" stroke="#c98b62" strokeWidth="4" />
          <path d="M244 81 L241 86" stroke="#333" strokeWidth="3" />
          <path d="M241 86 L231 102" stroke="#e3b778" strokeWidth="7" />
        </g>
      </g>

      {/* the red ball: delivery first, then where the shot sends it */}
      <circle r="4.5" fill="#d8323c" stroke="#fff" strokeWidth="1">
        <animateMotion path={delivery} dur={still ? '0.01s' : '0.6s'} fill="freeze" />
        <animateMotion path={AFTER[event]} begin={still ? '0.01s' : '0.6s'} dur={still ? '0.01s' : '0.9s'} fill="freeze" />
      </circle>

      <text className="shout" x="165" y="34" textAnchor="middle">
        {SHOUT[event]}
      </text>
    </svg>
  )
}
