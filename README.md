# ShopEZ – E-commerce & Inventory Management System (MERN)

A full-stack web app connecting **customers, sellers, administrators and delivery partners**.

**Stack:** MongoDB · Express.js · React.js (Vite) · Node.js — plus JWT, bcrypt (bcryptjs), Axios, React Router, Context API, Bootstrap, React Toastify, Recharts, Supertest.

## Features
**Customer:** register/login, browse & search products, category / price / stock filters, sorting, pagination, product details with variants, cart, wishlist, checkout (COD / simulated online), order history & tracking timeline, cancel orders, return requests, profile + multiple addresses, notifications.

**Seller:** approval-based onboarding, product CRUD with variants, price & stock management, bulk JSON upload and selected-product deletion, seller-specific coupon codes, safe product deletion (products with order history must be deactivated), reorder points, low-stock alerts, stock logs, order fulfilment (confirm → pack), return approval, earnings & payouts, dashboard with charts.

**Admin:** dashboard & analytics (MongoDB aggregation), users, seller approval + per-seller commission, products & categories, inventory monitoring, orders + delivery-partner assignment, platform-wide coupon codes, banners, platform settings (commission, shipping, return window), payouts, sales reports (CSV export).

**Delivery partner:** assigned deliveries, pickup, **OTP-verified** delivery and return pickup (COD amount shown).

## Seller bulk product upload
Approved sellers can open **My Products → Upload JSON** and select a JSON file containing an array of products. The **JSON template** button downloads an example with a valid category ID. Each item requires a name, unique SKU, non-negative numeric price, and an existing category ID or exact category name. Stock and reorder point must be non-negative integers; image URLs and variants are optional. Uploads accept up to 500 products and are assigned to the signed-in seller.

Account mobile numbers must be 10-digit Indian numbers starting with 6–9. Delivery-address mobile numbers use the same format, and pincodes must be six digits.

Admins can issue platform coupons; approved sellers can issue coupons that apply only to their own products. Coupons support percentage or fixed discounts, minimum spend, optional percentage discount caps, start/expiry times, and optional usage limits. Customers can apply one coupon at checkout. Seller-issued discounts reduce the issuing seller's payout; platform coupon discounts are funded by the platform.

## Prerequisites
- Node.js 18+
- MongoDB running locally (`mongodb://127.0.0.1:27017`) **or** a MongoDB Atlas URI

## Setup
```bash
# 1. Install server and client dependencies
npm run install:all

# 2. Configure the backend
cp server/.env.example server/.env
# Edit server/.env: set MONGO_URI and replace JWT_SECRET with a long random value.
# For Atlas, allow your client IP in Network Access and use a database user.

# 3. Optional: load demo data
npm run seed

# 4. Run the API and app in separate terminals
npm run server               # API -> http://localhost:5001
npm run client               # App -> http://localhost:5173
```

## Deploy to Render
The repository includes a Render Blueprint (`render.yaml`) that builds the React client and serves it with the API from one web service. To deploy, create a MongoDB Atlas database, allow connections from Render in Atlas Network Access, then create a Blueprint in Render from this repository. Set the prompted `MONGO_URI` environment variable to the Atlas connection string; Render generates `JWT_SECRET` automatically. The service becomes healthy at `/api/health` once MongoDB is connected.

> **Warning:** `npm run seed` deletes all ShopEZ application collections in the configured database before inserting demo data. Do not run it against a database containing data you want to keep.

The API health endpoint (`/api/health`) reports whether MongoDB is connected. The storefront loads products from the configured database; an empty product collection appears as an empty catalog.

## Demo logins (after `npm run seed`)
| Role | Email | Password |
|---|---|---|
| Admin | admin@shopez.com | Admin@123 |
| Seller | seller@shopez.com | Seller@123 |
| Seller 2 | seller2@shopez.com | Seller@123 |
| Delivery | delivery@shopez.com | Delivery@123 |
| Customer | customer@shopez.com | Customer@123 |

## Try the full order flow
1. **Customer** adds products → checkout → place order.
2. **Seller** → Orders → *Confirm* → *Mark as packed*.
3. **Admin** → Orders & Delivery → assign *Dev Delivery*.
4. **Delivery** → *Pick up & start delivery*.
5. **Customer** opens the order → copy the **Delivery OTP**.
6. **Delivery** enters OTP → order *Delivered* → seller payout is created (commission deducted).
7. **Customer** can request a return → seller/admin approves → delivery partner collects with the return OTP → stock is restored.

## Tests
```bash
npm test                     # Jest + Supertest + in-memory MongoDB
npm run build --prefix client
```

## GitHub contribution and security docs
- See [CONTRIBUTING.md](./CONTRIBUTING.md) for local development and validation steps.
- See [CODE_OF_CONDUCT.md](./CODE_OF_CONDUCT.md) for community standards.
- See [SECURITY.md](./SECURITY.md) for privately reporting security issues.
- See [LICENSE](./LICENSE) for the MIT license terms.

## Project structure
```
server/  src/{models,routes,middleware,utils}  scripts/seed.js  tests/
client/  src/{components,context,pages/{seller,admin,delivery}}
```

## Notes
- Online payment is **simulated** (no real gateway).
- Images use URLs (picsum.photos in seed data); add your own image URLs when creating products.
- Role-based access is enforced on the server (`protect` + `authorize`) and in React routes (`ProtectedRoute`).
