# NexCart – Full-Stack MERN E-Commerce Platform

<p align="center">
  <strong>A modern, full-stack e-commerce platform with customer shopping experiences and a comprehensive admin dashboard.</strong>
</p>

<p align="center">
  Built with MongoDB, Express.js, React.js and Node.js.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-18.3.1-61DAFB?logo=react&logoColor=black" alt="React" />
  <img src="https://img.shields.io/badge/Node.js-Backend-339933?logo=node.js&logoColor=white" alt="Node.js" />
  <img src="https://img.shields.io/badge/Express.js-4.21.2-000000?logo=express&logoColor=white" alt="Express" />
  <img src="https://img.shields.io/badge/MongoDB-Database-47A248?logo=mongodb&logoColor=white" alt="MongoDB" />
  <img src="https://img.shields.io/badge/Vite-Frontend-646CFF?logo=vite&logoColor=white" alt="Vite" />
  <img src="https://img.shields.io/badge/License-MIT-blue.svg" alt="License" />
</p>

---

## 📌 Overview

**NexCart** is a full-stack e-commerce web application developed using the MERN stack (MongoDB, Express.js, React.js and Node.js).

The platform provides a complete online shopping experience for customers alongside an administrative dashboard for managing products, inventory, orders, customers, coupons and business analytics.

It follows a modular architecture with a React frontend, RESTful Express APIs and MongoDB for data persistence.

The application focuses on responsive UI design, secure authentication, product discovery, shopping cart management, order processing and administrative operations.

## ✨ Key Features

### 🛍️ Customer Shopping Experience

- Modern and responsive e-commerce storefront.
- Homepage with promotional banners and featured products.
- Product categories and product discovery.
- Product listing with search, filtering, sorting and pagination.
- Detailed product pages with images, descriptions, specifications and reviews.
- Product ratings and customer reviews.
- Wishlist management.
- Shopping cart with quantity management.
- Persistent cart functionality and guest cart merging after login.

### 🔐 Authentication & User Management

- Customer registration and login.
- JWT-based authentication using HTTP-only cookies.
- Password hashing with bcryptjs.
- Role-based access control for customers and administrators.
- Forgot-password and password-reset flows.
- Customer profile management.
- Saved shipping addresses.
- Protected customer and admin routes.

### 🛒 Cart, Checkout & Orders

- Dynamic cart calculations.
- GST and shipping cost calculations.
- Coupon validation and discount application.
- Checkout with saved or new shipping addresses.
- Cash on Delivery support.
- Razorpay test-mode payment integration.
- Backend payment signature verification.
- Order creation and order history.
- Order status tracking.
- Order cancellation workflows.

### 📊 Admin Dashboard

- Dashboard with business performance metrics.
- Sales and revenue analytics.
- Monthly sales and category revenue charts.
- Product creation, editing and deletion.
- Category management.
- Inventory and stock management.
- Low-stock monitoring.
- Order management and fulfillment.
- Customer management.
- Coupon creation and management.
- Customer review moderation.

### 🔒 Security & Backend

- RESTful API architecture.
- JWT authentication and authorization.
- Password hashing with bcryptjs.
- Helmet security headers.
- CORS configuration with credentials.
- API rate limiting.
- Request validation using express-validator.
- Input sanitization.
- Centralized error handling.
- Backend-side price and inventory validation.

---

## 🧰 Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React.js, Vite, JavaScript |
| Styling | Tailwind CSS, CSS |
| Routing | React Router DOM |
| API Communication | Axios |
| State Management | React Context API |
| Notifications | React Hot Toast |
| Charts | Recharts |
| Icons | Lucide React |
| Backend | Node.js, Express.js |
| Database | MongoDB |
| ODM | Mongoose |
| Authentication | JWT, bcryptjs |
| Security | Helmet, CORS, Express Rate Limit |
| Validation | Express Validator |
| File Uploads | Multer, Cloudinary |
| Payments | Razorpay (Test Mode) |
| Scheduled Jobs | node-cron |
| Frontend Deployment | Vercel |
| Backend Deployment | Render |

---

## 🏗️ System Architecture

NexCart follows a client-server architecture.

```text
                 CUSTOMER / ADMIN
                        |
                        |
                 React Frontend
                  (Vite + React)
                        |
                        |
                   Axios API
                        |
                        |
                 Express Backend
                   (Node.js)
                        |
          +-------------+-------------+
          |             |             |
      REST APIs    Middleware     Controllers
          |             |             |
          +-------------+-------------+
                        |
                     Mongoose
                        |
                        |
                    MongoDB
```

The frontend communicates with the backend through RESTful APIs. The backend handles authentication, business logic, validation, database operations and payment verification.

