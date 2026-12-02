# SunMedX Biomedical CMMS

Hospital Biomedical Engineering CMMS for NABH HCO 5th & 6th Edition, NABL calibration traceability, IS/IEC 60601-1 electrical safety, Firebase authentication & Firestore persistence, and server-verified Stripe / Razorpay subscriptions.

## Local Development

```bash
npm install
npm run dev
```

Runs on `http://localhost:3000`. Configure server-side environment variables in `.env` (never commit `.env`):
- `GEMINI_API_KEY`
- `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` (optional, for Stripe Checkout)
- `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET` (optional, for Razorpay Checkout)
- `APP_URL`

## Firebase Rules

Security rules live in `firestore.rules` and are validated with ESLint:

```bash
npx eslint firestore.rules
```

## GitHub & Cloudflare Workers Deployment

1. **Push to GitHub**:
   Make sure the repository root contains `package.json`, `wrangler.jsonc`, `worker.ts`, `index.html`, `firebase-applet-config.json`, `firestore.rules`, and `src/`.

   ```bash
   git init
   git add .
   git commit -m "SunMedX Biomedical CMMS"
   git branch -M main
   git remote add origin <your-github-repo-url>
   git push -u origin main
   ```

2. **Cloudflare Workers Builds Settings** (when deploying from GitHub):
   - **Build command**: `npm install && npm run build`
   - **Deploy command**: `npx wrangler deploy`
   - **Root directory**: `/` (the directory containing `wrangler.jsonc` and `package.json`)

   Note: `wrangler.jsonc` also defines a `build.command` hook so running `npx wrangler deploy` alone automatically installs missing dependencies and builds `./dist` before deploying.

3. **Configure Cloudflare Worker Secrets** (all credentials remain strictly server-side):

   ```bash
   npx wrangler secret put GEMINI_API_KEY
   npx wrangler secret put STRIPE_SECRET_KEY
   npx wrangler secret put STRIPE_WEBHOOK_SECRET
   npx wrangler secret put RAZORPAY_KEY_ID
   npx wrangler secret put RAZORPAY_KEY_SECRET
   npx wrangler secret put RAZORPAY_WEBHOOK_SECRET
   npx wrangler secret put APP_URL
   ```
