# DASHORA

DASHORA is a quick-commerce web application with the tagline **“Freshness Meets Speed.”** Browse Indian grocery essentials, search products, manage a persistent cart, and complete a simulated checkout. The `backend` branch adds database-backed product, inventory, and demo order APIs with an administrator dashboard.

## Technology stack

- React and Vite
- Express API with SQLite (`better-sqlite3`)
- `bcryptjs` password hashing
- HttpOnly, SameSite session cookies
- React Router, Framer Motion, and Lucide React
- Custom responsive CSS

## Features

- Interactive categories, instant search, and 24 product listings
- localStorage-backed cart with quantity controls and totals
- Validated demo checkout and order confirmation
- Customer registration and sign-in
- Persistent customer profile and editable name/mobile number
- Passwords hashed with bcrypt; session tokens are random, HttpOnly cookies
- SQLite-backed account and session storage
- Authentication endpoints rate-limited to reduce brute-force attempts
- Product catalogue REST API with search, category filters, pagination, and CRUD
- Inventory REST API with admin-only stock controls
- Persistent demo orders with server-validated prices and atomic stock decrements
- Admin dashboard for product catalogue, inventory levels, and order status management
- Order cancellation restores stock; invalid order-status transitions are rejected

## Project structure

```text
server/
  app.js
  auth.js
  database.js
  index.js
src/
  components/
  context/
  data/
  hooks/
  pages/
  styles/
  utils/
```

## Requirements and running locally

Use Node.js 20.19 or newer in the 20.x line, or Node.js 22.12 or newer. From the project root:

```bash
npm install
npm run dev
```

The development command starts the API on `http://127.0.0.1:3001` and the Vite website on `http://localhost:5173`. Vite proxies `/api` requests to the local API. The SQLite database is created at `data/dashora.sqlite` and is ignored by Git.

### Set up the first administrator

Set `ADMIN_EMAIL` to the email address that should have admin privileges, then start the app and create an account with that exact email:

```bash
ADMIN_EMAIL=owner@example.com npm run dev
```

Admin registration is assigned the `admin` role; the rest of the accounts remain customers. If the matching account already exists, it is promoted on API startup. Sign in and open `/admin` (also linked from the profile page). Keep `ADMIN_EMAIL` private to the server environment.

For a production-style local run:

```bash
npm run build
npm start
```

The Express server then serves the built application and API on port `3001` (or `PORT` if set). Set `APP_ORIGIN` to the public site origin when deploying behind a reverse proxy, and use HTTPS so session cookies are marked Secure.

## Tests and checks

```bash
npm test
npm run lint
npm run build
```

## MVP limitations

- Product catalog and delivery location use local demo data.
- Orders, payment, and delivery are simulated.
- Admin tools are available only to accounts assigned the `admin` role.
- Inventory is seeded with 30 units per demo product on a new database.
- Authentication is local to this app's SQLite database; there is no password reset or email verification workflow.
- Email changes and account deletion are not part of this version.

## REST API overview

- `GET /api/categories`
- `GET /api/products?search=&category=&page=&limit=`
- `GET /api/products/:id`
- `POST /api/products`, `PATCH /api/products/:id`, `DELETE /api/products/:id` (administrator)
- `GET /api/inventory` and `PATCH /api/inventory/:productId` (administrator)
- `POST /api/orders` (demo checkout; prices and stock are validated by the server)
- `GET /api/admin/orders` and `PATCH /api/admin/orders/:orderId/status` (administrator)

## Future roadmap

- `feature/order-tracking` for delivery status
- `feature/payment-integration` for real payments
- `feature/recommendation-system` for personalized picks
- `feature/delivery-management` for delivery partner tooling
