import { describe, expect, it } from 'vitest'

const BASE = (process.env.LIVE_URL ?? '').replace(/\/$/, '')
console.log('DEBUG module LIVE_URL', JSON.stringify(process.env.LIVE_URL), 'BASE', JSON.stringify(BASE), 'keys', Object.keys(process.env).filter((k) => /BASE|URL|VITE/i.test(k)))
const MATCH = '/api/matches/demo'

const api = (path: string, init: RequestInit = {}) =>
  fetch(`${BASE}${path}`, {
    ...init,
    headers: { 'content-type': 'application/json', ...init.headers },
  })

const post = (path: string, body: unknown, token?: string) =>
  api(path, {
    method: 'POST',
    body: JSON.stringify(body),
    headers: token ? { authorization: `Bearer ${token}` } : undefined,
  })

async function tokenFor(email: string, password: string) {
  const res = await post('/api/auth/login', { email, password })
  expect(res.status).toBe(200)
  return ((await res.json()) as { token: string }).token
}

async function freshFan() {
  const res = await post('/api/auth/signup', {
    email: `fan-${crypto.randomUUID()}@krikbuzz.test`,
    password: 'fanpass123',
    name: 'Test Fan',
  })
  expect(res.status).toBe(201)
  return ((await res.json()) as { token: string }).token
}

const latestBall = async () => {
  const res = await api(`${MATCH}/balls?since=0`)
  const data = (await res.json()) as { balls: { seq: number; next: { innings: number; over: number } }[] }
  return data.balls.at(-1)!
}

describe.skipIf(!process.env.LIVE_URL)('contract', () => {
  it('health', async () => {
    const res = await api('/api/health')
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ status: 'ok' })
  }, 30000)

  it('signup and login return {token,user}', async () => {
    const email = `fan-${crypto.randomUUID()}@krikbuzz.test`
    const signup = await post('/api/auth/signup', { email, password: 'fanpass123', name: 'Test Fan' })
    expect(signup.status).toBe(201)
    const s = await signup.json()
    expect(s.token).toEqual(expect.any(String))
    expect(s.user).toMatchObject({ email, role: 'fan' })

    const login = await post('/api/auth/login', { email, password: 'fanpass123' })
    expect(login.status).toBe(200)
    const l = await login.json()
    expect(l.token).toEqual(expect.any(String))
    expect(l.user).toMatchObject({ email, role: 'fan' })
  }, 30000)

  it('wrong password is 401', async () => {
    expect((await post('/api/auth/login', { email: 'fan@krikbuzz.test', password: 'wrongpass' })).status).toBe(401)
  }, 30000)

  it('simulate is 401 without token, 403 as fan, 200 as admin', async () => {
    expect((await post(`${MATCH}/simulate`, {})).status).toBe(401)
    const fan = await tokenFor('fan@krikbuzz.test', 'fanpass123')
    expect((await post(`${MATCH}/simulate`, {}, fan)).status).toBe(403)
    const admin = await tokenFor('admin@krikbuzz.test', 'adminpass123')
    const res = await post(`${MATCH}/simulate`, {}, admin)
    expect(res.status).toBe(200)
    expect((await res.json()).ball.seq).toEqual(expect.any(Number))
  }, 30000)

  it('balls?since=N returns only seq > N in increasing order', async () => {
    const all = (await (await api(`${MATCH}/balls?since=0`)).json()).balls
    const since = all[Math.floor(all.length / 2)].seq
    const res = await api(`${MATCH}/balls?since=${since}`)
    expect(res.status).toBe(200)
    const seqs = ((await res.json()).balls as { seq: number }[]).map((b) => b.seq)
    expect(seqs.length).toBeGreaterThan(0)
    expect(seqs.every((seq, i) => seq > since && (i === 0 || seq > seqs[i - 1]))).toBe(true)
  }, 30000)

  it('ws replays balls with type "ball" and consecutive seq', async () => {
    const since = (await latestBall()).seq
    const ws = new WebSocket(`${BASE.replace(/^http/, 'ws')}/ws?matchId=demo&since=${since}`)
    const seqs: number[] = []
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => {
        ws.close()
        reject(new Error('no balls replayed'))
      }, 15000)
      ws.onerror = () => {
        clearTimeout(timer)
        reject(new Error('websocket error'))
      }
      ws.onmessage = (event) => {
        const msg = JSON.parse(String(event.data))
        if (msg.type !== 'ball') return
        seqs.push(msg.seq)
        if (seqs.length >= 3) {
          clearTimeout(timer)
          ws.close()
          resolve()
        }
      }
    })
    expect(seqs[0]).toBe(since + 1)
    expect(seqs.every((s, i) => i === 0 || s === seqs[i - 1] + 1)).toBe(true)
  }, 30000)

  it('predictions: auth, bad bucket, open over, duplicate and locked over', async () => {
    expect((await post(`${MATCH}/predictions`, { innings: 1, over: 1, bucket: '0-5' })).status).toBe(401)
    const fan = await freshFan()
    expect((await post(`${MATCH}/predictions`, { innings: 1, over: 1, bucket: 'oops' }, fan)).status).toBe(400)

    const { next } = await latestBall()
    const pick = { innings: next.innings, over: next.over, bucket: '6-10' }
    expect((await post(`${MATCH}/predictions`, pick, fan)).status).toBe(201)
    expect((await post(`${MATCH}/predictions`, pick, fan)).status).toBe(409)
    expect((await post(`${MATCH}/predictions`, { innings: 1, over: 999, bucket: '0-5' }, fan)).status).toBe(409)
  }, 30000)

  it('leaderboard returns an array', async () => {
    const res = await api(`${MATCH}/leaderboard`)
    expect(res.status).toBe(200)
    expect(Array.isArray((await res.json()).leaderboard)).toBe(true)
  }, 30000)

  it('chat allows normal messages, blocks abuse and rate limits the sixth', async () => {
    const fan = await freshFan()
    expect((await post(`${MATCH}/chat`, { text: 'Great over!' }, fan)).status).toBe(201)
    expect((await post(`${MATCH}/chat`, { text: 'fuck off' }, fan)).status).toBe(422)

    const spammer = await freshFan()
    for (let i = 1; i <= 5; i++)
      expect((await post(`${MATCH}/chat`, { text: `Hello ${i}` }, spammer)).status).toBe(201)
    expect((await post(`${MATCH}/chat`, { text: 'Hello 6' }, spammer)).status).toBe(429)
  }, 30000)

  it('ask answers facts and refuses the unanswerable', async () => {
    const fan = await freshFan()
    const top = await post(`${MATCH}/ask`, { question: 'who is the top scorer?' }, fan)
    expect(top.status).toBe(200)
    expect((await top.json()).answer).toMatch(/\d/)

    const weather = await post(`${MATCH}/ask`, { question: 'what is the weather in Mumbai?' }, fan)
    expect(weather.status).toBe(200)
    expect((await weather.json()).answer).toMatch(/^I can't answer/)
  }, 30000)
})
