# DASHORA

DASHORA is a modern quick-commerce MVP with the tagline **“Freshness Meets Speed.”** It lets users browse grocery categories, search products, manage a persistent cart, complete a demo checkout, and view an order confirmation.

## Technology stack

- React 19
- Vite
- React Router
- Framer Motion
- Lucide React
- Custom responsive CSS

## Main features

- Premium DASHORA branded homepage
- Interactive grocery categories
- 24 realistic Indian grocery products
- Instant product search and empty states
- Persistent cart using localStorage
- Slide-out cart with quantity controls and totals
- Validated demo checkout
- Unique demo order ID and confirmation
- Responsive desktop, tablet, and mobile layouts

## Folder structure

```text
src/
  components/
  context/
  data/
  hooks/
  pages/
  styles/
  utils/
```

## Installation

```bash
npm install
npm run dev
npm run build
```

The Vite development server prints the local URL, normally `http://localhost:5173`.

## MVP limitations

- Uses local mock product data
- Cart state is stored in localStorage
- Checkout does not process real payments
- Orders do not initiate real delivery
- Authentication and backend APIs are not included

## Future roadmap

- `feature/user-authentication`
- `feature/backend-api`
- `feature/admin-dashboard`
- `feature/order-tracking`
- `feature/payment-integration`
- `feature/recommendation-system`
- `feature/delivery-management`
