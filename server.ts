import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import express from 'express';
import { getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { GoogleGenAI, Type } from '@google/genai';
import Stripe from 'stripe';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function loadFirebaseProjectId(): string {
  if (process.env.FIREBASE_PROJECT_ID) {
    return process.env.FIREBASE_PROJECT_ID;
  }
  const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as { projectId?: string };
      if (parsed.projectId) return parsed.projectId;
    } catch {
      // ignore invalid json
    }
  }
  return '';
}

const FIREBASE_PROJECT_ID = loadFirebaseProjectId();
if (FIREBASE_PROJECT_ID && getApps().length === 0) {
  initializeApp({ projectId: FIREBASE_PROJECT_ID });
}

const EPHEMERAL_RECEIPT_SECRET = crypto.randomBytes(32).toString('hex');
function getReceiptSigningKey(): string {
  return process.env.PAYMENT_RECEIPT_SECRET || EPHEMERAL_RECEIPT_SECRET;
}

function signPaymentReceipt(payload: {
  paymentId: string;
  gateway: string;
  uid: string;
  planId: string;
  cycle: string;
  amountInr: number;
}): string {
  const canonical = `${payload.gateway}:${payload.paymentId}:${payload.uid}:${payload.planId}:${payload.cycle}:${payload.amountInr}`;
  return crypto.createHmac('sha256', getReceiptSigningKey()).update(canonical).digest('hex');
}

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120) || `pay_${Date.now()}`;
}

interface VerifiedUser {
  uid: string;
  email: string;
  name: string;
}

type AuthedRequest = express.Request & { authUser?: VerifiedUser };

const PLAN_PRICING: Record<
  string,
  { name: string; Monthly: { INR: number; USD: number }; Annual: { INR: number; USD: number } }
> = {
  essential: {
    name: 'SunMedX Essential',
    Monthly: { INR: 12000, USD: 149 },
    Annual: { INR: 120000, USD: 1490 },
  },
  professional: {
    name: 'SunMedX Professional',
    Monthly: { INR: 28000, USD: 349 },
    Annual: { INR: 280000, USD: 3490 },
  },
};

function computePeriodEndIso(cycle: 'Monthly' | 'Annual'): string {
  const days = cycle === 'Annual' ? 365 : 30;
  return new Date(Date.now() + days * 86_400_000).toISOString();
}

function resolveRequestOrigin(req: express.Request): string {
  const appUrl = (process.env.APP_URL || '').trim().replace(/\/+$/, '');
  if (appUrl.startsWith('http://') || appUrl.startsWith('https://')) {
    return appUrl;
  }
  const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'https').split(',')[0].trim();
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'localhost:3000').split(',')[0].trim();
  return `${proto}://${host}`;
}

