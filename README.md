# DASHORA

DASHORA is a quick-commerce web application with the tagline **“Freshness Meets Speed.”** Browse Indian grocery essentials, search products, manage a persistent cart, and complete a simulated checkout. The `userauth` branch adds server-backed customer registration, sign-in, and profile management.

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
- Authentication is local to this app's SQLite database; there is no password reset or email verification workflow.
- Email changes and account deletion are not part of this version.

## Future roadmap

- `feature/backend-api` for catalog, inventory, and order APIs
- `feature/admin-dashboard` for product and order operations
- `feature/order-tracking` for delivery status
- `feature/payment-integration` for real payments
- `feature/recommendation-system` for personalized picks
- `feature/delivery-management` for delivery partner tooling
