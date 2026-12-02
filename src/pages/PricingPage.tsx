import { useState } from 'react';
import { ArrowRight, Check, Globe2, IndianRupee } from 'lucide-react';
import { PLANS, type PaymentCurrency, formatPlanPrice } from '../data/plans.ts';
import { Link } from '../lib/router.tsx';
import { PublicFooter, PublicHeader } from './LandingPage.tsx';

const FAQS = [
  {
    q: 'How does the 14-day trial work?',
    a: 'A new workspace starts on the Professional plan for 14 days with the full feature set — the AI assistant, bulk registry import and every report. No card is needed to begin.',
  },
  {
    q: 'Which Indian & International payment methods are supported?',
    a: 'Indian hospitals (INR) can pay via Razorpay (UPI, NetBanking, RuPay, domestic cards) or Stripe India with GST invoicing. International teams (USD) pay via Stripe International cards.',
  },
  {
    q: 'What is your refund and cancellation policy?',
    a: 'Cancel anytime during your 14-day trial at zero charge. Initial paid activations carry a 7-day onboarding guarantee under our Refund Policy, with automatic RBI/card-network reversals on failed captures.',
  },
  {
    q: 'Is our hospital data isolated?',
    a: 'Every workspace holds its own records in Cloud Firestore with strict tenant ownership isolation, so staff only ever access the hospital fleet they belong to.',
  },
];

export function PricingPage() {
  const [cycle, setCycle] = useState<'Monthly' | 'Annual'>('Monthly');
  const [currency, setCurrency] = useState<PaymentCurrency>('INR');

  return (
    <div className="min-h-screen bg-white font-body text-[#0F172A]">
      <PublicHeader />

      <section className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
        <div className="mx-auto max-w-[1200px] px-5 py-14 lg:px-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <span className="label-micro text-[#0369A1]">Plans &amp; licensing</span>
              <h1
                className="mt-2 font-heading text-[36px] font-bold leading-[1.15] tracking-[-0.025em]"
                style={{ textWrap: 'balance' }}
              >
                Predictable pricing for Indian &amp; international hospitals
              </h1>
              <p className="mt-2 max-w-xl text-[14.5px] leading-[1.55] text-slate-600">
                Every plan includes printable equipment history cards, breakdown downtime tracking,
                NABL calibration logs, and IS/IEC 60601-1 safety records.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <div className="inline-flex rounded-sm border border-[#E2E8F0] bg-white p-1">
                <button
                  type="button"
                  onClick={() => setCurrency('INR')}
                  className={`inline-flex items-center gap-1 rounded-sm px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.04em] transition-colors whitespace-nowrap ${
                    currency === 'INR'
                      ? 'bg-[#0369A1] text-white'
                      : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  <IndianRupee className="h-3 w-3" />
                  India (INR)
                </button>
                <button
                  type="button"
                  onClick={() => setCurrency('USD')}
                  className={`inline-flex items-center gap-1 rounded-sm px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.04em] transition-colors whitespace-nowrap ${
                    currency === 'USD'
                      ? 'bg-[#0D9488] text-white'
                      : 'text-slate-600 hover:text-[#0F172A]'
                  }`}
                >
                  <Globe2 className="h-3 w-3" />
                  Global (USD)
                </button>
              </div>

              <div className="inline-flex rounded-sm border border-[#E2E8F0] bg-white p-1">
                {(['Monthly', 'Annual'] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setCycle(option)}
                    className={`rounded-sm px-3.5 py-1.5 font-mono text-[11px] uppercase tracking-[0.05em] transition-colors whitespace-nowrap shrink-0 ${
                      cycle === option
                        ? 'bg-[#0F172A] text-white'
                        : 'text-slate-600 hover:text-[#0F172A]'
                    }`}
                  >
                    {option}
                    {option === 'Annual' ? ' · Save 2 mo' : ''}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {PLANS.map((plan) => {
              const highlighted = Boolean(plan.highlighted);
              return (
                <div
                  key={plan.id}
                  className={`flex flex-col rounded-sm border bg-white ${
                    highlighted
                      ? 'border-t-2 border-t-[#0369A1] border-[#0369A1] shadow-[0_8px_24px_-16px_rgba(3,105,161,0.35)]'
                      : 'border-[#E2E8F0]'
                  }`}
                >
                  <div className="border-b border-[#E2E8F0] px-5 py-5">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-heading text-[16px] font-semibold text-[#0F172A]">
                        {plan.name}
                      </h2>
                      {highlighted && (
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.06em] text-[#0369A1]">
                          Most chosen
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[12.5px] leading-[1.5] text-slate-500">{plan.tagline}</p>
                    <div className="mt-4 flex items-baseline gap-1.5">
                      <span className="font-heading text-[28px] font-bold tracking-[-0.02em] text-[#0F172A] font-mono">
                        {formatPlanPrice(plan, cycle, currency)}
                      </span>
                      {plan.monthly !== null && (
                        <span className="font-mono text-[11px] uppercase tracking-[0.05em] text-slate-500">
                          / {cycle === 'Annual' ? 'year' : 'month'}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 font-mono text-[10.5px] uppercase tracking-[0.05em] text-slate-400">
                      {plan.assetLimit ? `Up to ${plan.assetLimit} assets` : 'Unlimited assets'}
                      {plan.seats ? ` · ${plan.seats} engineers` : ' · Unlimited engineers'}
                    </p>
                  </div>

                  <ul className="flex-1 space-y-2.5 px-5 py-4">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex gap-2 text-[13px] leading-[1.45] text-slate-600">
                        <Check
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#10B981]"
                          strokeWidth={2.4}
                        />
                        {feat}
                      </li>
                    ))}
                  </ul>

                  <div className="px-5 pb-5">
                    <Link
                      to="/register"
                      className={`inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-sm text-[13.5px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                        highlighted
                          ? 'bg-[#0369A1] text-white hover:bg-[#075985]'
                          : 'border border-[#CBD5E1] text-[#0F172A] hover:bg-[#F8FAFC]'
                      }`}
                    >
                      {plan.monthly === null ? 'Request a quote' : 'Start 14-day trial'}
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>

          <p className="mt-6 text-center text-[12.5px] text-slate-500">
            {currency === 'INR'
              ? 'INR payments settle via Razorpay or Stripe India (18% GST applicable).'
              : 'USD payments settle via Stripe International for non-Indian hospitals.'}{' '}
            Read our{' '}
            <Link to="/terms" className="font-medium text-[#0369A1] hover:underline">
              Terms
            </Link>
            ,{' '}
            <Link to="/privacy" className="font-medium text-[#0369A1] hover:underline">
              Privacy Policy
            </Link>
            , and{' '}
            <Link to="/refund-policy" className="font-medium text-[#0369A1] hover:underline">
              Refund Policy
            </Link>
            .
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1200px] px-5 py-14 lg:px-8">
        <h2 className="font-heading text-[22px] font-bold tracking-[-0.02em] text-[#0F172A]">
          Common questions
        </h2>
        <div className="mt-6 grid gap-6 md:grid-cols-2">
          {FAQS.map((item) => (
            <div key={item.q} className="rounded-sm border border-[#E2E8F0] bg-white p-5">
              <h3 className="font-heading text-[15px] font-semibold text-[#0F172A]">{item.q}</h3>
              <p className="mt-2 text-[13.5px] leading-[1.6] text-slate-600">{item.a}</p>
            </div>
          ))}
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
