import type { BillingCycle, PlanId } from '../types/cmms.ts';

export type PaymentCurrency = 'INR' | 'USD';

export interface PlanSpec {
  id: PlanId;
  name: string;
  tagline: string;
  monthly: number | null;
  annual: number | null;
  monthlyUsd: number | null;
  annualUsd: number | null;
  assetLimit: number | null;
  seats: number | null;
  highlighted?: boolean;
  features: string[];
}

export const PLANS: PlanSpec[] = [
  {
    id: 'essential',
    name: 'Essential',
    tagline: 'Single-site nursing homes & specialty centres',
    monthly: 12000,
    annual: 120000,
    monthlyUsd: 149,
    annualUsd: 1490,
    assetLimit: 250,
    seats: 5,
    features: [
      'Up to 250 medical assets & printable history cards',
      'Breakdown work orders, downtime hours & MTBF rollups',
      'Frequency-based PPM schedule & overdue alerts',
      'NABL calibration & IS/IEC 60601-1 safety register',
    ],
  },
  {
    id: 'professional',
    name: 'Professional',
    tagline: 'NABH-accredited multi-bed hospitals & clinical teams',
    monthly: 28000,
    annual: 280000,
    monthlyUsd: 349,
    annualUsd: 3490,
    assetLimit: 1000,
    seats: 20,
    highlighted: true,
    features: [
      'Up to 1,000 medical assets across departments',
      'AI fleet briefings, maintenance proposals & biomedical assistant',
      'NABH HCO 5th & 6th Edition incident RCA & compliance pack',
      'Bulk CSV registry import & department downtime extracts',
    ],
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    tagline: 'Multi-hospital groups & regional clinical engineering networks',
    monthly: null,
    annual: null,
    monthlyUsd: null,
    annualUsd: null,
    assetLimit: null,
    seats: null,
    features: [
      'Unlimited medical assets & biomedical engineering seats',
      'Group-wide compliance benchmarks & custom SLA workflows',
      'Dedicated onboarding & hospital ERP / HIS data migration',
      'Priority support with custom GST / PO billing cycles',
    ],
  },
];

export function formatPlanINR(amount: number | null): string {
  if (amount === null) return 'Custom';
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function formatPlanCurrency(
  amount: number | null,
  currency: PaymentCurrency = 'INR',
): string {
  if (amount === null) return 'Custom';
  if (currency === 'USD') {
    return `$${amount.toLocaleString('en-US')}`;
  }
  return `₹${amount.toLocaleString('en-IN')}`;
}

export function formatPlanPrice(
  plan: PlanSpec,
  cycle: BillingCycle,
  currency: PaymentCurrency = 'INR',
): string {
  if (currency === 'USD') {
    const val = cycle === 'Annual' ? plan.annualUsd : plan.monthlyUsd;
    return formatPlanCurrency(val, 'USD');
  }
  const val = cycle === 'Annual' ? plan.annual : plan.monthly;
  return formatPlanCurrency(val, 'INR');
}

export function remainingTrialDays(trialEndsAt?: string | null): number {
  if (!trialEndsAt) return 0;
  const end = new Date(trialEndsAt).getTime();
  if (Number.isNaN(end)) return 0;
  return Math.max(0, Math.ceil((end - Date.now()) / 86_400_000));
}
