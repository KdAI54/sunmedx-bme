import { useEffect, useState } from 'react';
import {
  Check,
  CreditCard,
  ExternalLink,
  Globe2,
  IndianRupee,
  Loader2,
  Receipt,
  ShieldAlert,
} from 'lucide-react';
import { PageHeader } from '../components/PageHeader.tsx';
import { StatusTag } from '../components/StatusTag.tsx';
import { useCmms } from '../context/CmmsContext.tsx';
import {
  PLANS,
  type PaymentCurrency,
  formatPlanCurrency,
  formatPlanPrice,
} from '../lib/plans.ts';
import { formatDate } from '../lib/cmms.ts';
import { Link } from '../lib/router.tsx';
import type { BillingCycle, PlanId } from '../types/cmms.ts';

interface PaymentGatewayConfig {
  stripeEnabled: boolean;
  razorpayEnabled: boolean;
  razorpayKeyId: string | null;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  if (typeof window !== 'undefined' && window.Razorpay) {
    return Promise.resolve(true);
  }
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function BillingPage() {
  const {
    assets,
    session,
    subscription,
    payments,
    getIdToken,
    activatePaidSubscription,
  } = useCmms();

  const [cycle, setCycle] = useState<BillingCycle>(subscription.cycle || 'Monthly');
  const [currency, setCurrency] = useState<PaymentCurrency>('INR');
  const [gateway, setGateway] = useState<'stripe' | 'razorpay'>('razorpay');
  const [gwConfig, setGwConfig] = useState<PaymentGatewayConfig | null>(null);
  const [busyPlan, setBusyPlan] = useState<PlanId | null>(null);
  const [verifying, setVerifying] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const activePlan = PLANS.find((p) => p.id === subscription.planId) || PLANS[1];
  const assetLimit = subscription.assetLimit;
  const usagePct = assetLimit ? Math.min(100, Math.round((assets.length / assetLimit) * 100)) : 0;

  useEffect(() => {
    let active = true;
    fetch('/api/payments/config')
      .then((r) => r.json())
      .then((cfg: PaymentGatewayConfig) => {
        if (!active) return;
        setGwConfig(cfg);
        if (cfg.stripeEnabled && !cfg.razorpayEnabled) {
          setGateway('stripe');
        } else if (cfg.razorpayEnabled) {
          setGateway('razorpay');
        }
      })
      .catch(() => {
        // leave null on offline error
      });
    return () => {
      active = false;
    };
  }, []);

  // Automatically pick best gateway when user toggles Indian (INR) vs International (USD)
  const handleCurrencyChange = (next: PaymentCurrency) => {
    setCurrency(next);
    if (next === 'USD' && gwConfig?.stripeEnabled) {
      setGateway('stripe');
    } else if (next === 'INR' && gwConfig?.razorpayEnabled) {
      setGateway('razorpay');
    }
  };

  // Verify Stripe Checkout redirect callback cleanly
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const gw = params.get('gateway');
    const sessionId = params.get('session_id');
    const cancelled = params.get('cancelled');

    if (cancelled) {
      setNotice('Checkout was cancelled. Your current workspace records remain unchanged.');
      window.history.replaceState({}, '', '/billing');
      return;
    }

    if (gw === 'stripe' && sessionId && session) {
      let ignore = false;
      (async () => {
        setVerifying(true);
        setError('');
        try {
          const token = await getIdToken();
          const res = await fetch('/api/payments/stripe/verify', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({ sessionId }),
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data?.error || 'Stripe verification failed.');
          if (!ignore && data.verified) {
            await activatePaidSubscription({
              paymentId: data.paymentId,
              orderId: data.orderId,
              gateway: 'stripe',
              planId: data.planId,
              cycle: data.cycle,
              amountInr: data.amountInr,
              currency: data.currency,
              currentPeriodEnd: data.currentPeriodEnd,
              receiptSignature: data.receiptSignature,
            });
            setNotice(
              `Subscription activated on ${data.planId.toUpperCase()} (${data.cycle} · ${data.currency}). Receipt ${data.paymentId} saved.`,
            );
          }
        } catch (err) {
          if (!ignore) {
            setError(err instanceof Error ? err.message : 'Unable to verify Stripe payment.');
          }
        } finally {
          if (!ignore) {
            setVerifying(false);
            window.history.replaceState({}, '', '/billing');
          }
        }
      })();
      return () => {
        ignore = true;
      };
    }
  }, [session, getIdToken, activatePaidSubscription]);

  const handleSubscribe = async (planId: PlanId) => {
    if (planId === 'enterprise') {
      setNotice(
        'Enterprise licensing includes multi-site SSO, DPDP/HIPAA DPA, and custom SLA. Contact billing@sunmedx.org.',
      );
      return;
    }

    setBusyPlan(planId);
    setError('');
    setNotice('');

    try {
      const token = await getIdToken();
      const res = await fetch('/api/payments/create-checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ gateway, planId, cycle, currency }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.error || 'Unable to start payment checkout.');
      }

      if (json.gateway === 'stripe' && json.url) {
        window.location.assign(json.url);
        return;
      }

      if (json.gateway === 'razorpay' && json.orderId && json.keyId) {
        const loaded = await loadRazorpayScript();
        if (!loaded || !window.Razorpay) {
          throw new Error('Could not load Razorpay Checkout script. Check network connectivity.');
        }

        const rzp = new window.Razorpay({
          key: json.keyId,
          amount: json.amountPaise,
          currency: json.currency || currency,
          name: 'SunMedX Biomedical',
          description: `${planId.toUpperCase()} · ${cycle} (${currency})`,
          order_id: json.orderId,
          prefill: json.prefill || {},
          theme: { color: '#0369A1' },
          handler: async (response: {
            razorpay_payment_id: string;
            razorpay_order_id: string;
            razorpay_signature: string;
          }) => {
            setVerifying(true);
            setError('');
            try {
              const verifyToken = await getIdToken();
              const vRes = await fetch('/api/payments/razorpay/verify', {
                method: 'POST',
                headers: {
                  'Content-Type': 'application/json',
                  Authorization: `Bearer ${verifyToken}`,
                },
                body: JSON.stringify({
                  ...response,
                  planId,
                  cycle,
                  currency,
                }),
              });
              const vData = await vRes.json();
              if (!vRes.ok) {
                throw new Error(vData?.error || 'Razorpay payment verification failed.');
              }
              await activatePaidSubscription({
                paymentId: vData.paymentId,
                orderId: vData.orderId,
                gateway: 'razorpay',
                planId: vData.planId,
                cycle: vData.cycle,
                amountInr: vData.amountInr,
                currency: vData.currency,
                currentPeriodEnd: vData.currentPeriodEnd,
                receiptSignature: vData.receiptSignature,
              });
              setNotice(
                `Payment verified and ${vData.planId.toUpperCase()} (${vData.cycle} · ${vData.currency}) subscription activated.`,
              );
            } catch (err) {
              setError(err instanceof Error ? err.message : 'Payment verification failed.');
            } finally {
              setVerifying(false);
            }
          },
        });
        rzp.open();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Checkout request failed.');
    } finally {
      setBusyPlan(null);
    }
  };

  const anyGatewayConfigured = Boolean(gwConfig?.stripeEnabled || gwConfig?.razorpayEnabled);

  const statusTagLabel =
    subscription.effectiveStatus === 'active'
      ? 'Active'
      : subscription.effectiveStatus === 'trialing'
        ? 'Scheduled'
        : 'Overdue';

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Workspace subscription"
        title="Billing & plan"
        description="Manage Indian (INR) and International (USD) hospital licensing, server-verified checkout, and compliance capacity."
      />

      {gwConfig && !anyGatewayConfigured && (
        <div className="rounded-sm border border-amber-200 bg-amber-50 p-4 text-[13px] text-amber-900">
          <div className="flex items-start gap-2.5">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <div>
              <div className="font-semibold">Payment gateway credentials pending on server</div>
              <p className="mt-1 text-amber-800">
                Add <code className="font-mono text-[12px]">STRIPE_SECRET_KEY</code> or{' '}
                <code className="font-mono text-[12px]">RAZORPAY_KEY_ID</code> +{' '}
                <code className="font-mono text-[12px]">RAZORPAY_KEY_SECRET</code> to your server-side
                secrets (AI Studio Secrets or Cloudflare Worker secrets) to activate live checkout.
              </p>
            </div>
          </div>
        </div>
      )}

      {verifying && (
        <div className="flex items-center gap-2 rounded-sm border border-sky-200 bg-sky-50 px-4 py-3 text-[13px] text-[#0369A1]">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>Verifying payment with gateway server and updating subscription…</span>
        </div>
      )}

      {error && (
        <div className="rounded-sm border border-red-200 bg-red-50 px-4 py-2.5 text-[13px] text-red-700">
          {error}
        </div>
      )}

      {notice && (
        <div className="rounded-sm border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-[13px] text-emerald-800">
          {notice}
        </div>
      )}

      <section className="grid gap-5 lg:grid-cols-12">
        <div className="rounded-sm border border-[#E2E8F0] border-t-2 border-t-[#0369A1] bg-white p-5 lg:col-span-7">
          <div className="flex items-start justify-between gap-4 border-b border-[#E2E8F0] pb-4">
            <div>
              <div className="label-micro">Current plan</div>
              <h2 className="mt-1 font-heading text-[22px] font-bold text-[#0F172A]">
                {activePlan.name}
              </h2>
              <p className="mt-0.5 text-[13px] text-slate-500">{activePlan.tagline}</p>
            </div>
            <StatusTag value={statusTagLabel} />
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
              <div className="label-micro">
                {subscription.effectiveStatus === 'active' ? 'Billing cycle' : 'Trial status'}
              </div>
              <div className="mt-1 font-mono text-[16px] font-semibold text-[#0F172A]">
                {subscription.effectiveStatus === 'active'
                  ? `${subscription.cycle} · ${subscription.daysRemaining}d left`
                  : subscription.effectiveStatus === 'trialing'
                    ? `${subscription.daysRemaining} days remaining`
                    : 'Trial ended'}
              </div>
              <div className="mt-0.5 text-[11.5px] text-slate-500">
                {subscription.effectiveStatus === 'active'
                  ? `Renews ${formatDate(subscription.currentPeriodEnd)}`
                  : subscription.effectiveStatus === 'trialing'
                    ? `Ends ${formatDate(subscription.trialEndsAt)}`
                    : 'Activate Essential or Professional to resume writes'}
              </div>
            </div>

            <div className="rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
              <div className="label-micro">Asset register usage</div>
              <div className="mt-1 font-mono text-[16px] font-semibold text-[#0F172A]">
                {assets.length} {assetLimit ? `/ ${assetLimit} assets` : 'assets (Unlimited)'}
              </div>
              {assetLimit && (
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className={`h-full rounded-full ${
                      usagePct >= 95 ? 'bg-red-600' : 'bg-[#0D9488]'
                    }`}
                    style={{ width: `${usagePct}%` }}
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="rounded-sm border border-[#E2E8F0] border-t-2 border-t-[#0D9488] bg-white p-5 lg:col-span-5">
          <div className="flex items-center gap-2 border-b border-[#E2E8F0] pb-3">
            <CreditCard className="h-4 w-4 text-[#0D9488]" />
            <span className="label-micro text-[#0F172A]">Region &amp; gateway settings</span>
          </div>
          <dl className="mt-4 space-y-3 text-[13px]">
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Facility</dt>
              <dd className="font-medium text-[#0F172A] text-right">
                {session?.hospital_name || 'SunMedX Hospital'}
              </dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Account</dt>
              <dd className="font-mono text-[12px] text-slate-700 truncate">{session?.email}</dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-500">Billing region</dt>
              <dd className="inline-flex rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] p-0.5">
                <button
                  type="button"
                  onClick={() => handleCurrencyChange('INR')}
                  className={`inline-flex items-center gap-1 rounded-sm px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.04em] ${
                    currency === 'INR' ? 'bg-[#0369A1] text-white' : 'text-slate-600'
                  }`}
                >
                  <IndianRupee className="h-2.5 w-2.5" />
                  India (INR)
                </button>
                <button
                  type="button"
                  onClick={() => handleCurrencyChange('USD')}
                  className={`inline-flex items-center gap-1 rounded-sm px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.04em] ${
                    currency === 'USD' ? 'bg-[#0D9488] text-white' : 'text-slate-600'
                  }`}
                >
                  <Globe2 className="h-2.5 w-2.5" />
                  Global (USD)
                </button>
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-slate-500">Gateway</dt>
              <dd className="inline-flex rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] p-0.5">
                {(['razorpay', 'stripe'] as const).map((gw) => (
                  <button
                    key={gw}
                    type="button"
                    onClick={() => setGateway(gw)}
                    className={`rounded-sm px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.05em] ${
                      gateway === gw ? 'bg-[#0F172A] text-white' : 'text-slate-600'
                    }`}
                  >
                    {gw}
                  </button>
                ))}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <h2 className="font-heading text-[18px] font-bold text-[#0F172A]">Available tiers</h2>
        <div className="inline-flex rounded-sm border border-[#E2E8F0] bg-white p-1">
          {(['Monthly', 'Annual'] as const).map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setCycle(opt)}
              className={`rounded-sm px-3 py-1 font-mono text-[10.5px] uppercase tracking-[0.05em] transition-colors ${
                cycle === opt ? 'bg-[#0F172A] text-white' : 'text-slate-600'
              }`}
            >
              {opt}
              {opt === 'Annual' ? ' · Save 2 mo' : ''}
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {PLANS.map((plan) => {
          const isCurrentPaid =
            subscription.effectiveStatus === 'active' &&
            plan.id === subscription.planId &&
            cycle === subscription.cycle;
          const isBusy = busyPlan === plan.id;

          return (
            <div
              key={plan.id}
              className={`flex flex-col rounded-sm border bg-white p-5 ${
                plan.id === activePlan.id
                  ? 'border-[#0369A1] border-t-2 border-t-[#0369A1]'
                  : 'border-[#E2E8F0]'
              }`}
            >
              <div className="flex items-center justify-between">
                <h3 className="font-heading text-[16px] font-semibold">{plan.name}</h3>
                {isCurrentPaid && <StatusTag value="Active" />}
              </div>
              <div className="mt-3 font-heading text-[24px] font-bold font-mono">
                {formatPlanPrice(plan, cycle, currency)}
                {plan.monthly !== null && (
                  <span className="ml-1 text-[11px] font-normal text-slate-500">
                    / {cycle === 'Annual' ? 'year' : 'month'}
                  </span>
                )}
              </div>
              <ul className="mt-4 flex-1 space-y-2 border-t border-[#E2E8F0] pt-4 text-[12.5px] text-slate-600">
                {plan.features.map((f) => (
                  <li key={f} className="flex gap-2">
                    <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#10B981]" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                disabled={isCurrentPaid || isBusy || verifying}
                onClick={() => handleSubscribe(plan.id)}
                className={`mt-5 inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-sm text-[13px] font-medium transition-colors ${
                  isCurrentPaid
                    ? 'border border-[#E2E8F0] bg-[#F8FAFC] text-slate-400'
                    : 'bg-[#0369A1] text-white hover:bg-[#075985] disabled:opacity-60'
                }`}
              >
                {isBusy ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    Starting {gateway}…
                  </>
                ) : isCurrentPaid ? (
                  'Active plan'
                ) : plan.monthly === null ? (
                  'Request institutional quote'
                ) : (
                  <>
                    Pay via {gateway === 'stripe' ? 'Stripe' : 'Razorpay'} ({currency})
                    <ExternalLink className="h-3.5 w-3.5" />
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>

      <section className="rounded-sm border border-[#E2E8F0] bg-white p-4 text-[12.5px] leading-[1.6] text-slate-600">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <strong className="text-[#0F172A]">Payment Compliance &amp; Settlement:</strong>{' '}
            {currency === 'INR'
              ? 'Indian INR payments support UPI, NetBanking, RuPay, and domestic cards via Razorpay/Stripe India (18% GST applicable; RBI 5–7 business day reversal on failed captures).'
              : 'International USD payments settle via Stripe International cards under export-of-services terms (5–10 business days card-network refund settlement).'}
          </div>
          <div className="flex items-center gap-3 font-medium text-[#0369A1] whitespace-nowrap">
            <Link to="/privacy" className="hover:underline">
              Privacy Policy
            </Link>
            <Link to="/terms" className="hover:underline">
              Terms
            </Link>
            <Link to="/refund-policy" className="hover:underline">
              Refund Policy
            </Link>
          </div>
        </div>
      </section>

      {payments.length > 0 && (
        <section className="overflow-hidden rounded-sm border border-[#E2E8F0] bg-white">
          <header className="flex items-center gap-2 border-b border-[#E2E8F0] px-4 py-3">
            <Receipt className="h-4 w-4 text-[#0369A1]" />
            <span className="label-micro text-[#0F172A]">Verified payment receipts</span>
          </header>
          <div className="scroll-thin overflow-x-auto">
            <table className="w-full min-w-[680px] text-left text-[12.5px]">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC] font-mono text-[10px] uppercase text-slate-500">
                  <th className="px-4 py-2.5">Receipt ID</th>
                  <th className="px-4 py-2.5">Gateway</th>
                  <th className="px-4 py-2.5">Plan</th>
                  <th className="px-4 py-2.5">Amount</th>
                  <th className="px-4 py-2.5">Date</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {payments.map((p) => (
                  <tr key={p.paymentId} className="hover:bg-[#F8FAFC]">
                    <td className="px-4 py-2.5 font-mono text-[11.5px]">{p.paymentId}</td>
                    <td className="px-4 py-2.5 uppercase font-mono text-[11px]">{p.gateway}</td>
                    <td className="px-4 py-2.5 capitalize">
                      {p.planId} ({p.cycle})
                    </td>
                    <td className="px-4 py-2.5 font-mono">
                      {formatPlanCurrency(p.amountInr, p.currency === 'USD' ? 'USD' : 'INR')}
                    </td>
                    <td className="px-4 py-2.5 font-mono text-[11px] text-slate-500">
                      {formatDate(p.createdAtIso)}
                    </td>
                    <td className="px-4 py-2.5">
                      <StatusTag value="Active" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
