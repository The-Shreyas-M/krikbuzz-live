export interface Session {
  token: string
  user: { name: string; role: 'fan' | 'admin' }
}

// POST helper: returns the JSON body, or throws the server's error message.
export async function post<T>(path: string, body?: unknown, token?: string): Promise<T> {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...(token ? { authorization: `Bearer ${token}` } : {}) },
    body: JSON.stringify(body ?? {}),
  })
  const data = (await res.json().catch(() => ({}))) as T & { error?: string }
  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`)
  return data
}