async function requireFirebaseAuth(
  req: AuthedRequest,
  res: express.Response,
  next: express.NextFunction,
): Promise<void> {
  try {
    const authHeader = req.headers.authorization || '';
    const match = authHeader.match(/^Bearer\s+(.+)$/i);
    if (!match) {
      res.status(401).json({ error: 'Authorization bearer token is required.' });
      return;
    }
    if (!FIREBASE_PROJECT_ID) {
      res.status(500).json({ error: 'Firebase project configuration missing on server.' });
      return;
    }
    const decoded = await getAuth().verifyIdToken(match[1]);
    req.authUser = {
      uid: decoded.uid,
      email: decoded.email || '',
      name: typeof decoded.name === 'string' ? decoded.name : decoded.email || 'Engineer',
    };
    next();
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Invalid or expired session token.';
    res.status(401).json({ error: msg });
  }
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the server environment.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getStripeClient(): Stripe | null {
  const key = (process.env.STRIPE_SECRET_KEY || '').trim();
  if (!key) return null;
  return new Stripe(key);
}

function timingSafeHexEqual(a: string, b: string): boolean {
  try {
    const bufA = Buffer.from(a, 'utf8');
    const bufB = Buffer.from(b, 'utf8');
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

async function startServer() {
  const app = express();

  // Raw body webhook handler MUST be mounted BEFORE express.json() for Stripe signature verification
  app.post(
    '/api/payments/webhook',
    express.raw({ type: 'application/json' }),
    async (req, res) => {
      const rawBody = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : '';
      const stripeSig = req.headers['stripe-signature'];
      const razorpaySig = req.headers['x-razorpay-signature'];

      if (typeof stripeSig === 'string') {
        const stripe = getStripeClient();
        const whSecret = (process.env.STRIPE_WEBHOOK_SECRET || '').trim();
        if (!stripe || !whSecret) {
          res.status(503).json({ error: 'Stripe webhook secret not configured.' });
          return;
        }
        try {
          const event = stripe.webhooks.constructEvent(rawBody, stripeSig, whSecret);
          res.json({ received: true, type: event.type });
          return;
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Invalid Stripe webhook signature.';
          res.status(400).json({ error: msg });
          return;
        }
      }

      if (typeof razorpaySig === 'string') {
        const rzpWhSecret = (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim();
        if (!rzpWhSecret) {
          res.status(503).json({ error: 'Razorpay webhook secret not configured.' });
          return;
        }
        const expected = crypto.createHmac('sha256', rzpWhSecret).update(rawBody).digest('hex');
        if (!timingSafeHexEqual(expected, razorpaySig)) {
          res.status(400).json({ error: 'Invalid Razorpay webhook signature.' });
          return;
        }
        res.json({ received: true });
        return;
      }

      res.status(400).json({ error: 'Missing gateway signature header.' });
    },
  );

  app.use(express.json({ limit: '5mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      firebaseProjectId: Boolean(FIREBASE_PROJECT_ID),
      aiConfigured: Boolean((process.env.GEMINI_API_KEY || '').trim()),
      gateways: {
        stripe: Boolean((process.env.STRIPE_SECRET_KEY || '').trim()),
        razorpay: Boolean(
          (process.env.RAZORPAY_KEY_ID || '').trim() &&
            (process.env.RAZORPAY_KEY_SECRET || '').trim(),
        ),
      },
    });
  });

  // Public non-secret payment gateway availability
  app.get('/api/payments/config', (_req, res) => {
    const stripeEnabled = Boolean((process.env.STRIPE_SECRET_KEY || '').trim());
    const rzpKeyId = (process.env.RAZORPAY_KEY_ID || '').trim();
    const rzpSecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
    const razorpayEnabled = Boolean(rzpKeyId && rzpSecret);

    res.json({
      stripeEnabled,
      razorpayEnabled,
      razorpayKeyId: razorpayEnabled ? rzpKeyId : null,
      supportedCurrencies: ['INR', 'USD'],
    });
  });

  // Create server-verified payment checkout session or order
  app.post('/api/payments/create-checkout', requireFirebaseAuth, async (req: AuthedRequest, res) => {
    try {
      const user = req.authUser!;
      const gateway = req.body?.gateway === 'razorpay' ? 'razorpay' : 'stripe';
      const planId = String(req.body?.planId || '');
      const cycle = req.body?.cycle === 'Annual' ? 'Annual' : 'Monthly';
      const currency = req.body?.currency === 'USD' ? 'USD' : 'INR';

      const plan = PLAN_PRICING[planId];
      if (!plan) {
        res.status(400).json({
          error:
            planId === 'enterprise'
              ? 'Enterprise plans use custom institutional billing. Contact sales or choose Essential / Professional.'
              : 'Invalid subscription plan selected.',
        });
        return;
      }

      const amount = plan[cycle][currency];

      if (gateway === 'stripe') {
        const stripe = getStripeClient();
        if (!stripe) {
          res.status(503).json({
            configured: false,
            gateway: 'stripe',
            requiredSecrets: ['STRIPE_SECRET_KEY'],
            error:
              'Stripe checkout is not active yet because STRIPE_SECRET_KEY is not configured in server secrets.',
          });
          return;
        }

        const origin = resolveRequestOrigin(req);
        const session = await stripe.checkout.sessions.create({
          mode: 'payment',
          customer_email: user.email || undefined,
          line_items: [
            {
              quantity: 1,
              price_data: {
                currency: currency.toLowerCase(),
                unit_amount: amount * 100,
                product_data: {
                  name: `${plan.name} (${cycle} · ${currency})`,
                  description: `SunMedX Biomedical CMMS ${cycle} Hospital Subscription`,
                },
              },
            },
          ],
          metadata: {
            uid: user.uid,
            planId,
            cycle,
            currency,
            amount: String(amount),
          },
          success_url: `${origin}/billing?gateway=stripe&session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `${origin}/billing?cancelled=1`,
        });

        res.json({
          gateway: 'stripe',
          sessionId: session.id,
          url: session.url,
        });
        return;
      }

      // Razorpay order creation
      const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
      const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
      if (!keyId || !keySecret) {
        res.status(503).json({
          configured: false,
          gateway: 'razorpay',
          requiredSecrets: ['RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET'],
          error:
            'Razorpay checkout is not active yet because RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are not configured in server secrets.',
        });
        return;
      }

      const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${authHeader}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: amount * 100,
          currency,
          receipt: `smx_${user.uid.slice(0, 12)}_${Date.now()}`.slice(0, 40),
          notes: {
            uid: user.uid,
            planId,
            cycle,
            currency,
            amount: String(amount),
          },
        }),
      });
      const order = (await rzpRes.json()) as {
        id?: string;
        amount?: number;
        currency?: string;
        error?: { description?: string };
      };
      if (!rzpRes.ok || !order.id) {
        throw new Error(order.error?.description || 'Failed to create Razorpay order.');
      }

      res.json({
        gateway: 'razorpay',
        keyId,
        orderId: order.id,
        amountPaise: order.amount || amount * 100,
        currency: order.currency || currency,
        planId,
        cycle,
        prefill: {
          name: user.name,
          email: user.email,
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to start payment checkout.';
      res.status(500).json({ error: msg });
    }
  });

  // Verify Stripe Checkout Session server-side before subscription activation
  app.post('/api/payments/stripe/verify', requireFirebaseAuth, async (req: AuthedRequest, res) => {
    try {
      const user = req.authUser!;
      const sessionId = String(req.body?.sessionId || '').trim();
      if (!sessionId) {
        res.status(400).json({ error: 'Stripe sessionId is required.' });
        return;
      }
      const stripe = getStripeClient();
      if (!stripe) {
        res.status(503).json({ error: 'Stripe server credentials are not configured.' });
        return;
      }

      const checkoutSession = await stripe.checkout.sessions.retrieve(sessionId);
      if (checkoutSession.payment_status !== 'paid') {
        res.status(402).json({ error: 'Stripe payment has not been completed.' });
        return;
      }
      const meta = checkoutSession.metadata || {};
      if (meta.uid !== user.uid) {
        res.status(403).json({ error: 'Payment session belongs to another user account.' });
        return;
      }

      const planId = meta.planId === 'essential' ? 'essential' : 'professional';
      const cycle = meta.cycle === 'Annual' ? 'Annual' : 'Monthly';
      const currency = meta.currency === 'USD' ? 'USD' : 'INR';
      const expectedAmount = PLAN_PRICING[planId][cycle][currency];
      if (checkoutSession.amount_total !== expectedAmount * 100) {
        res.status(400).json({ error: 'Paid amount does not match plan pricing.' });
        return;
      }

      const paymentId = sanitizeId(
        typeof checkoutSession.payment_intent === 'string'
          ? checkoutSession.payment_intent
          : checkoutSession.id,
      );
      const receiptSignature = signPaymentReceipt({
        paymentId,
        gateway: 'stripe',
        uid: user.uid,
        planId,
        cycle,
        amountInr: expectedAmount,
      });

      res.json({
        verified: true,
        paymentId,
        orderId: sanitizeId(checkoutSession.id),
        gateway: 'stripe',
        planId,
        cycle,
        amountInr: expectedAmount,
        currency,
        currentPeriodEnd: computePeriodEndIso(cycle),
        receiptSignature,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to verify Stripe session.';
      res.status(500).json({ error: msg });
    }
  });

  // Verify Razorpay Payment Signature server-side before subscription activation
  app.post('/api/payments/razorpay/verify', requireFirebaseAuth, async (req: AuthedRequest, res) => {
    try {
      const user = req.authUser!;
      const orderId = String(req.body?.razorpay_order_id || '').trim();
      const paymentIdRaw = String(req.body?.razorpay_payment_id || '').trim();
      const signature = String(req.body?.razorpay_signature || '').trim();
      if (!orderId || !paymentIdRaw || !signature) {
        res.status(400).json({ error: 'Razorpay payment verification parameters are incomplete.' });
        return;
      }

      const keyId = (process.env.RAZORPAY_KEY_ID || '').trim();
      const keySecret = (process.env.RAZORPAY_KEY_SECRET || '').trim();
      if (!keyId || !keySecret) {
        res.status(503).json({ error: 'Razorpay server credentials are not configured.' });
        return;
      }

      const expectedSig = crypto
        .createHmac('sha256', keySecret)
        .update(`${orderId}|${paymentIdRaw}`)
        .digest('hex');
      if (!timingSafeHexEqual(expectedSig, signature)) {
        res.status(400).json({ error: 'Razorpay payment signature verification failed.' });
        return;
      }

      const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const orderRes = await fetch(`https://api.razorpay.com/v1/orders/${encodeURIComponent(orderId)}`, {
        headers: { Authorization: `Basic ${authHeader}` },
      });
      const order = (await orderRes.json()) as {
        amount?: number;
        currency?: string;
        notes?: { uid?: string; planId?: string; cycle?: string; currency?: string };
      };
      if (!orderRes.ok || order.notes?.uid !== user.uid) {
        res.status(403).json({ error: 'Order ownership verification failed.' });
        return;
      }

      const planId = order.notes?.planId === 'essential' ? 'essential' : 'professional';
      const cycle = order.notes?.cycle === 'Annual' ? 'Annual' : 'Monthly';
      const currency =
        order.notes?.currency === 'USD' || order.currency === 'USD' ? 'USD' : 'INR';
      const expectedAmount = PLAN_PRICING[planId][cycle][currency];
      if (order.amount !== expectedAmount * 100) {
        res.status(400).json({ error: 'Order amount mismatch.' });
        return;
      }

      const paymentId = sanitizeId(paymentIdRaw);
      const receiptSignature = signPaymentReceipt({
        paymentId,
        gateway: 'razorpay',
        uid: user.uid,
        planId,
        cycle,
        amountInr: expectedAmount,
      });

      res.json({
        verified: true,
        paymentId,
        orderId: sanitizeId(orderId),
        gateway: 'razorpay',
        planId,
        cycle,
        amountInr: expectedAmount,
        currency,
        currentPeriodEnd: computePeriodEndIso(cycle),
        receiptSignature,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to verify Razorpay payment.';
      res.status(500).json({ error: msg });
    }
  });

  // Gemini AI: Generate Fleet Briefing
  app.post('/api/ai/briefing', requireFirebaseAuth, async (req, res) => {
    try {
      const ai = getAiClient();
      const payload = req.body;
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Generate a concise, clinical-engineering executive briefing from these exact hospital fleet metrics and open alerts. Do not invent any metrics, device tags, or counts not present in the input.\n\nINPUT:\n${JSON.stringify(payload, null, 2)}`,
        config: {
          systemInstruction:
            'You are the SunMedX Biomedical Engineering Operations Analyst. Write crisp, plain-English clinical engineering briefings grounded strictly in the JSON metrics provided. Avoid marketing fluff.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              headline: {
                type: Type.STRING,
                description: 'A single-sentence factual headline summarizing fleet readiness and top exception.',
              },
              summary: {
                type: Type.STRING,
                description: '2-3 concise sentences citing exact uptime, MTBF, open critical repairs, and overdue items.',
              },
              priorities: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Exactly 3 concrete next actions naming specific asset tags and departments.',
              },
            },
            required: ['headline', 'summary', 'priorities'],
          },
        },
      });

      const parsed = JSON.parse((response.text ?? '{}').trim()) as {
        headline: string;
        summary: string;
        priorities: string[];
      };

      res.json({
        headline: parsed.headline,
        summary: parsed.summary,
        priorities: Array.isArray(parsed.priorities) ? parsed.priorities : [],
        metrics_snapshot: JSON.stringify(payload?.metrics || {}),
        generated_at: new Date().toISOString(),
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to generate fleet briefing.';
      res.status(500).json({ error: message });
    }
  });

  // Gemini AI: Generate Maintenance & Compliance Proposals
  app.post('/api/ai/proposals', requireFirebaseAuth, async (req, res) => {
    try {
      const ai = getAiClient();
      const fleetContext = req.body?.context || {};

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `Analyze this hospital biomedical fleet dataset and propose 2 concrete, non-duplicate operational actions (e.g., calibration dispatch, PPM rescheduling, 60601-1 safety re-test, or preventive work order). Only reference real equipment IDs and asset tags from the input.\n\nDATASET:\n${JSON.stringify(fleetContext, null, 2)}`,
        config: {
          systemInstruction:
            'You are a senior biomedical engineer reviewing NABH HCO 5th/6th edition compliance, NABL calibration schedules, and IS/IEC 60601-1 electrical safety logs.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                category: {
                  type: Type.STRING,
                  description: 'One of: PPM Schedule, Calibration, Safety Verification, Work Order',
                },
                asset_tag: { type: Type.STRING },
                rationale: { type: Type.STRING },
                recommended_action: { type: Type.STRING },
                confidence: { type: Type.INTEGER },
              },
              required: ['title', 'category', 'asset_tag', 'rationale', 'recommended_action', 'confidence'],
            },
          },
        },
      });

      const items = JSON.parse((response.text ?? '[]').trim()) as unknown[];
      res.json({ items });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to generate proposals.';
      res.status(500).json({ error: message });
    }
  });

  // Gemini AI: Biomedical Engineering Assistant Chat
  app.post('/api/ai/assistant', requireFirebaseAuth, async (req, res) => {
    try {
      const ai = getAiClient();
      const { messages, fleetSummary } = req.body as {
        messages: Array<{ role: 'user' | 'assistant'; content: string }>;
        fleetSummary: string;
      };
      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: 'Message history is required.' });
        return;
      }

      const transcript = messages
        .map((m) => `${m.role === 'user' ? 'Engineer' : 'SunMedX Assistant'}: ${m.content}`)
        .join('\n\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `LIVE HOSPITAL FLEET SNAPSHOT:\n${fleetSummary}\n\nCONVERSATION:\n${transcript}\n\nRespond clearly to the engineer's latest question using only verified facts from the fleet snapshot above plus established NABH HCO 5th/6th edition, NABL traceability, and IS/IEC 60601-1 standards.`,
        config: {
          systemInstruction:
            'You are the SunMedX Biomedical Assistant inside a hospital Clinical Engineering CMMS. Give structured, practical, concise engineering guidance referencing exact asset tags, work order numbers, NABL certificates, and 60601-1 measurements from the provided fleet snapshot. Use plain markdown lists when helpful.',
        },
      });

      res.json({ reply: response.text ?? 'No response generated.' });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Assistant request failed.';
      res.status(500).json({ error: message });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`SunMedX Biomedical server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
