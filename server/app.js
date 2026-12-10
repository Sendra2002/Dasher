import bcrypt from 'bcryptjs'
import express from 'express'
import { rateLimit } from 'express-rate-limit'
import { existsSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { categories } from '../src/data/categories.js'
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
const orderStatuses = ['placed', 'confirmed', 'picking', 'out_for_delivery', 'delivered', 'cancelled']
const orderTransitions = {
  placed: ['confirmed', 'cancelled'],
  confirmed: ['picking', 'cancelled'],
  picking: ['out_for_delivery', 'cancelled'],
  out_for_delivery: ['delivered'],
  delivered: [],
  cancelled: [],
}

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
    SELECT users.id, users.name, users.email, users.phone, users.role, users.created_at
    FROM auth_sessions
    JOIN users ON users.id = auth_sessions.user_id
    WHERE auth_sessions.token_hash = ? AND auth_sessions.expires_at > ?
  `).get(hashToken(token), Date.now())
  return publicUser(session)
}

function productResponse(row) {
  return {
    id: row.id,
    name: row.name,
    quantity: row.quantity,
    category: row.category,
    price: row.price,
    originalPrice: row.original_price,
    discount: row.discount,
    image: row.image,
    stock: row.stock,
    inStock: row.stock > 0,
  }
}

function parseProduct(body, current = {}) {
  const name = typeof body.name === 'string' ? body.name.trim() : current.name
  const quantity = typeof body.quantity === 'string' ? body.quantity.trim() : current.quantity
  const category = typeof body.category === 'string' ? body.category.trim() : current.category
  const price = body.price === undefined ? current.price : Number(body.price)
  const originalPrice = body.originalPrice === undefined
    ? current.original_price ?? null
    : body.originalPrice === '' || body.originalPrice === null ? null : Number(body.originalPrice)
  const discount = body.discount === undefined
    ? current.discount ?? null
    : body.discount === '' || body.discount === null ? null : Number(body.discount)
  const image = typeof body.image === 'string' ? body.image.trim() : current.image
  const categoryIds = new Set(categories.map((item) => item.id))

  if (typeof name !== 'string' || name.length < 2 || name.length > 120) {
    return { error: 'Product name must be between 2 and 120 characters.' }
  }
  if (typeof quantity !== 'string' || quantity.length < 1 || quantity.length > 40) {
    return { error: 'Enter a product size or quantity.' }
  }
  if (typeof category !== 'string' || !categoryIds.has(category)) {
    return { error: 'Choose a valid product category.' }
  }
  if (!Number.isSafeInteger(price) || price < 1 || price > 1000000) {
    return { error: 'Price must be a whole number between ₹1 and ₹10,00,000.' }
  }
  if (originalPrice !== null && (!Number.isSafeInteger(originalPrice) || originalPrice <= price || originalPrice > 1000000)) {
    return { error: 'Original price must be greater than the selling price.' }
  }
  if (discount !== null && (!Number.isInteger(discount) || discount < 1 || discount > 100)) {
    return { error: 'Discount must be a whole number from 1 to 100.' }
  }
  try {
    const url = new URL(image)
    if (!['http:', 'https:'].includes(url.protocol)) throw new Error('Unsupported image URL protocol.')
  } catch {
    return { error: 'Enter a valid product image URL.' }
  }
  return { value: { name, quantity, category, price, originalPrice, discount, image } }
}

function orderResponse(db, orderRow) {
  const items = db.prepare(`
    SELECT product_id, product_name, image, unit_price, quantity
    FROM order_items WHERE order_id = ? ORDER BY id
  `).all(orderRow.id).map((item) => ({
    id: item.product_id,
    name: item.product_name,
    image: item.image,
    price: item.unit_price,
    quantity: item.quantity,
  }))
  return {
    id: orderRow.order_number,
    orderId: orderRow.id,
    customer: orderRow.customer_name,
    address: orderRow.address,
    mobile: orderRow.mobile,
    status: orderRow.status,
    items,
    subtotal: orderRow.subtotal,
    delivery: orderRow.delivery_charge,
    total: orderRow.total,
    placedAt: orderRow.created_at,
  }
}

export function createApp(db, options = {}) {
  const app = express()
  const secureCookies = options.secureCookies ?? process.env.NODE_ENV === 'production'
  const adminEmail = (options.adminEmail ?? process.env.ADMIN_EMAIL ?? '').trim().toLowerCase()
  if (adminEmail) {
    db.prepare('UPDATE users SET role = ? WHERE email = ?').run('admin', adminEmail)
  }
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
  const requireAdmin = (request, response) => {
    const user = getUserForRequest(db, request)
    if (!user) {
      response.status(401).json({ error: 'Sign in with an administrator account to continue.' })
      return null
    }
    if (user.role !== 'admin') {
      response.status(403).json({ error: 'Administrator access is required.' })
      return null
    }
    return user
  }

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
      const role = adminEmail && email === adminEmail ? 'admin' : 'customer'
      const result = db.prepare(`
        INSERT INTO users (name, email, phone, password_hash, role, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?)
      `).run(name, email, phone, passwordHash, role, now, now)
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

  app.get('/api/categories', (_request, response) => {
    const counts = db.prepare(`
      SELECT category, COUNT(*) AS productCount
      FROM products WHERE is_active = 1 GROUP BY category
    `).all()
    const countByCategory = new Map(counts.map((item) => [item.category, item.productCount]))
    return response.json({
      categories: categories.map((item) => ({
        ...item,
        productCount: countByCategory.get(item.id) ?? 0,
      })),
    })
  })

  app.get('/api/products', (request, response) => {
    const search = typeof request.query.search === 'string' ? request.query.search.trim().slice(0, 100) : ''
    const category = typeof request.query.category === 'string' ? request.query.category.trim() : ''
    const requestedPage = Number.parseInt(request.query.page, 10) || 1
    const page = Math.min(1000000, Math.max(1, requestedPage))
    const limit = Math.min(100, Math.max(1, Number.parseInt(request.query.limit, 10) || 24))
    const conditions = ['products.is_active = 1']
    const parameters = []
    if (category) {
      conditions.push('products.category = ?')
      parameters.push(category)
    }
    if (search) {
      const matchingCategories = categories.filter((item) =>
        `${item.id} ${item.name}`.toLowerCase().includes(search.toLowerCase()),
      ).map((item) => item.id)
      const categorySearch = matchingCategories.length
        ? ` OR products.category IN (${matchingCategories.map(() => '?').join(', ')})`
        : ''
      conditions.push(`(products.name LIKE ? ESCAPE '\\' OR products.category LIKE ? ESCAPE '\\' OR products.quantity LIKE ? ESCAPE '\\'${categorySearch})`)
      const query = `%${search.replace(/[\\%_]/g, '\\$&')}%`
      parameters.push(query, query, query)
      parameters.push(...matchingCategories)
    }
    const where = conditions.join(' AND ')
    const total = db.prepare(`SELECT COUNT(*) AS count FROM products WHERE ${where}`).get(...parameters).count
    const rows = db.prepare(`
      SELECT products.*, inventory.stock
      FROM products JOIN inventory ON inventory.product_id = products.id
      WHERE ${where}
      ORDER BY products.id
      LIMIT ? OFFSET ?
    `).all(...parameters, limit, (page - 1) * limit)
    return response.json({
      products: rows.map(productResponse),
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    })
  })

  app.get('/api/products/:id', (request, response) => {
    const id = Number(request.params.id)
    if (!Number.isSafeInteger(id) || id < 1) return response.status(400).json({ error: 'Invalid product ID.' })
    const row = db.prepare(`
      SELECT products.*, inventory.stock
      FROM products JOIN inventory ON inventory.product_id = products.id
      WHERE products.id = ? AND products.is_active = 1
    `).get(id)
    if (!row) return response.status(404).json({ error: 'Product not found.' })
    return response.json({ product: productResponse(row) })
  })

  app.post('/api/products', (request, response) => {
    if (!requireAdmin(request, response)) return
    const parsed = parseProduct(request.body ?? {})
    if (parsed.error) return response.status(400).json({ error: parsed.error })
    const stock = request.body.stock === undefined ? 0 : Number(request.body.stock)
    if (!Number.isSafeInteger(stock) || stock < 0 || stock > 1000000) {
      return response.status(400).json({ error: 'Stock must be a whole number between 0 and 1,000,000.' })
    }
    const now = new Date().toISOString()
    const createProduct = db.transaction(() => {
      const result = db.prepare(`
        INSERT INTO products (name, quantity, category, price, original_price, discount, image, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        parsed.value.name,
        parsed.value.quantity,
        parsed.value.category,
        parsed.value.price,
        parsed.value.originalPrice,
        parsed.value.discount,
        parsed.value.image,
        now,
        now,
      )
      db.prepare('INSERT INTO inventory (product_id, stock, updated_at) VALUES (?, ?, ?)')
        .run(result.lastInsertRowid, stock, now)
      return result.lastInsertRowid
    })
    const id = createProduct()
    const product = db.prepare(`
      SELECT products.*, inventory.stock FROM products
      JOIN inventory ON inventory.product_id = products.id WHERE products.id = ?
    `).get(id)
    return response.status(201).json({ product: productResponse(product) })
  })

  app.patch('/api/products/:id', (request, response) => {
    if (!requireAdmin(request, response)) return
    const id = Number(request.params.id)
    if (!Number.isSafeInteger(id) || id < 1) return response.status(400).json({ error: 'Invalid product ID.' })
    const current = db.prepare('SELECT * FROM products WHERE id = ? AND is_active = 1').get(id)
    if (!current) return response.status(404).json({ error: 'Product not found.' })
    const parsed = parseProduct(request.body ?? {}, current)
    if (parsed.error) return response.status(400).json({ error: parsed.error })
    const stock = request.body.stock === undefined ? null : Number(request.body.stock)
    if (stock !== null && (!Number.isSafeInteger(stock) || stock < 0 || stock > 1000000)) {
      return response.status(400).json({ error: 'Stock must be a whole number between 0 and 1,000,000.' })
    }
    const now = new Date().toISOString()
    const updateProduct = db.transaction(() => {
      db.prepare(`
        UPDATE products
        SET name = ?, quantity = ?, category = ?, price = ?, original_price = ?, discount = ?, image = ?, updated_at = ?
        WHERE id = ?
      `).run(
        parsed.value.name,
        parsed.value.quantity,
        parsed.value.category,
        parsed.value.price,
        parsed.value.originalPrice,
        parsed.value.discount,
        parsed.value.image,
        now,
        id,
      )
      if (stock !== null) {
        db.prepare('UPDATE inventory SET stock = ?, updated_at = ? WHERE product_id = ?').run(stock, now, id)
      }
    })
    updateProduct()
    const product = db.prepare(`
      SELECT products.*, inventory.stock FROM products
      JOIN inventory ON inventory.product_id = products.id WHERE products.id = ?
    `).get(id)
    return response.json({ product: productResponse(product) })
  })

  app.delete('/api/products/:id', (request, response) => {
    if (!requireAdmin(request, response)) return
    const id = Number(request.params.id)
    if (!Number.isSafeInteger(id) || id < 1) return response.status(400).json({ error: 'Invalid product ID.' })
    const result = db.prepare('UPDATE products SET is_active = 0, updated_at = ? WHERE id = ? AND is_active = 1')
      .run(new Date().toISOString(), id)
    if (!result.changes) return response.status(404).json({ error: 'Product not found.' })
    return response.json({ ok: true })
  })

  app.get('/api/inventory', (request, response) => {
    if (!requireAdmin(request, response)) return
    const rows = db.prepare(`
      SELECT products.id, products.name, products.quantity, products.category, products.price, inventory.stock, inventory.updated_at
      FROM products JOIN inventory ON inventory.product_id = products.id
      WHERE products.is_active = 1 ORDER BY products.name COLLATE NOCASE
    `).all()
    return response.json({ inventory: rows })
  })

  app.patch('/api/inventory/:productId', (request, response) => {
    if (!requireAdmin(request, response)) return
    const productId = Number(request.params.productId)
    const stock = Number(request.body?.stock)
    if (!Number.isSafeInteger(productId) || productId < 1) {
      return response.status(400).json({ error: 'Invalid product ID.' })
    }
    if (!Number.isSafeInteger(stock) || stock < 0 || stock > 1000000) {
      return response.status(400).json({ error: 'Stock must be a whole number between 0 and 1,000,000.' })
    }
    const result = db.prepare(`
      UPDATE inventory SET stock = ?, updated_at = ?
      WHERE product_id = ? AND EXISTS (
        SELECT 1 FROM products WHERE id = inventory.product_id AND is_active = 1
      )
    `).run(stock, new Date().toISOString(), productId)
    if (!result.changes) return response.status(404).json({ error: 'Product not found.' })
    return response.json({
      inventory: db.prepare(`
        SELECT products.id AS productId, products.name, inventory.stock, inventory.updated_at
        FROM products JOIN inventory ON inventory.product_id = products.id WHERE products.id = ?
      `).get(productId),
    })
  })

  app.post('/api/orders', (request, response) => {
    const customerName = typeof request.body?.customerName === 'string' ? request.body.customerName.trim() : ''
    const mobile = typeof request.body?.mobile === 'string' ? request.body.mobile.replace(/\D/g, '') : ''
    const address = typeof request.body?.address === 'string' ? request.body.address.trim() : ''
    const items = request.body?.items
    if (customerName.length < 2 || customerName.length > 80) {
      return response.status(400).json({ error: 'Customer name must be between 2 and 80 characters.' })
    }
    if (!phonePattern.test(mobile)) return response.status(400).json({ error: 'Enter a valid 10-digit mobile number.' })
    if (address.length < 8 || address.length > 500) {
      return response.status(400).json({ error: 'Delivery address must be between 8 and 500 characters.' })
    }
    if (!Array.isArray(items) || items.length < 1 || items.length > 50) {
      return response.status(400).json({ error: 'Add between 1 and 50 products to your order.' })
    }
    const quantities = new Map()
    for (const item of items) {
      const productId = Number(item?.productId)
      const quantity = Number(item?.quantity)
      if (!Number.isSafeInteger(productId) || productId < 1 || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 99) {
        return response.status(400).json({ error: 'Each order item needs a valid product ID and quantity (1–99).' })
      }
      quantities.set(productId, (quantities.get(productId) ?? 0) + quantity)
    }

    const now = new Date().toISOString()
    const placeOrder = db.transaction(() => {
      const orderItems = []
      for (const [productId, quantity] of quantities) {
        const product = db.prepare(`
          SELECT products.id, products.name, products.image, products.price, inventory.stock
          FROM products JOIN inventory ON inventory.product_id = products.id
          WHERE products.id = ? AND products.is_active = 1
        `).get(productId)
        if (!product) {
          const error = new Error('One or more selected products are no longer available.')
          error.status = 409
          throw error
        }
        if (product.stock < quantity) {
          const error = new Error(`${product.name} does not have enough stock. Available: ${product.stock}.`)
          error.status = 409
          throw error
        }
        orderItems.push({ ...product, quantity })
      }
      const subtotal = orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0)
      const deliveryCharge = 25
      const orderNumber = `DH${randomBytes(5).toString('hex').toUpperCase()}`
      const orderResult = db.prepare(`
        INSERT INTO orders (order_number, customer_name, mobile, address, status, subtotal, delivery_charge, total, created_at, updated_at)
        VALUES (?, ?, ?, ?, 'placed', ?, ?, ?, ?, ?)
      `).run(orderNumber, customerName, mobile, address, subtotal, deliveryCharge, subtotal + deliveryCharge, now, now)
      const insertItem = db.prepare(`
        INSERT INTO order_items (order_id, product_id, product_name, image, unit_price, quantity)
        VALUES (?, ?, ?, ?, ?, ?)
      `)
      const updateStock = db.prepare('UPDATE inventory SET stock = stock - ?, updated_at = ? WHERE product_id = ?')
      for (const item of orderItems) {
        insertItem.run(orderResult.lastInsertRowid, item.id, item.name, item.image, item.price, item.quantity)
        updateStock.run(item.quantity, now, item.id)
      }
      return orderResult.lastInsertRowid
    })

    try {
      const id = placeOrder()
      const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id)
      return response.status(201).json({ order: orderResponse(db, order) })
    } catch (error) {
      if (error.status) return response.status(error.status).json({ error: error.message })
      throw error
    }
  })

  app.get('/api/admin/orders', (request, response) => {
    if (!requireAdmin(request, response)) return
    const status = typeof request.query.status === 'string' ? request.query.status : ''
    if (status && !orderStatuses.includes(status)) return response.status(400).json({ error: 'Invalid order status.' })
    const rows = status
      ? db.prepare('SELECT * FROM orders WHERE status = ? ORDER BY created_at DESC LIMIT 500').all(status)
      : db.prepare('SELECT * FROM orders ORDER BY created_at DESC LIMIT 500').all()
    return response.json({ orders: rows.map((row) => orderResponse(db, row)) })
  })

  app.patch('/api/admin/orders/:orderId/status', (request, response) => {
    if (!requireAdmin(request, response)) return
    const orderId = Number(request.params.orderId)
    const status = request.body?.status
    if (!Number.isSafeInteger(orderId) || orderId < 1) return response.status(400).json({ error: 'Invalid order ID.' })
    if (!orderStatuses.includes(status)) return response.status(400).json({ error: 'Invalid order status.' })
    const updateStatus = db.transaction(() => {
      const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId)
      if (!order) {
        const error = new Error('Order not found.')
        error.status = 404
        throw error
      }
      if (!orderTransitions[order.status].includes(status)) {
        const error = new Error(`Order cannot move from ${order.status} to ${status}.`)
        error.status = 409
        throw error
      }
      const now = new Date().toISOString()
      if (status === 'cancelled') {
        const items = db.prepare('SELECT product_id, quantity FROM order_items WHERE order_id = ?').all(orderId)
        const restoreStock = db.prepare('UPDATE inventory SET stock = stock + ?, updated_at = ? WHERE product_id = ?')
        for (const item of items) restoreStock.run(item.quantity, now, item.product_id)
      }
      db.prepare('UPDATE orders SET status = ?, updated_at = ? WHERE id = ?').run(status, now, orderId)
      return db.prepare('SELECT * FROM orders WHERE id = ?').get(orderId)
    })
    try {
      return response.json({ order: orderResponse(db, updateStatus()) })
    } catch (error) {
      if (error.status) return response.status(error.status).json({ error: error.message })
      throw error
    }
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
