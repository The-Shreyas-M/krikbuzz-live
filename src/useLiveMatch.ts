// Live feed over WebSocket. On every reconnect it sends the last seq it saw, so the server replays the gap.
import { useEffect, useState } from 'react'
import type { Ball } from '../shared/types'

export type Status = 'connecting' | 'live' | 'reconnecting'

const STALE_MS = 20_000 // balls arrive every few seconds, so silence this long means a dead socket

export function useLiveMatch(matchId: string) {
  const [balls, setBalls] = useState<Ball[]>([]) // current game only, oldest first
  const [status, setStatus] = useState<Status>('connecting')

  useEffect(() => {
    let lastSeq = 0
    let lastHeard = Date.now()
    let attempts = 0
    let ws: WebSocket
    let retry: number | undefined
    let stopped = false

    function connect() {
      const scheme = location.protocol === 'https:' ? 'wss' : 'ws'
      ws = new WebSocket(`${scheme}://${location.host}/ws?matchId=${matchId}&since=${lastSeq}`)
      lastHeard = Date.now()
      ws.onopen = () => {
        attempts = 0
        setStatus('live')
      }
      ws.onmessage = (event) => {
        lastHeard = Date.now()
        if (event.data === 'pong') return
        const ball = JSON.parse(event.data) as Ball
        if (ball.type !== 'ball' || ball.seq <= lastSeq) return
        lastSeq = ball.seq
        setBalls((old) => (old.length && old[0].game !== ball.game ? [ball] : [...old, ball]))
      }
      ws.onclose = () => {
        if (stopped) return
        setStatus('reconnecting')
        retry = window.setTimeout(connect, Math.min(500 * 2 ** attempts++, 5000))
      }
    }

    connect()
    const heartbeat = window.setInterval(() => {
      if (ws.readyState !== WebSocket.OPEN) return
      if (Date.now() - lastHeard > STALE_MS) ws.close()
      else ws.send('ping')
    }, 10_000)

    return () => {
      stopped = true
      window.clearTimeout(retry)
      window.clearInterval(heartbeat)
      ws.close()
    }
  }, [matchId])

  return { balls, status }
}
