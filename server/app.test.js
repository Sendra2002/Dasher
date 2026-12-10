import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { createApp } from './app.js'
import { createDatabase } from './database.js'

const db = createDatabase(':memory:')
const server = createApp(db, { secureCookies: false, adminEmail: 'owner@example.com' }).listen(0, '127.0.0.1')
let baseUrl
let customerCookie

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
  customerCookie = cookie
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
  customerCookie = signIn.headers.get('set-cookie').split(';', 1)[0]
})

test('catalogue and stock APIs are admin-controlled and order placement preserves stock integrity', async () => {
  const catalogue = await fetch(`${baseUrl}/api/products?search=milk`)
  assert.equal(catalogue.status, 200)
  const milk = await catalogue.json()
  assert.ok(milk.products.some((product) => product.name === 'Amul Taaza Milk'))
  assert.equal(milk.pagination.total, 1)

  const namedCategory = await fetch(`${baseUrl}/api/products?search=Personal%20Care`)
  assert.equal((await namedCategory.json()).products[0].category, 'personal')
  const categoryList = await fetch(`${baseUrl}/api/categories`)
  assert.equal((await categoryList.json()).categories.length, 8)

  const pagination = await fetch(`${baseUrl}/api/products?category=fruits&limit=1&page=2`)
  const secondFruitPage = await pagination.json()
  assert.equal(secondFruitPage.products.length, 1)
  assert.equal(secondFruitPage.pagination.pages, 3)

  const protectedInventory = await fetch(`${baseUrl}/api/inventory`)
  assert.equal(protectedInventory.status, 401)
  const customerInventory = await fetch(`${baseUrl}/api/inventory`, { headers: { Cookie: customerCookie } })
  assert.equal(customerInventory.status, 403)

  const adminRegistration = await post('/api/auth/register', {
    name: 'Store Owner',
    email: 'owner@example.com',
    phone: '9876543210',
    password: 'DashoraAdmin123',
  })
  assert.equal(adminRegistration.status, 201)
  const adminResult = await adminRegistration.json()
  assert.equal(adminResult.user.role, 'admin')
  const adminCookie = adminRegistration.headers.get('set-cookie').split(';', 1)[0]

  const badProduct = await post('/api/products', {
    name: 'Invalid tea', quantity: '100g', category: 'snacks', price: 20,
    originalPrice: 10, image: 'https://images.example/tea.jpg',
  }, adminCookie)
  assert.equal(badProduct.status, 400)

  const forbiddenProduct = await post('/api/products', {
    name: 'Regular User Product', quantity: '100g', category: 'snacks', price: 20,
    image: 'https://images.example/tea.jpg',
  }, customerCookie)
  assert.equal(forbiddenProduct.status, 403)

  const created = await post('/api/products', {
    name: 'Test Masala Chips',
    quantity: '200 g',
    category: 'snacks',
    price: 49,
    image: 'https://images.example/chips.jpg',
    stock: 5,
  }, adminCookie)
  assert.equal(created.status, 201)
  const { product } = await created.json()
  assert.equal(product.stock, 5)

  const productEdit = await fetch(`${baseUrl}/api/products/${product.id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ price: 51, originalPrice: 60, discount: 15 }),
  })
  assert.equal(productEdit.status, 200)
  assert.equal((await productEdit.json()).product.price, 51)

  const inventoryUpdate = await fetch(`${baseUrl}/api/inventory/${product.id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ stock: 3 }),
  })
  assert.equal(inventoryUpdate.status, 200)
  assert.equal((await inventoryUpdate.json()).inventory.stock, 3)

  const orderResponse = await post('/api/orders', {
    customerName: 'Demo Buyer',
    mobile: '9876543210',
    address: '12 Sample Road, Koramangala',
    items: [{ productId: product.id, quantity: 2 }],
    total: 1,
  })
  assert.equal(orderResponse.status, 201)
  const { order } = await orderResponse.json()
  assert.equal(order.subtotal, 102)
  assert.equal(order.delivery, 25)
  assert.equal(order.total, 127)
  assert.equal(order.items[0].price, 51)
  assert.equal(order.status, 'placed')

  const outOfStockOrder = await post('/api/orders', {
    customerName: 'Demo Buyer',
    mobile: '9876543210',
    address: '12 Sample Road, Koramangala',
    items: [{ productId: product.id, quantity: 2 }],
  })
  assert.equal(outOfStockOrder.status, 409)

  const orders = await fetch(`${baseUrl}/api/admin/orders`, { headers: { Cookie: adminCookie } })
  assert.equal((await orders.json()).orders.length, 1)
  const customerOrders = await fetch(`${baseUrl}/api/admin/orders`, { headers: { Cookie: customerCookie } })
  assert.equal(customerOrders.status, 403)

  const confirmOrder = await fetch(`${baseUrl}/api/admin/orders/${order.orderId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ status: 'confirmed' }),
  })
  assert.equal((await confirmOrder.json()).order.status, 'confirmed')
  const invalidTransition = await fetch(`${baseUrl}/api/admin/orders/${order.orderId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ status: 'delivered' }),
  })
  assert.equal(invalidTransition.status, 409)

  const cancelOrder = await fetch(`${baseUrl}/api/admin/orders/${order.orderId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Cookie: adminCookie },
    body: JSON.stringify({ status: 'cancelled' }),
  })
  assert.equal((await cancelOrder.json()).order.status, 'cancelled')
  const stockAfterCancellation = await fetch(`${baseUrl}/api/inventory`, { headers: { Cookie: adminCookie } })
  const inventoryRecord = (await stockAfterCancellation.json()).inventory.find((item) => item.id === product.id)
  assert.equal(inventoryRecord.stock, 3)

  const deactivate = await fetch(`${baseUrl}/api/products/${product.id}`, {
    method: 'DELETE',
    headers: { Cookie: adminCookie },
  })
  assert.equal(deactivate.status, 200)
  const unavailable = await fetch(`${baseUrl}/api/products/${product.id}`)
  assert.equal(unavailable.status, 404)
})
