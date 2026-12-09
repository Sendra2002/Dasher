import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createApp } from './app.js'
import { createDatabase } from './database.js'

const db = createDatabase(':memory:')
const server = createApp(db, { secureCookies: false }).listen(0, '127.0.0.1')
let baseUrl

before(async () => {
  await new Promise((resolve) => server.once('listening', resolve))
  baseUrl = `http://127.0.0.1:${server.address().port}`
})

after(async () => {
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
  db.close()
})

async function post(path, body, cookie, headers = {}) {
  return fetch(`${baseUrl}${path}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(cookie ? { Cookie: cookie } : {}),
      ...headers,
    },
    body: JSON.stringify(body),
  })
}

test('registration, protected profile, logout, and sign-in use a hashed-password session', async () => {
  const invalid = await post('/api/auth/register', {
    name: 'A', email: 'not-an-email', phone: '123', password: 'short',
  })
  assert.equal(invalid.status, 400)

  const registration = await post('/api/auth/register', {
    name: 'Aanya Mehta',
    email: 'Aanya@Example.com',
    phone: '98765 43210',
    password: 'DashoraPass123',
  })
  assert.equal(registration.status, 201)
  const { user } = await registration.json()
  assert.equal(user.email, 'aanya@example.com')
  assert.equal(user.phone, '9876543210')
  assert.equal('password' in user, false)

  const setCookie = registration.headers.get('set-cookie')
  assert.match(setCookie, /HttpOnly/i)
  assert.match(setCookie, /SameSite=Lax/i)
  const cookie = setCookie.split(';', 1)[0]
  const storedPassword = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(user.id).password_hash
  assert.match(storedPassword, /^\$2[aby]\$12\$/)
  assert.equal(db.prepare('SELECT COUNT(*) AS count FROM auth_sessions').get().count, 1)

  const duplicate = await post('/api/auth/register', {
    name: 'Aanya Mehta',
    email: 'aanya@example.com',
    phone: '9876543210',
    password: 'DashoraPass123',
  })
  assert.equal(duplicate.status, 409)

  const csrfAttempt = await fetch(`${baseUrl}/api/auth/profile`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      Cookie: cookie,
      Origin: 'https://untrusted.example',
    },
    body: JSON.stringify({ name: 'Changed Name', phone: '9876543210' }),
  })
  assert.equal(csrfAttempt.status, 403)

  const profile = await fetch(`${baseUrl}/api/auth/me`, { headers: { Cookie: cookie } })
  assert.equal(profile.status, 200)
  assert.equal((await profile.json()).user.name, 'Aanya Mehta')

  const update = await fetch(`${baseUrl}/api/auth/profile`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify({ name: 'Aanya Rao', phone: '9123456789' }),
  })
  assert.equal(update.status, 200)
  assert.equal((await update.json()).user.name, 'Aanya Rao')

  const logout = await post('/api/auth/logout', {}, cookie)
  assert.equal(logout.status, 200)
  assert.equal(db.prepare('SELECT COUNT(*) AS count FROM auth_sessions').get().count, 0)
  const revokedSession = await fetch(`${baseUrl}/api/auth/me`, { headers: { Cookie: cookie } })
  assert.equal(revokedSession.status, 200)
  assert.equal((await revokedSession.json()).user, null)

  const incorrectPassword = await post('/api/auth/login', {
    email: 'aanya@example.com',
    password: 'IncorrectPass123',
  })
  assert.equal(incorrectPassword.status, 401)

  const signIn = await post('/api/auth/login', {
    email: 'AANYA@example.com',
    password: 'DashoraPass123',
  })
  assert.equal(signIn.status, 200)
  assert.equal((await signIn.json()).user.email, 'aanya@example.com')
  assert.ok(signIn.headers.get('set-cookie'))
})