---

## 📂 Project Structure

```text
NexCart/
│
├── backend/
│   ├── config/
│   │   ├── db.js
│   │   ├── cloudinary.js
│   │   └── razorpay.js
│   │
│   ├── controllers/
│   │
│   ├── middleware/
│   │   ├── authMiddleware.js
│   │   ├── errorMiddleware.js
│   │   ├── uploadMiddleware.js
│   │   └── validateMiddleware.js
│   │
│   ├── models/
│   │
│   ├── routes/
│   │
│   ├── services/
│   │
│   ├── utils/
│   │   └── seed.js
│   │
│   ├── uploads/
│   ├── app.js
│   ├── server.js
│   ├── package.json
│   └── .env.example
│
├── frontend/
│   ├── public/
│   │
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── admin/
│   │   │   ├── cart/
│   │   │   ├── common/
│   │   │   ├── layout/
│   │   │   └── products/
│   │   │
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── layouts/
│   │   ├── pages/
│   │   │   ├── admin/
│   │   │   ├── auth/
│   │   │   └── customer/
│   │   │
│   │   ├── services/
│   │   ├── utils/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── index.css
│   │
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── vercel.json
│   └── .env.example
│
├── .gitignore
├── README.md
└── DEPLOYMENT.md
```

---

## ⚙️ Installation & Local Setup

### 1. Prerequisites

Install the following before running the application:

- Node.js (v18 or later).
- npm.
- MongoDB Community Server.
- MongoDB Compass (recommended for database management).
- Git.

### 2. Clone the Repository

```bash
git clone https://github.com/Ravi-fcb/Ecommerce-Website-using-MERN-stack.git

cd Ecommerce-Website-using-MERN-stack
```

### 3. Start MongoDB

Make sure your local MongoDB server is running.

On macOS, if MongoDB Community Server is installed and available in your PATH:

```bash
mkdir -p ~/data/db
mongod --dbpath ~/data/db
```

Keep this terminal running.

Alternatively, use your configured MongoDB service.

Open MongoDB Compass and connect using:

```text
mongodb://127.0.0.1:27017
```

### 4. Configure the Backend

Open a new terminal:

```bash
cd backend
```

Create the environment file:

```bash
cp .env.example .env
```

Update `backend/.env`:

```env
PORT=5000

MONGODB_URI=mongodb://127.0.0.1:27017/nexcart

JWT_SECRET=replace_with_a_long_random_secret
JWT_EXPIRES_IN=7d

CLIENT_URL=http://localhost:5173

CLOUDINARY_CLOUD_NAME=your_cloudinary_cloud_name
CLOUDINARY_API_KEY=your_cloudinary_api_key
CLOUDINARY_API_SECRET=your_cloudinary_api_secret

RAZORPAY_KEY_ID=rzp_test_your_key_id
RAZORPAY_KEY_SECRET=your_razorpay_test_secret

NODE_ENV=development

ADMIN_EMAIL=admin@nexcart.com
ADMIN_PASSWORD=ChangeMe@12345
```

Generate a secure JWT secret using:

```bash
openssl rand -hex 32
```

Replace the placeholder with the generated value.

**Important:** Never commit your actual `.env` file or expose database credentials and API secrets.

### 5. Install Backend Dependencies

```bash
npm install
```

### 6. Seed the Database

```bash
npm run seed
```

The seed script initializes the database with sample application data, including:

- Product categories.
- Sample products.
- Demo customer account.
- Admin account.
- Sample coupons.
- Sample orders and reviews.

The seed script is designed to avoid recreating existing categories, products and coupons when run again.

### 7. Start the Backend Server

```bash
npm run dev
```

Backend server:

```text
http://localhost:5000
```

Health-check endpoint:

```text
http://localhost:5000/api/health
```

### 8. Configure the Frontend

Open a second terminal:

```bash
cd frontend
```

Create the environment file:

```bash
cp .env.example .env
```

Set the API URL in `frontend/.env`:

```env
VITE_API_URL=http://localhost:5000/api
```

### 9. Install Frontend Dependencies

```bash
npm install
```

### 10. Start the Frontend

```bash
npm run dev
```

Open the application:

**http://localhost:5173**

---

## 🔑 Demo Login Credentials

The database seed script creates demo accounts for testing.

| Account | Email | Password |
|---|---|---|
| Admin | Configured through `ADMIN_EMAIL` | Configured through `ADMIN_PASSWORD` |
| Customer | customer@nexcart.com | Customer@123 |

The default admin credentials in the seed script are:

```text
Email: admin@nexcart.com
Password: Admin@NexCart2026!
```

