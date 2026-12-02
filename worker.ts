import firebaseConfig from './firebase-applet-config.json';

interface AssetsFetcher {
  fetch(request: Request): Promise<Response>;
}

export interface WorkerEnv {
  ASSETS: AssetsFetcher;
  GEMINI_API_KEY?: string;
  APP_URL?: string;
  FIREBASE_PROJECT_ID?: string;
  STRIPE_SECRET_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  RAZORPAY_KEY_ID?: string;
  RAZORPAY_KEY_SECRET?: string;
  RAZORPAY_WEBHOOK_SECRET?: string;
  PAYMENT_RECEIPT_SECRET?: string;
}

interface VerifiedUser {
  uid: string;
  email: string;
  name: string;
}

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

let ephemeralKeyBytes: Uint8Array | null = null;

function getEphemeralKeyBytes(): Uint8Array {
  if (!ephemeralKeyBytes) {
    ephemeralKeyBytes = crypto.getRandomValues(new Uint8Array(32));
  }
  return ephemeralKeyBytes;
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120) || `pay_${Date.now()}`;
}

function computePeriodEndIso(cycle: 'Monthly' | 'Annual'): string {
  const days = cycle === 'Annual' ? 365 : 30;
  return new Date(Date.now() + days * 86_400_000).toISOString();
}

function base64UrlToUint8Array(b64url: string): Uint8Array {
  const b64 = b64url.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((b64url.length + 3) % 4);
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes;
}

function toHex(buf: ArrayBuffer): string {
  return Array.from(new Uint8Array(buf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function timingSafeStringEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function hmacSha256Hex(secretBytes: Uint8Array, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    secretBytes.buffer.slice(secretBytes.byteOffset, secretBytes.byteOffset + secretBytes.byteLength) as ArrayBuffer,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(message));
  return toHex(sig);
}

async function signReceipt(env: WorkerEnv, payload: {
  paymentId: string;
  gateway: string;
  uid: string;
  planId: string;
  cycle: string;
  amountInr: number;
}): Promise<string> {
  const secretBytes = env.PAYMENT_RECEIPT_SECRET
    ? new TextEncoder().encode(env.PAYMENT_RECEIPT_SECRET)
    : getEphemeralKeyBytes();
  const canonical = `${payload.gateway}:${payload.paymentId}:${payload.uid}:${payload.planId}:${payload.cycle}:${payload.amountInr}`;
  return hmacSha256Hex(secretBytes, canonical);
}

let cachedJwks: { keys: Array<JsonWebKey & { kid?: string }>; expiresAt: number } | null = null;

async function fetchFirebaseJwks(): Promise<Array<JsonWebKey & { kid?: string }>> {
  if (cachedJwks && cachedJwks.expiresAt > Date.now()) {
    return cachedJwks.keys;
  }
  const res = await fetch(
    'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com',
  );
  if (!res.ok) {
    throw new Error('Unable to fetch Firebase public verification keys.');
  }
  const body = (await res.json()) as { keys?: Array<JsonWebKey & { kid?: string }> };
  const keys = body.keys || [];
  cachedJwks = { keys, expiresAt: Date.now() + 3600 * 1000 };
  return keys;
}

async function verifyFirebaseBearerToken(request: Request, env: WorkerEnv): Promise<VerifiedUser> {
  const header = request.headers.get('authorization') || '';
  const match = header.match(/^Bearer\s+(.+)$/i);
  if (!match) {
    throw new Error('Authorization bearer token is required.');
  }
  const token = match[1];
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new Error('Malformed Firebase ID token.');
  }
  const [headerB64, payloadB64, sigB64] = parts;
  const headerJson = JSON.parse(new TextDecoder().decode(base64UrlToUint8Array(headerB64))) as {
    alg?: string;
    kid?: string;
  };
  if (headerJson.alg !== 'RS256' || !headerJson.kid) {
    throw new Error('Unsupported token signature algorithm.');
  }

  const jwks = await fetchFirebaseJwks();
  const jwk = jwks.find((k) => k.kid === headerJson.kid);
  if (!jwk) {
    throw new Error('Token signing key not found.');
  }

  const cryptoKey = await crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify'],
  );
  const signedData = new TextEncoder().encode(`${headerB64}.${payloadB64}`);
  const sigBytes = base64UrlToUint8Array(sigB64);
  const valid = await crypto.subtle.verify(
    'RSASSA-PKCS1-v1_5',
    cryptoKey,
    sigBytes.buffer.slice(sigBytes.byteOffset, sigBytes.byteOffset + sigBytes.byteLength) as ArrayBuffer,
    signedData,
  );
  if (!valid) {
    throw new Error('Invalid Firebase ID token signature.');
  }

  const claims = JSON.parse(new TextDecoder().decode(base64UrlToUint8Array(payloadB64))) as {
    aud?: string;
    iss?: string;
    sub?: string;
    exp?: number;
    email?: string;
    name?: string;
  };
  const projectId = env.FIREBASE_PROJECT_ID || firebaseConfig.projectId;
  const nowSec = Math.floor(Date.now() / 1000);

  if (claims.aud !== projectId) throw new Error('Token audience mismatch.');
  if (claims.iss !== `https://securetoken.google.com/${projectId}`) {
    throw new Error('Token issuer mismatch.');
  }
  if (!claims.sub || typeof claims.sub !== 'string') throw new Error('Missing subject.');
  if (!claims.exp || claims.exp <= nowSec) throw new Error('Firebase ID token expired.');

  return {
    uid: claims.sub,
    email: claims.email || '',
    name: claims.name || claims.email || 'Engineer',
  };
}

