// Two charts drawn from the ball list: runs in each over, and how both innings' totals grew.
import { useEffect, useRef, useState } from 'react'
import { Card } from '@astryxdesign/core/Card'
import { TEAMS } from '../shared/script'
import type { Ball } from '../shared/types'

interface Over { over: number; runs: number; wickets: number; total: number }

function overTotals(balls: Ball[], innings: 1 | 2) {
  const overs: Over[] = []
  for (const b of balls) {
    if (b.innings !== innings) continue
    let over = overs.at(-1)
    if (over?.over !== b.over) overs.push((over = { over: b.over, runs: 0, wickets: 0, total: 0 }))
    over.runs += b.runsBat + b.extras
    over.wickets += b.wicket ? 1 : 0
    over.total = b.score.runs
  }
  return overs
}

const color = (team: string) => (team === TEAMS[0] ? 'var(--team-a)' : 'var(--team-b)')
const PAD = { left: 30, right: 12, top: 14, bottom: 18 }

// The chart draws in real pixels, so it needs to know the size of its box.
function useSize() {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setSize(entry.contentRect))
    observer.observe(ref.current!)
    return () => observer.disconnect()
  }, [])
  return [ref, size.width, size.height] as const
}

// x is the over (1 to 20), y is runs from 0 to max.
function scales(width: number, height: number, max: number) {
  const slot = (width - PAD.left - PAD.right) / 20
  const base = height - PAD.bottom
  return {
    slot,
    base,
    x: (over: number) => PAD.left + (over - 0.5) * slot,
    y: (runs: number) => base - (runs / max) * (base - PAD.top),
  }
}

function Axes({ width, max, s }: { width: number; max: number; s: ReturnType<typeof scales> }) {
  return (
    <g className="axes">
      {[0, max / 2, max].map((v) => (
        <g key={v}>
          <line x1={PAD.left} x2={width - PAD.right} y1={s.y(v)} y2={s.y(v)} />
          <text x={PAD.left - 6} y={s.y(v) + 4} textAnchor="end">
            {v}
          </text>
        </g>
      ))}
      {[1, 5, 10, 15, 20].map((over) => (
        <text key={over} x={s.x(over)} y={s.base + 14} textAnchor="middle">
          {over}
        </text>
      ))}
    </g>
  )
}

export function RunsPerOver({ balls }: { balls: Ball[] }) {
  const [ref, width, height] = useSize()
  const [hover, setHover] = useState<Over | null>(null)
  const latest = balls.at(-1)
  const overs = latest ? overTotals(balls, latest.innings) : []
  const max = Math.ceil(Math.max(12, ...overs.map((o) => o.runs)) / 6) * 6
  const s = scales(width, height, max)
  const bar = Math.max(s.slot - 3, 2)
  const shown = overs.find((o) => o.over === hover?.over) ?? overs.at(-1)

  return (
    <Card padding={3}>
      <figure className="chart">
        <figcaption>
          <strong>Runs per over</strong>
          {shown && (
            <span>
              Over {shown.over}: {shown.runs} {shown.runs === 1 ? 'run' : 'runs'}
              {shown.wickets > 0 && `, ${shown.wickets} out`}
            </span>
          )}
        </figcaption>
        <div ref={ref} className="plot">
          {width > 0 && latest && (
            <svg width={width} height={height} role="img" aria-label={`Runs per over: ${overs.map((o) => `over ${o.over} ${o.runs}`).join(', ')}`} onPointerLeave={() => setHover(null)}>
              <Axes width={width} max={max} s={s} />
              {overs.map((o) => {
                const top = s.y(o.runs)
                const r = Math.min(4, bar / 2, s.base - top)
                const left = s.x(o.over) - bar / 2
                return (
                  <g key={o.over}>
                    {/* rounded at the data end, square on the baseline */}
                    <path d={`M${left},${s.base}V${top + r}q0,${-r} ${r},${-r}h${bar - 2 * r}q${r},0 ${r},${r}V${s.base}z`} fill={color(latest.battingTeam)} opacity={hover && hover.over !== o.over ? 0.45 : 1} />
                    {o.wickets > 0 && <circle className="out" cx={s.x(o.over)} cy={Math.max(top - 8, 6)} r={4.5} />}
                    <rect x={s.x(o.over) - s.slot / 2} y={0} width={s.slot} height={s.base} fill="transparent" onPointerEnter={() => setHover(o)} />
                  </g>
                )
              })}
            </svg>
          )}
        </div>
      </figure>
    </Card>
  )
}

export function RunRace({ balls }: { balls: Ball[] }) {
  const [ref, width, height] = useSize()
  const [hover, setHover] = useState<number | null>(null)
  const lines = ([1, 2] as const)
    .map((innings) => ({ team: balls.find((b) => b.innings === innings)?.battingTeam ?? '', overs: overTotals(balls, innings) }))
    .filter((line) => line.overs.length > 0)
  const target = balls.at(-1)?.score.target ?? null
  const max = Math.ceil(Math.max(40, target ?? 0, ...lines.flatMap((l) => l.overs.map((o) => o.total))) / 40) * 40
  const s = scales(width, height, max)
  const at = hover ?? lines.at(-1)?.overs.at(-1)?.over ?? 1

  return (
    <Card padding={3}>
      <figure className="chart">
        <figcaption>
          <strong>Run race</strong>
          <span>
            {lines.map((line) => {
              const o = line.overs.find((x) => x.over === at)
              return (
                <span key={line.team} className="key" style={{ '--key': color(line.team) } as React.CSSProperties}>
                  {line.team.split(' ').at(-1)} {o ? o.total : '-'}
                </span>
              )
            })}
            after {at}
          </span>
        </figcaption>
        <div ref={ref} className="plot">
          {width > 0 && (
            <svg
              width={width}
              height={height}
              role="img"
              aria-label={lines.map((l) => `${l.team} ${l.overs.at(-1)!.total} runs after ${l.overs.length} overs`).join(', ')}
              onPointerMove={(e) => setHover(Math.min(20, Math.max(1, Math.ceil((e.nativeEvent.offsetX - PAD.left) / s.slot))))}
              onPointerLeave={() => setHover(null)}
            >
              <Axes width={width} max={max} s={s} />
              {target !== null && (
                <g className="target">
                  <line x1={PAD.left} x2={width - PAD.right} y1={s.y(target)} y2={s.y(target)} />
                  <text x={PAD.left + 4} y={s.y(target) - 4}>
                    Target {target}
                  </text>
                </g>
              )}
              {hover !== null && <line className="cross" x1={s.x(hover)} x2={s.x(hover)} y1={PAD.top} y2={s.base} />}
              {lines.map((line) => (
                <g key={line.team} style={{ color: color(line.team) }}>
                  <polyline points={[`${PAD.left},${s.base}`, ...line.overs.map((o) => `${s.x(o.over)},${s.y(o.total)}`)].join(' ')} fill="none" stroke="currentColor" strokeWidth={2.5} />
                  {line.overs.map((o) => (o.wickets > 0 ? <circle key={o.over} className="out" cx={s.x(o.over)} cy={s.y(o.total)} r={4.5} /> : null))}
                </g>
              ))}
            </svg>
          )}
        </div>
      </figure>
    </Card>
  )
}
