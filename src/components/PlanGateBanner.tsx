import { CreditCard, Lock } from 'lucide-react';
import { Link } from '../lib/router.tsx';

export function PlanGateBanner({
  feature,
  reason,
  requiredPlan = 'Professional',
}: {
  feature: string;
  reason?: string;
  requiredPlan?: string;
}) {
  return (
    <div className="rounded-sm border border-amber-200 bg-amber-50 p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-sm bg-amber-100 text-amber-800">
            <Lock className="h-4 w-4" />
          </div>
          <div>
            <div className="font-mono text-[10px] uppercase tracking-[0.06em] text-amber-800">
              Subscription required · {requiredPlan} tier
            </div>
            <h3 className="mt-1 font-heading text-[15px] font-semibold text-[#0F172A]">
              {feature} is locked on your current plan
            </h3>
            <p className="mt-1 text-[13px] leading-[1.5] text-slate-600">
              {reason ||
                `Activate or upgrade to the ${requiredPlan} plan to unlock ${feature.toLowerCase()} for your hospital biomedical team.`}
            </p>
          </div>
        </div>
        <Link
          to="/billing"
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-sm bg-[#0369A1] px-4 text-[13px] font-medium text-white hover:bg-[#075985] whitespace-nowrap"
        >
          <CreditCard className="h-3.5 w-3.5" />
          Manage subscription
        </Link>
      </div>
    </div>
  );
}
