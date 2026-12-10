import bcrypt from 'bcryptjs'
import express from 'express'
import { rateLimit } from 'express-rate-limit'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  cookieOptions,
  createSession,
  hashToken,
  publicUser,
  readCookie,
  SESSION_COOKIE,
} from './auth.js'

const serverDirectory = path.dirname(fileURLToPath(import.meta.url))
const projectDirectory = path.resolve(serverDirectory, '..')
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const phonePattern = /^[6-9]\d{9}$/

function parseRegistration(body) {
  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const phone = typeof body.phone === 'string' ? body.phone.replace(/\D/g, '') : ''
  const password = typeof body.password === 'string' ? body.password : ''

  if (name.length < 2 || name.length > 80) {
    return { error: 'Name must be between 2 and 80 characters.' }
  }
  if (!emailPattern.test(email) || email.length > 254) {
    return { error: 'Enter a valid email address.' }
  }
  if (!phonePattern.test(phone)) {
    return { error: 'Enter a valid 10-digit Indian mobile number.' }
  }
  if (password.length < 10 || Buffer.byteLength(password, 'utf8') > 72) {
    return { error: 'Password must be at least 10 characters and no more than 72 bytes.' }
  }
  return { value: { name, email, phone, password } }
}

function sameOriginRequest(request, allowedOrigins) {
  if (request.get('sec-fetch-site') === 'cross-site') return false
  const origin = request.get('origin')
  if (!origin) return true
  return origin === `${request.protocol}://${request.get('host')}` || allowedOrigins.has(origin)
}

function getUserForRequest(db, request) {
  const token = readCookie(request, SESSION_COOKIE)
  if (!token) return null
  const session = db.prepare(`
    SELECT users.id, users.name, users.email, users.phone, users.created_at
    FROM auth_sessions
    JOIN users ON users.id = auth_sessions.user_id
    WHERE auth_sessions.token_hash = ? AND auth_sessions.expires_at > ?
  `).get(hashToken(token), Date.now())
  return publicUser(session)
}

export function createApp(db, options = {}) {
  const app = express()
  const secureCookies = options.secureCookies ?? process.env.NODE_ENV === 'production'
  const allowedOrigins = new Set([
    'http://localhost:5173',
    'http://127.0.0.1:5173',
    ...(process.env.APP_ORIGIN ? [process.env.APP_ORIGIN] : []),
  ])
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { error: 'Too many attempts. Please try again in 15 minutes.' },
  })

  app.disable('x-powered-by')
  app.use(express.json({ limit: '10kb' }))
  app.use((request, response, next) => {
    if (
      request.path.startsWith('/api/') &&
      !['GET', 'HEAD', 'OPTIONS'].includes(request.method) &&
      !sameOriginRequest(request, allowedOrigins)
    ) {
      return response.status(403).json({ error: 'Request origin was not allowed.' })
    }
    return next()
  })

  app.get('/api/health', (_request, response) => response.json({ status: 'ok' }))

  app.post('/api/auth/register', authLimiter, async (request, response, next) => {
    const parsed = parseRegistration(request.body ?? {})
    if (parsed.error) return response.status(400).json({ error: parsed.error })
    const { name, email, phone, password } = parsed.value
    if (db.prepare('SELECT id FROM users WHERE email = ?').get(email)) {
      return response.status(409).json({ error: 'An account with this email already exists.' })
    }

    try {
      const passwordHash = await bcrypt.hash(password, 12)
      const now = new Date().toISOString()
      const result = db.prepare(`
        INSERT INTO users (name, email, phone, password_hash, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?)
      `).run(name, email, phone, passwordHash, now, now)
      const user = publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid))
      const session = createSession(db, user.id, secureCookies)
      db.prepare('DELETE FROM auth_sessions WHERE expires_at <= ?').run(Date.now())
      return response.cookie(SESSION_COOKIE, session.token, session.options).status(201).json({ user })
    } catch (error) {
      if (error.code === 'SQLITE_CONSTRAINT_UNIQUE') {
        return response.status(409).json({ error: 'An account with this email already exists.' })
      }
      return next(error)
    }
  })

  app.post('/api/auth/login', authLimiter, async (request, response, next) => {
    const email = typeof request.body?.email === 'string' ? request.body.email.trim().toLowerCase() : ''
    const password = typeof request.body?.password === 'string' ? request.body.password : ''
    if (!emailPattern.test(email) || !password) {
      return response.status(400).json({ error: 'Enter a valid email address and password.' })
    }

    try {
      const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email)
      const passwordMatches = row ? await bcrypt.compare(password, row.password_hash) : false
      if (!passwordMatches) {
        return response.status(401).json({ error: 'Email or password is incorrect.' })
      }
      const session = createSession(db, row.id, secureCookies)
      db.prepare('DELETE FROM auth_sessions WHERE expires_at <= ?').run(Date.now())
      return response.cookie(SESSION_COOKIE, session.token, session.options).json({ user: publicUser(row) })
    } catch (error) {
      return next(error)
    }
  })

  app.get('/api/auth/me', (request, response) => {
    const user = getUserForRequest(db, request)
    return response.json({ user })
  })

  app.patch('/api/auth/profile', (request, response) => {
    const user = getUserForRequest(db, request)
    if (!user) return response.status(401).json({ error: 'Sign in to continue.' })
    const name = typeof request.body?.name === 'string' ? request.body.name.trim() : ''
    const phone = typeof request.body?.phone === 'string' ? request.body.phone.replace(/\D/g, '') : ''
    if (name.length < 2 || name.length > 80) {
      return response.status(400).json({ error: 'Name must be between 2 and 80 characters.' })
    }
    if (!phonePattern.test(phone)) {
      return response.status(400).json({ error: 'Enter a valid 10-digit Indian mobile number.' })
    }
    db.prepare('UPDATE users SET name = ?, phone = ?, updated_at = ? WHERE id = ?')
      .run(name, phone, new Date().toISOString(), user.id)
    return response.json({
      user: publicUser(db.prepare('SELECT * FROM users WHERE id = ?').get(user.id)),
    })
  })

  app.post('/api/auth/logout', (request, response) => {
    const token = readCookie(request, SESSION_COOKIE)
    if (token) db.prepare('DELETE FROM auth_sessions WHERE token_hash = ?').run(hashToken(token))
    return response.clearCookie(SESSION_COOKIE, cookieOptions(secureCookies)).json({ ok: true })
  })

  app.use('/api', (_request, response) => response.status(404).json({ error: 'API route not found.' }))

  const distributionDirectory = path.join(projectDirectory, 'dist')
  if (existsSync(distributionDirectory)) {
    app.use(express.static(distributionDirectory))
    app.use((request, response, next) => {
      if (request.method === 'GET' && !request.path.startsWith('/api/')) {
        return response.sendFile(path.join(distributionDirectory, 'index.html'))
      }
      return next()
    })
  }

  app.use((error, _request, response, _next) => {
    if (error instanceof SyntaxError && 'body' in error) {
      return response.status(400).json({ error: 'Request body must be valid JSON.' })
    }
    console.error('Unhandled API error:', error)
    return response.status(500).json({ error: 'Something went wrong. Please try again.' })
  })

  return app
}
