import { createHash, randomBytes } from 'node:crypto'

export const SESSION_COOKIE = 'dashora_session'
export const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000

export function hashToken(token) {
  return createHash('sha256').update(token).digest('hex')
}

export function publicUser(row) {
  if (!row) return null
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    role: row.role || 'customer',
    createdAt: row.created_at,
  }
}

export function cookieOptions(secure) {
  return {
    httpOnly: true,
    secure,
    sameSite: 'lax',
    path: '/',
  }
}

export function createSession(db, userId, secure) {
  const token = randomBytes(32).toString('base64url')
  const now = Date.now()
  db.prepare(
    'INSERT INTO auth_sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)',
  ).run(hashToken(token), userId, now + SESSION_DURATION_MS, new Date(now).toISOString())
  return {
    token,
    options: { ...cookieOptions(secure), maxAge: SESSION_DURATION_MS },
  }
}

export function readCookie(request, name) {
  const cookie = request.headers.cookie
    ?.split(';')
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`))
  if (!cookie) return null
  try {
    return decodeURIComponent(cookie.slice(name.length + 1))
  } catch {
    return null
  }
}
