# NexCart — Full-Stack MERN E-Commerce Platform

NexCart is a production-grade e-commerce storefront and executive administration console built with **MongoDB, Express.js, React, and Node.js**.

## Key Features

- **Customer Storefront**: Curated hero banner, department category cards, featured/best-seller/new-arrival grids, product catalog with multi-criteria backend filtering, sorting, pagination, and rich product detail pages with image galleries, technical specs, and verified customer reviews.
- **Shopping Cart & Checkout**: Persistent server-synced cart (with guest local cart merge on login), live GST (18%) & shipping calculations, coupon code validation, address book management, Cash on Delivery, and Razorpay Test Mode payments with backend HMAC-SHA256 signature verification and idempotency protection.
- **Customer Account**: Registration, login/logout with HTTP-only JWT cookies, password reset flow, profile management, saved addresses, wishlist, and order tracking with visual 4-stage timeline (`Confirmed → Processing → Shipped → Delivered`) and order cancellation.
- **Executive Admin Console**: Real-time MongoDB-aggregated KPI cards, monthly sales area chart & category revenue bar chart (Recharts), product CRUD with Cloudinary image upload, category management, live stock & low-stock alerts, order fulfillment & refund workflows, customer account management, coupon creation, and review moderation.
- **Security**: Helmet headers, CORS with credentials, rate limiting, input sanitization against NoSQL injection & XSS, bcryptjs password hashing, HTTP-only cookies, role-based authorization, and backend-authoritative pricing & stock checks.

## Project Structure

```text
NexCart/
├── backend/
│   ├── config/          # MongoDB, Cloudinary, Razorpay configurations
│   ├── controllers/     # Modular route handlers
│   ├── middleware/      # Auth, validation, error handling, Multer uploads
│   ├── models/          # 10 Mongoose schemas
│   ├── routes/          # RESTful Express routers
│   ├── services/        # Pricing/tax/coupon engine & node-cron jobs
│   ├── utils/           # Transaction helper, slugify, idempotent seed script
│   ├── app.js
│   ├── server.js
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/  # Reusable UI, navbar, footer, product cards
│   │   ├── context/     # AuthContext, CartContext, WishlistContext
│   │   ├── layouts/     # CustomerLayout & AdminLayout
│   │   ├── pages/       # Auth, Customer & Admin pages
│   │   ├── services/    # Axios API client
│   │   └── utils/       # INR formatters, image resolvers, error helpers
│   ├── vercel.json
│   └── .env.example
├── .gitignore
├── README.md
└── DEPLOYMENT.md
```

## Local Setup

### 1. Prerequisites
- Node.js v18+ (tested on Node v22)
- MongoDB Atlas cluster or local MongoDB Community Server

### 2. Backend Setup
```bash
cd backend
cp .env.example .env
# Edit .env with your MONGODB_URI, JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD, etc.
npm install
npm run seed
npm run dev
```

The backend API listens on `http://0.0.0.0:5000` (health check at `GET /api/health`).

### 3. Frontend Setup
```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### 4. Demo Credentials (created by `npm run seed`)
- **Admin**: configured via `ADMIN_EMAIL` and `ADMIN_PASSWORD` in `backend/.env` (defaults in seed script only when not set: `admin@nexcart.com` / `Admin@NexCart2026!`)
- **Demo Customer**: `customer@nexcart.com` / `Customer@123`
- **Sample Coupons**: `WELCOME10` (10% off above ₹1,999), `NEXCART500` (₹500 off above ₹4,999)