If you set custom admin credentials in `backend/.env`, use those instead.

**Note:** These are development/demo credentials. Change the default passwords before using the application in any shared or production environment.

### Sample Coupons

| Coupon Code | Discount | Minimum Order |
|---|---|---|
| WELCOME10 | 10% discount | ₹1,999 |
| NEXCART500 | ₹500 discount | ₹4,999 |

---

## 🔌 API Overview

The backend exposes RESTful endpoints under:

```text
http://localhost:5000/api
```

| Module | Endpoint | Purpose |
|---|---|---|
| Authentication | `/api/auth` | Registration, login, logout and password reset |
| Products | `/api/products` | Product listing and product details |
| Categories | `/api/categories` | Product category management |
| Cart | `/api/cart` | Shopping cart operations |
| Orders | `/api/orders` | Order creation and order management |
| Payments | `/api/payments` | Payment operations |
| Wishlist | `/api/wishlist` | Wishlist operations |
| Reviews | `/api/reviews` | Product reviews |
| Coupons | `/api/coupons` | Coupon validation and management |
| Addresses | `/api/addresses` | Customer address management |
| Admin | `/api/admin` | Administrative operations |

### Health Check

```http
GET /api/health
```

Returns the API service status.

### Products

```http
GET /api/products
GET /api/products/:id
```

The product listing endpoint supports backend-side product discovery and filtering.

Protected administrative routes require authentication and the appropriate user role.

---

## 💳 Payment Integration

NexCart includes Razorpay integration in test mode.

The backend handles:

- Payment order creation.
- Payment verification.
- HMAC-SHA256 signature validation.
- Payment status handling.

To enable Razorpay testing, configure your test credentials in `backend/.env`.

Without Razorpay credentials, real Razorpay payment processing is not configured. Do not use test credentials for live transactions.

---

## 🖼️ Image Uploads

NexCart supports product image uploads using Multer and Cloudinary.

- Cloudinary can be configured for cloud-based image storage.
- A local upload fallback is available when Cloudinary is not configured.

For production deployment, use persistent external image storage such as Cloudinary rather than relying on a temporary server filesystem.

---

## 🚀 Deployment

NexCart is structured for separate frontend and backend deployments.

| Component | Suggested Platform |
|---|---|
| React Frontend | Vercel |
| Express Backend | Render |
| Database | MongoDB |

### Frontend Deployment – Vercel

1. Import the GitHub repository into Vercel.
2. Set the project root directory to `frontend`.
3. Configure the environment variable:

```env
VITE_API_URL=https://your-backend-url/api
```

4. Deploy the application.

### Backend Deployment – Render

1. Create a new Web Service in Render.
2. Connect the GitHub repository.
3. Set the root directory to `backend`.
4. Configure the build command:

```bash
npm install
```

5. Configure the start command:

```bash
npm start
```

6. Add the required environment variables in Render.

Update the backend's `CLIENT_URL` to the deployed Vercel frontend URL.

### Database Deployment

A local MongoDB database running on your Mac is only accessible to your local environment.

For a remotely deployed backend, configure a cloud-hosted MongoDB database and update `MONGODB_URI` accordingly.

See [DEPLOYMENT.md](./DEPLOYMENT.md) for additional deployment instructions.

---

## 🧪 Development Commands

### Backend

Run from the `backend` directory.

| Command | Description |
|---|---|
| `npm install` | Install dependencies |
| `npm run dev` | Start development server with Nodemon |
| `npm start` | Start backend server |
| `npm run seed` | Populate the database with initial data |

### Frontend

Run from the `frontend` directory.

| Command | Description |
|---|---|
| `npm install` | Install dependencies |
| `npm run dev` | Start Vite development server |
| `npm run build` | Create production build |
| `npm run preview` | Preview production build locally |

---

## 🔮 Future Enhancements

Potential improvements for future versions include:

- Product recommendation engine.
- Advanced analytics and reporting.
- Email notifications for orders and account activities.
- Enhanced inventory forecasting.
- Automated testing and CI/CD workflows.
- Advanced customer loyalty and reward programs.
- Additional payment gateway integrations.

---

## 👨‍💻 Author

**Ravi Kiran Badipati**

- GitHub: [Ravi-fcb](https://github.com/Ravi-fcb)
- LinkedIn: [Ravi Kiran Badipati](https://www.linkedin.com/in/ravi-kiran-badipati-b21101291/)

---

## 📄 License

This project is available under the MIT License. See the [LICENSE](./LICENSE) file if one is included in the repository.

---

<p align="center">
  <strong>NexCart – Simplifying Online Shopping Through Technology.</strong>
</p>
