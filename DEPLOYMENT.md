# NexCart Deployment Guide

This guide covers deploying **NexCart** to production using **MongoDB Atlas**, **Cloudinary**, **Razorpay (Test Mode)**, **Render** (backend), and **Vercel** (frontend).

---

## 1. Database Setup — MongoDB Atlas

1. Sign in to [MongoDB Atlas](https://www.mongodb.com/atlas) and create a free **M0 Sandbox** cluster.
2. Under **Database Access**, create a database user with `readWrite` privileges on your database.
3. Under **Network Access**, add `0.0.0.0/0` (required for Render dynamic outbound IPs) or restrict to your Render outbound IP addresses on paid plans.
4. Click **Connect → Drivers** and copy your SRV connection string:
   ```text
   mongodb+srv://<username>:<password>@<cluster>.mongodb.net/nexcart?retryWrites=true&w=majority
   ```
   *(Atlas M0 runs as a replica set, so NexCart's `runWithTransaction` helper will automatically use multi-document MongoDB transactions.)*

---

## 2. Image Storage Setup — Cloudinary

1. Create a free account at [Cloudinary](https://cloudinary.com/).
2. Copy your **Cloud Name**, **API Key**, and **API Secret** from the Dashboard.
3. Add them to your backend environment variables:
   - `CLOUDINARY_CLOUD_NAME`
   - `CLOUDINARY_API_KEY`
   - `CLOUDINARY_API_SECRET`

---

## 3. Payment Gateway — Razorpay (Test Mode)

1. Sign in to the [Razorpay Dashboard](https://dashboard.razorpay.com/) and ensure the top toggle is set to **Test Mode**.
2. Go to **Settings → API Keys → Generate Test Key**.
3. Add `RAZORPAY_KEY_ID` (`rzp_test_...`) and `RAZORPAY_KEY_SECRET` to your **backend** environment variables only.
4. **Never** put `RAZORPAY_KEY_SECRET` into `frontend/.env` or any `VITE_` variable.

---

## 4. Backend Deployment — Render

1. Push the `NexCart` repository to GitHub/GitLab.
2. In [Render](https://render.com/), create a **New Web Service** connected to your repository.
3. Configure service settings:
   - **Root Directory**: `backend`
   - **Environment**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Health Check Path**: `/api/health`
4. Add Environment Variables in Render:
   - `NODE_ENV=production`
   - `PORT=5000` (Render overrides this automatically; `server.js` listens on `process.env.PORT` bound to `0.0.0.0`)
   - `MONGODB_URI=<your-atlas-srv-uri>`
   - `JWT_SECRET=<generate-64-char-random-string>`
   - `JWT_EXPIRES_IN=7d`
   - `CLIENT_URL=https://<your-vercel-domain>.vercel.app`
   - `CLOUDINARY_CLOUD_NAME=...`
   - `CLOUDINARY_API_KEY=...`
   - `CLOUDINARY_API_SECRET=...`
   - `RAZORPAY_KEY_ID=rzp_test_...`
   - `RAZORPAY_KEY_SECRET=...`
   - `ADMIN_EMAIL=admin@yourdomain.com`
   - `ADMIN_PASSWORD=<strong-unique-admin-password>`
5. After the first deploy succeeds, run the idempotent seed script once from Render's Shell tab (or locally pointing at Atlas `MONGODB_URI`):
   ```bash
   npm run seed
   ```

### Free-Tier Notes (Render)
- Render free instances spin down after ~15 minutes of inactivity; the first request after sleep may take 30–50 seconds.
- Ephemeral local disk on Render resets on deploy/restart, so always configure **Cloudinary** in production instead of relying on `/uploads`.

---

## 5. Frontend Deployment — Vercel

1. In [Vercel](https://vercel.com/), import your repository.
2. Configure project settings:
   - **Root Directory**: `frontend`
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Add Environment Variable:
   - `VITE_API_URL=https://<your-render-service>.onrender.com/api`
4. `frontend/vercel.json` is preconfigured to rewrite all SPA routes to `/index.html`.
5. After Vercel assigns your production URL, verify `CLIENT_URL` on Render matches that exact `https://...vercel.app` origin (with no trailing slash) so CORS and HTTP-only cookies work properly.

---

## 6. Post-Deployment Verification Checklist

- [ ] `GET https://<render-url>/api/health` returns `{ "status": "healthy" }`
- [ ] Storefront loads categories and seeded products
- [ ] Registration, login, and logout set/clear the HTTP-only `nexcart_token` cookie across origins
- [ ] Cart persistence, coupon application, and Razorpay Test Mode signature verification succeed
- [ ] Admin login (`ADMIN_EMAIL`) opens `/admin` with live dashboard charts and product CRUD
