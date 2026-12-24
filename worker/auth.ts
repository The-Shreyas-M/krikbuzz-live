// Signup, login, password hashing and the Bearer-token middleware.
import { Hono } from 'hono'
import { createMiddleware } from 'hono/factory'
import { sign, verify } from 'hono/jwt'
import type { Env } from './env'

export type Role = 'fan' | 'admin'
export interface User {
  id: string
  email: string
  name: string
  role: Role
}
export type App = { Bindings: Env; Variables: { user: User } }

const ITERATIONS = 100_000 // the most Workers WebCrypto allows

const toHex = (bytes: ArrayBuffer | Uint8Array) =>
  [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('')
const fromHex = (hex: string) => new Uint8Array(hex.match(/../g)!.map((h) => parseInt(h, 16)))

async function pbkdf2(password: string, salt: Uint8Array) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits'])
  return toHex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ITERATIONS }, key, 256))
}

export async function hashPassword(password: string) {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  return `${toHex(salt)}:${await pbkdf2(password, salt)}`
}

export async function checkPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(':')
  return (await pbkdf2(password, fromHex(salt))) === hash
}

async function session(env: Env, user: User) {
  const exp = Math.floor(Date.now() / 1000) + 7 * 24 * 3600
  const token = await sign({ ...user, exp }, env.JWT_SECRET, 'HS256')
  return { token, user }
}

export const requireUser = createMiddleware<App>(async (c, next) => {
  const token = c.req.header('Authorization')?.replace(/^Bearer /, '')
  if (!token) return c.json({ error: 'Log in first' }, 401)
  try {
    const { id, email, name, role } = (await verify(token, c.env.JWT_SECRET, 'HS256')) as unknown as User
    c.set('user', { id, email, name, role })
  } catch {
    return c.json({ error: 'Invalid or expired token' }, 401)
  }
  await next()
})

export const requireAdmin = createMiddleware<App>(async (c, next) => {
  if (c.get('user').role !== 'admin') return c.json({ error: 'Admin only' }, 403)
  await next()
})

export const auth = new Hono<App>()

auth.post('/signup', async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as Record<string, unknown>
  const email = String(body.email ?? '').trim().toLowerCase()
  const password = String(body.password ?? '')
  const name = String(body.name ?? '').trim()
  if (!/^\S+@\S+\.\S+$/.test(email) || password.length < 6 || !name || name.length > 40)
    return c.json({ error: 'Need a valid email, a password of 6+ characters and a name' }, 400)

  const user: User = { id: crypto.randomUUID(), email, name, role: 'fan' } // signup can never create an admin
  const result = await c.env.DB.prepare(
    'INSERT OR IGNORE INTO users (id, email, name, password, role) VALUES (?, ?, ?, ?, ?)',
  )
    .bind(user.id, email, name, await hashPassword(password), user.role)
    .run()
  if (!result.meta.changes) return c.json({ error: 'That email is already registered' }, 409)
  return c.json(await session(c.env, user), 201)
})

auth.post('/login', async (c) => {
  const body = (await c.req.json().catch(() => ({}))) as Record<string, unknown>
  const row = await c.env.DB.prepare('SELECT * FROM users WHERE email = ?')
    .bind(String(body.email ?? '').trim().toLowerCase())
    .first<User & { password: string }>()
  if (!row || !(await checkPassword(String(body.password ?? ''), row.password)))
    return c.json({ error: 'Wrong email or password' }, 401)
  return c.json(await session(c.env, { id: row.id, email: row.email, name: row.name, role: row.role }))
})