function resolveOrigin(request: Request, env: WorkerEnv): string {
  const configured = (env.APP_URL || '').trim().replace(/\/+$/, '');
  if (configured.startsWith('http://') || configured.startsWith('https://')) {
    return configured;
  }
  return new URL(request.url).origin;
}

async function callGemini(env: WorkerEnv, body: Record<string, unknown>): Promise<string> {
  const apiKey = (env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in Cloudflare Worker secrets.');
  }
  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-4-hydrogen:generateContent`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
        'User-Agent': 'aistudio-build',
      },
      body: JSON.stringify(body),
    },
  );
  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    error?: { message?: string };
  };
  if (!res.ok) {
    throw new Error(data.error?.message || 'Gemini API request failed.');
  }
  return data.candidates?.[0]?.content?.parts?.[0]?.text || '';
}

async function handleApi(request: Request, env: WorkerEnv): Promise<Response> {
  const url = new URL(request.url);
  const pathname = url.pathname;
  const method = request.method.toUpperCase();

  if (pathname === '/api/health' && method === 'GET') {
    const projectId = env.FIREBASE_PROJECT_ID || firebaseConfig.projectId;
    return jsonResponse({
      ok: true,
      firebaseProjectId: Boolean(projectId),
      aiConfigured: Boolean((env.GEMINI_API_KEY || '').trim()),
      gateways: {
        stripe: Boolean((env.STRIPE_SECRET_KEY || '').trim()),
        razorpay: Boolean(
          (env.RAZORPAY_KEY_ID || '').trim() && (env.RAZORPAY_KEY_SECRET || '').trim(),
        ),
      },
    });
  }

  if (pathname === '/api/payments/config' && method === 'GET') {
    const stripeEnabled = Boolean((env.STRIPE_SECRET_KEY || '').trim());
    const rzpKeyId = (env.RAZORPAY_KEY_ID || '').trim();
    const rzpSecret = (env.RAZORPAY_KEY_SECRET || '').trim();
    const razorpayEnabled = Boolean(rzpKeyId && rzpSecret);

    return jsonResponse({
      stripeEnabled,
      razorpayEnabled,
      razorpayKeyId: razorpayEnabled ? rzpKeyId : null,
      supportedCurrencies: ['INR', 'USD'],
    });
  }

  if (pathname === '/api/payments/webhook' && method === 'POST') {
    const rawBody = await request.text();
    const stripeSig = request.headers.get('stripe-signature');
    const rzpSig = request.headers.get('x-razorpay-signature');

    if (stripeSig) {
      const secret = (env.STRIPE_WEBHOOK_SECRET || '').trim();
      if (!secret) return jsonResponse({ error: 'Stripe webhook secret not configured.' }, 503);
      const parts = Object.fromEntries(
        stripeSig.split(',').map((kv) => {
          const [k, v] = kv.split('=');
          return [k, v];
        }),
      );
      if (!parts.t || !parts.v1) {
        return jsonResponse({ error: 'Invalid stripe-signature header.' }, 400);
      }
      const expected = await hmacSha256Hex(
        new TextEncoder().encode(secret),
        `${parts.t}.${rawBody}`,
      );
      if (!timingSafeStringEqual(expected, parts.v1)) {
        return jsonResponse({ error: 'Stripe webhook signature mismatch.' }, 400);
      }
      return jsonResponse({ received: true });
    }

    if (rzpSig) {
      const secret = (env.RAZORPAY_WEBHOOK_SECRET || '').trim();
      if (!secret) return jsonResponse({ error: 'Razorpay webhook secret not configured.' }, 503);
      const expected = await hmacSha256Hex(new TextEncoder().encode(secret), rawBody);
      if (!timingSafeStringEqual(expected, rzpSig)) {
        return jsonResponse({ error: 'Razorpay webhook signature mismatch.' }, 400);
      }
      return jsonResponse({ received: true });
    }

    return jsonResponse({ error: 'Missing gateway signature header.' }, 400);
  }

  // All remaining /api/* endpoints require verified Firebase ID token
  let authUser: VerifiedUser;
  try {
    authUser = await verifyFirebaseBearerToken(request, env);
  } catch (err) {
    return jsonResponse(
      { error: err instanceof Error ? err.message : 'Unauthorized' },
      401,
    );
  }

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;

  if (pathname === '/api/payments/create-checkout' && method === 'POST') {
    const gateway = body.gateway === 'razorpay' ? 'razorpay' : 'stripe';
    const planId = String(body.planId || '');
    const cycle = body.cycle === 'Annual' ? 'Annual' : 'Monthly';
    const currency = body.currency === 'USD' ? 'USD' : 'INR';
    const plan = PLAN_PRICING[planId];
    if (!plan) {
      return jsonResponse({ error: 'Invalid or quote-only subscription plan selected.' }, 400);
    }
    const amount = plan[cycle][currency];

    if (gateway === 'stripe') {
      const stripeKey = (env.STRIPE_SECRET_KEY || '').trim();
      if (!stripeKey) {
        return jsonResponse(
          {
            configured: false,
            gateway: 'stripe',
            requiredSecrets: ['STRIPE_SECRET_KEY'],
            error: 'STRIPE_SECRET_KEY is not configured in Cloudflare Worker secrets.',
          },
          503,
        );
      }
      const origin = resolveOrigin(request, env);
      const params = new URLSearchParams({
        mode: 'payment',
        success_url: `${origin}/billing?gateway=stripe&session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/billing?cancelled=1`,
        'line_items[0][quantity]': '1',
        'line_items[0][price_data][currency]': currency.toLowerCase(),
        'line_items[0][price_data][unit_amount]': String(amount * 100),
        'line_items[0][price_data][product_data][name]': `${plan.name} (${cycle} · ${currency})`,
        'line_items[0][price_data][product_data][description]': `SunMedX Biomedical CMMS ${cycle} Hospital Subscription`,
        'metadata[uid]': authUser.uid,
        'metadata[planId]': planId,
        'metadata[cycle]': cycle,
        'metadata[currency]': currency,
        'metadata[amount]': String(amount),
      });
      if (authUser.email) {
        params.set('customer_email', authUser.email);
      }

      const stripeRes = await fetch('https://api.stripe.com/v1/checkout/sessions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${stripeKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
      });
      const session = (await stripeRes.json()) as {
        id?: string;
        url?: string;
        error?: { message?: string };
      };
      if (!stripeRes.ok || !session.id) {
        return jsonResponse({ error: session.error?.message || 'Stripe checkout failed.' }, 500);
      }
      return jsonResponse({ gateway: 'stripe', sessionId: session.id, url: session.url });
    }

    const rzpKeyId = (env.RAZORPAY_KEY_ID || '').trim();
    const rzpSecret = (env.RAZORPAY_KEY_SECRET || '').trim();
    if (!rzpKeyId || !rzpSecret) {
      return jsonResponse(
        {
          configured: false,
          gateway: 'razorpay',
          requiredSecrets: ['RAZORPAY_KEY_ID', 'RAZORPAY_KEY_SECRET'],
          error: 'RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are not configured in Cloudflare Worker secrets.',
        },
        503,
      );
    }
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${btoa(`${rzpKeyId}:${rzpSecret}`)}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amount * 100,
        currency,
        receipt: `smx_${authUser.uid.slice(0, 12)}_${Date.now()}`.slice(0, 40),
        notes: { uid: authUser.uid, planId, cycle, currency, amount: String(amount) },
      }),
    });
    const order = (await rzpRes.json()) as {
      id?: string;
      amount?: number;
      currency?: string;
      error?: { description?: string };
    };
    if (!rzpRes.ok || !order.id) {
      return jsonResponse({ error: order.error?.description || 'Razorpay order failed.' }, 500);
    }
    return jsonResponse({
      gateway: 'razorpay',
      keyId: rzpKeyId,
      orderId: order.id,
      amountPaise: order.amount || amount * 100,
      currency: order.currency || currency,
      planId,
      cycle,
      prefill: { name: authUser.name, email: authUser.email },
    });
  }

  if (pathname === '/api/payments/stripe/verify' && method === 'POST') {
    const stripeKey = (env.STRIPE_SECRET_KEY || '').trim();
    if (!stripeKey) return jsonResponse({ error: 'Stripe is not configured.' }, 503);
    const sessionId = String(body.sessionId || '').trim();
    if (!sessionId) return jsonResponse({ error: 'sessionId is required.' }, 400);

    const sRes = await fetch(
      `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
      { headers: { Authorization: `Bearer ${stripeKey}` } },
    );
    const s = (await sRes.json()) as {
      id?: string;
      payment_status?: string;
      payment_intent?: string;
      amount_total?: number;
      metadata?: { uid?: string; planId?: string; cycle?: string; currency?: string };
    };
    if (!sRes.ok || s.payment_status !== 'paid') {
      return jsonResponse({ error: 'Stripe payment not completed.' }, 402);
    }
    if (s.metadata?.uid !== authUser.uid) {
      return jsonResponse({ error: 'Session belongs to another user.' }, 403);
    }
    const planId = s.metadata?.planId === 'essential' ? 'essential' : 'professional';
    const cycle = s.metadata?.cycle === 'Annual' ? 'Annual' : 'Monthly';
    const currency = s.metadata?.currency === 'USD' ? 'USD' : 'INR';
    const expectedAmount = PLAN_PRICING[planId][cycle][currency];
    if (s.amount_total !== expectedAmount * 100) {
      return jsonResponse({ error: 'Amount mismatch.' }, 400);
    }
    const paymentId = sanitizeId(s.payment_intent || s.id || sessionId);
    const receiptSignature = await signReceipt(env, {
      paymentId,
      gateway: 'stripe',
      uid: authUser.uid,
      planId,
      cycle,
      amountInr: expectedAmount,
    });
    return jsonResponse({
      verified: true,
      paymentId,
      orderId: sanitizeId(s.id || sessionId),
      gateway: 'stripe',
      planId,
      cycle,
      amountInr: expectedAmount,
      currency,
      currentPeriodEnd: computePeriodEndIso(cycle),
      receiptSignature,
    });
  }

  if (pathname === '/api/payments/razorpay/verify' && method === 'POST') {
    const rzpKeyId = (env.RAZORPAY_KEY_ID || '').trim();
    const rzpSecret = (env.RAZORPAY_KEY_SECRET || '').trim();
    if (!rzpKeyId || !rzpSecret) {
      return jsonResponse({ error: 'Razorpay is not configured.' }, 503);
    }
    const orderId = String(body.razorpay_order_id || '').trim();
    const payIdRaw = String(body.razorpay_payment_id || '').trim();
    const signature = String(body.razorpay_signature || '').trim();
    if (!orderId || !payIdRaw || !signature) {
      return jsonResponse({ error: 'Incomplete Razorpay verification fields.' }, 400);
    }
    const expectedSig = await hmacSha256Hex(
      new TextEncoder().encode(rzpSecret),
      `${orderId}|${payIdRaw}`,
    );
    if (!timingSafeStringEqual(expectedSig, signature)) {
      return jsonResponse({ error: 'Razorpay signature mismatch.' }, 400);
    }
    const oRes = await fetch(`https://api.razorpay.com/v1/orders/${encodeURIComponent(orderId)}`, {
      headers: { Authorization: `Basic ${btoa(`${rzpKeyId}:${rzpSecret}`)}` },
    });
    const order = (await oRes.json()) as {
      amount?: number;
      currency?: string;
      notes?: { uid?: string; planId?: string; cycle?: string; currency?: string };
    };
    if (!oRes.ok || order.notes?.uid !== authUser.uid) {
      return jsonResponse({ error: 'Order ownership mismatch.' }, 403);
    }
    const planId = order.notes?.planId === 'essential' ? 'essential' : 'professional';
    const cycle = order.notes?.cycle === 'Annual' ? 'Annual' : 'Monthly';
    const currency =
      order.notes?.currency === 'USD' || order.currency === 'USD' ? 'USD' : 'INR';
    const expectedAmount = PLAN_PRICING[planId][cycle][currency];
    if (order.amount !== expectedAmount * 100) {
      return jsonResponse({ error: 'Order amount mismatch.' }, 400);
    }
    const paymentId = sanitizeId(payIdRaw);
    const receiptSignature = await signReceipt(env, {
      paymentId,
      gateway: 'razorpay',
      uid: authUser.uid,
      planId,
      cycle,
      amountInr: expectedAmount,
    });
    return jsonResponse({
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
  }

  if (pathname === '/api/ai/briefing' && method === 'POST') {
    const rawText = await callGemini(env, {
      systemInstruction: {
        parts: [
          {
            text: 'You are the SunMedX Biomedical Engineering Operations Analyst. Write crisp, plain-English clinical engineering briefings grounded strictly in the JSON metrics provided.',
          },
        ],
      },
      contents: [
        {
          parts: [
            {
              text: `Generate a concise, clinical-engineering executive briefing from these exact hospital fleet metrics and open alerts. Return strict JSON with keys headline (string), summary (string), and priorities (array of 3 strings).\n\nINPUT:\n${JSON.stringify(body, null, 2)}`,
            },
          ],
        },
      ],
      generationConfig: {
        responseMimeType: 'application/json',
      },
    });
    const parsed = JSON.parse(rawText || '{}') as {
      headline?: string;
      summary?: string;
      priorities?: string[];
    };
    return jsonResponse({
      headline: parsed.headline || 'Fleet briefing',
      summary: parsed.summary || '',
      priorities: Array.isArray(parsed.priorities) ? parsed.priorities : [],
      metrics_snapshot: JSON.stringify(body.metrics || {}),
      generated_at: new Date().toISOString(),
    });
  }

  if (pathname === '/api/ai/proposals' && method === 'POST') {
    const rawText = await callGemini(env, {
      systemInstruction: {
        parts: [
          {
            text: 'You are a senior biomedical engineer reviewing NABH HCO 5th/6th edition compliance, NABL calibration schedules, and IS/IEC 60601-1 electrical safety logs.',
          },
        ],
      },
      contents: [
        {
          parts: [
            {
              text: `Analyze this hospital biomedical fleet dataset and propose 2 concrete operational actions as a JSON array of objects with title, category (PPM Schedule | Calibration | Safety Verification | Work Order), asset_tag, rationale, recommended_action, confidence.\n\nDATASET:\n${JSON.stringify(body.context || {}, null, 2)}`,
            },
          ],
        },
      ],
      generationConfig: {
        responseMimeType: 'application/json',
      },
    });
    const items = JSON.parse(rawText || '[]') as unknown[];
    return jsonResponse({ items });
  }

  if (pathname === '/api/ai/assistant' && method === 'POST') {
    const messages = Array.isArray(body.messages)
      ? (body.messages as Array<{ role: string; content: string }>)
      : [];
    if (messages.length === 0) {
      return jsonResponse({ error: 'Message history is required.' }, 400);
    }
    const transcript = messages
      .map((m) => `${m.role === 'user' ? 'Engineer' : 'SunMedX Assistant'}: ${m.content}`)
      .join('\n\n');
    const reply = await callGemini(env, {
      systemInstruction: {
        parts: [
          {
            text: 'You are the SunMedX Biomedical Assistant inside a hospital Clinical Engineering CMMS. Give structured, practical, concise engineering guidance referencing exact asset tags, work order numbers, NABL certificates, and 60601-1 measurements from the provided fleet snapshot.',
          },
        ],
      },
      contents: [
        {
          parts: [
            {
              text: `LIVE HOSPITAL FLEET SNAPSHOT:\n${String(body.fleetSummary || '')}\n\nCONVERSATION:\n${transcript}`,
            },
          ],
        },
      ],
    });
    return jsonResponse({ reply: reply || 'No response generated.' });
  }

  return jsonResponse({ error: 'API route not found.' }, 404);
}

export default {
  async fetch(request: Request, env: WorkerEnv): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      try {
        return await handleApi(request, env);
      } catch (err) {
        return jsonResponse(
          { error: err instanceof Error ? err.message : 'Internal worker error.' },
          500,
        );
      }
    }
    return env.ASSETS.fetch(request);
  },
};
