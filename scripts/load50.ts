// 50 WebSocket fans: delivery latency plus a reconnect replay check.
// Usage: npx tsx scripts/load50.ts [http://localhost:8787]
const base = (process.argv[2] ?? 'http://localhost:8787').replace(/^http/, 'ws')
const CLIENTS = 50
const arrivals = new Map<number, number[]>() // seq -> arrival time per client

const open = (since: number | null, onBall: (seq: number) => void) => {
  const ws = new WebSocket(`${base}/ws?matchId=demo${since === null ? '' : `&since=${since}`}`)
  ws.onmessage = (e) => {
    const msg = JSON.parse(String(e.data))
    if (msg.type === 'ball') onBall(msg.seq)
  }
  return new Promise<WebSocket>((resolve, reject) => {
    ws.onopen = () => resolve(ws)
    ws.onerror = () => reject(new Error('could not connect'))
  })
}
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

const sockets = await Promise.all(
  Array.from({ length: CLIENTS }, () =>
    open(null, (seq) => arrivals.set(seq, [...(arrivals.get(seq) ?? []), performance.now()])),
  ),
)
await sleep(16_000)
sockets.forEach((s) => s.close())

const seqs = [...arrivals.keys()].sort((a, b) => a - b).slice(1, -1) // skip partial first and last
const complete = seqs.filter((s) => arrivals.get(s)!.length === CLIENTS)
const spreads = seqs.map((s) => Math.round(Math.max(...arrivals.get(s)!) - Math.min(...arrivals.get(s)!)))
const worst = Math.max(...spreads)
console.log(`spread per ball (ms): ${spreads.join(" ")}`)
console.log(`${complete.length}/${seqs.length} balls reached all ${CLIENTS} clients; worst spread ${worst.toFixed(0)} ms`)

const last = seqs.at(-1)!
await sleep(8_000) // "offline"
const replay: number[] = []
const back = await open(last, (seq) => replay.push(seq))
await sleep(4_000)
back.close()
const inOrder = replay.length >= 3 && replay.every((s, i) => s === last + 1 + i)
console.log(`reconnect since=${last}: got ${replay.length} balls, ${inOrder ? 'no gaps, in order' : 'FAILED ' + replay}`)
process.exit(complete.length === seqs.length && worst < 1000 && inOrder ? 0 : 1)
export {}
