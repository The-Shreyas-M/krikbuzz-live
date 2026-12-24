// HTTP routes. The same Worker also serves the built React app (see wrangler.jsonc "assets").
import { Hono } from 'hono'
import { createMiddleware } from 'hono/factory'
import { TEAMS } from '../shared/script'
import { type App, auth, requireAdmin, requireUser } from './auth'

export { MatchDO } from './match-do'

const MATCH_IDS = ['demo']
const app = new Hono<App>()
const match = (env: App['Bindings'], id: string) => env.MATCH.get(env.MATCH.idFromName(id))

const knownMatch = createMiddleware<App>(async (c, next) => {
  if (!MATCH_IDS.includes(c.req.param('id') ?? '')) return c.json({ error: 'No such match' }, 404)
  await next()
})

app.get('/api/health', (c) => c.json({ status: 'ok' }))
app.route('/api/auth', auth)

app.get('/api/matches', (c) =>
  c.json({ matches: [{ id: 'demo', title: `${TEAMS[0]} v ${TEAMS[1]}`, teams: TEAMS, status: 'live' }] }),
)

app.get('/api/matches/:id/balls', knownMatch, async (c) => {
  const since = Number(c.req.query('since')) || 0
  return c.json({ balls: await match(c.env, c.req.param('id')).getBalls(since) })
})

app.post('/api/matches/:id/simulate', requireUser, requireAdmin, knownMatch, async (c) =>
  c.json({ ball: await match(c.env, c.req.param('id')).simulate() }),
)

app.get('/ws', (c) => {
  const id = c.req.query('matchId') ?? ''
  if (c.req.header('Upgrade') !== 'websocket') return c.text('Expected a WebSocket', 426)
  if (!MATCH_IDS.includes(id)) return c.text('No such match', 404)
  return match(c.env, id).fetch(c.req.raw)
})

app.notFound((c) => c.json({ error: 'Not found' }, 404))

export default app
