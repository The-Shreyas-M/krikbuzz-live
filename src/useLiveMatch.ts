// Live feed over WebSocket. On every reconnect it sends the last seq it saw, so the server replays the gap.
import { useEffect, useState } from 'react'
import type { Ball, ChatMessage } from '../shared/types'

export type Status = 'connecting' | 'live' | 'reconnecting'

// The last balls are kept on the device, so the scorecard still shows with no network.
function saved(key: string): Ball[] {
  try {
    return JSON.parse(localStorage.getItem(key) ?? '[]')
  } catch {
    return []
  }
}

const STALE_MS = 20_000 // balls arrive every few seconds, so silence this long means a dead socket

export function useLiveMatch(matchId: string) {
  const key = `balls:${matchId}`
  const [balls, setBalls] = useState(() => saved(key)) // current game only, oldest first
  const [messages, setMessages] = useState<ChatMessage[]>([]) // oldest first
  const [status, setStatus] = useState<Status>('connecting')
  const [paused, setPaused] = useState(false)

  useEffect(() => {
    let lastSeq = saved(key).at(-1)?.seq ?? 0
    let lastHeard = Date.now()
    let attempts = 0
    let ws: WebSocket
    let retry: number | undefined
    let stopped = false

    // Chat has no seq replay: reload the recent messages every time the socket opens.
    function addChat(incoming: ChatMessage[]) {
      setMessages((old) => [...new Map([...old, ...incoming].map((m) => [m.id, m])).values()].sort((a, b) => a.id - b.id).slice(-50))
    }

    function connect() {
      const scheme = location.protocol === 'https:' ? 'wss' : 'ws'
      ws = new WebSocket(`${scheme}://${location.host}/ws?matchId=${matchId}&since=${lastSeq}`)
      lastHeard = Date.now()
      ws.onopen = () => {
        attempts = 0
        setPaused(false)
        setStatus('live')
        fetch(`/api/matches/${matchId}/chat`)
          .then((res) => res.json())
          .then((data: { messages: ChatMessage[] }) => addChat(data.messages))
          .catch(() => {}) // live messages still arrive over the socket
      }
      ws.onmessage = (event) => {
        lastHeard = Date.now()
        if (event.data === 'pong') return
        const message = JSON.parse(event.data)
        if (message.type === 'chat') return addChat([message])
        if (message.type === 'paused') return setPaused(true)
        if (message.type === 'commentary')
          return setBalls((old) => old.map((b) => (b.seq === message.seq ? { ...b, commentary: message.text } : b)))
        const ball = message as Ball
        if (ball.type !== 'ball' || ball.seq <= lastSeq) return
        lastSeq = ball.seq
        setPaused(false)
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
  }, [matchId, key])

  useEffect(() => {
    if (balls.length) localStorage.setItem(key, JSON.stringify(balls))
  }, [key, balls])

  return { balls, messages, status, paused }
}
