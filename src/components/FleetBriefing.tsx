import { useState } from 'react';
import { Loader2, RefreshCw, Sparkles } from 'lucide-react';
import { useCmms } from '../context/CmmsContext.tsx';
import { formatDateTime } from '../lib/cmms.ts';
import { buildBriefingPayload, type FleetMetrics } from '../lib/metrics.ts';
import type { Equipment, WorkOrder } from '../types/cmms.ts';

const TONE_ACCENT = {
  critical: {
    text: 'text-rose-700',
    tag: 'Alert',
    bar: 'bg-[#E11D48]',
    topBorder: 'border-t-2 border-t-[#E11D48]',
  },
  warning: {
    text: 'text-amber-700',
    tag: 'Watch',
    bar: 'bg-[#F59E0B]',
    topBorder: 'border-t-2 border-t-[#F59E0B]',
  },
  ok: {
    text: 'text-emerald-700',
    tag: 'Nominal',
    bar: 'bg-[#10B981]',
    topBorder: 'border-t-2 border-t-[#10B981]',
  },
  info: {
    text: 'text-[#0369A1]',
    tag: 'Active',
    bar: 'bg-[#0284C7]',
    topBorder: 'border-t-2 border-t-[#0284C7]',
  },
  insight: {
    text: 'text-indigo-700',
    tag: 'Measured',
    bar: 'bg-[#4F46E5]',
    topBorder: 'border-t-2 border-t-[#4F46E5]',
  },
  neutral: {
    text: 'text-slate-600',
    tag: 'Standby',
    bar: 'bg-slate-400',
    topBorder: 'border-t-2 border-t-slate-300',
  },
};

export function KpiCard({
  label,
  value,
  unit,
  sub,
  tone = 'info',
  className = '',
}: {
  label: string;
  value: string | number;
  unit?: string;
  sub?: string;
  tone?: keyof typeof TONE_ACCENT;
  className?: string;
}) {
  const style = TONE_ACCENT[tone];
  return (
    <div className={`relative bg-white px-4 py-4 sm:px-5 ${style.topBorder} ${className}`}>
      <div className="flex items-start justify-between gap-3">
        <span className="label-micro">{label}</span>
        <span className={`font-mono text-[10px] font-medium uppercase ${style.text}`}>
          {style.tag}
        </span>
      </div>
      <div className="mt-3 flex items-baseline gap-1.5">
        <span className="kpi-value text-[32px] font-bold leading-none text-[#0F172A]">
          {value}
        </span>
        {unit && <span className="font-mono text-[12px] text-slate-500">{unit}</span>}
      </div>
      {sub && (
        <div className="mt-2.5 flex items-center gap-2 font-mono text-[10.5px] uppercase tracking-[0.05em] text-slate-500">
          <span className={`h-1.5 w-3 rounded-[1px] ${style.bar}`} />
          <span>{sub}</span>
        </div>
      )}
    </div>
  );
}

export function FleetBriefingCard({
  metrics,
  assets,
  workOrders,
}: {
  metrics: FleetMetrics;
  assets: Equipment[];
  workOrders: WorkOrder[];
}) {
  const { briefings, subscription, generateBriefing } = useCmms();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const latest = briefings[0] || null;

  const handleGenerate = async () => {
    if (!subscription.hasProFeatures) {
      setError('Upgrade to Professional to generate new AI fleet briefings.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const payload = buildBriefingPayload(metrics, assets, workOrders);
      await generateBriefing(payload);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Briefing could not be generated.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-sm border border-[#E2E8F0] bg-white">
      <header className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-3.5 w-3.5 text-[#0369A1]" />
          <span className="label-micro text-[#0F172A]">Fleet briefing</span>
        </div>
        <button
          type="button"
          onClick={handleGenerate}
          disabled={busy || !subscription.hasProFeatures}
          className="inline-flex items-center gap-1.5 rounded-sm border border-[#E2E8F0] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.05em] text-slate-600 transition-colors hover:bg-[#F8FAFC] disabled:opacity-50"
        >
          {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
          {latest ? 'Regenerate' : 'Generate'}
        </button>
      </header>

      <div className="px-4 py-4">
        {error && <p className="mb-2 text-[12.5px] text-red-600">{error}</p>}
        {!latest && !error && (
          <p className="text-[13px] leading-[1.5] text-slate-500">
            Generate a written summary of the four fleet measures and open exceptions, using only the
            figures recorded in this workspace.
          </p>
        )}
        {latest && (
          <>
            <h3 className="font-heading text-[14px] font-semibold leading-snug text-[#0F172A]">
              {latest.headline}
            </h3>
            <p className="mt-2 text-[13px] leading-[1.55] text-slate-600">{latest.summary}</p>
            {latest.priorities && latest.priorities.length > 0 && (
              <ol className="mt-3 space-y-2 border-t border-[#E2E8F0] pt-3">
                {latest.priorities.map((item, idx) => (
                  <li key={idx} className="flex gap-2 text-[12.5px] leading-[1.5] text-slate-700">
                    <span className="font-mono text-[10px] text-slate-400">0{idx + 1}</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ol>
            )}
            {latest.generated_at && (
              <p className="mt-3 font-mono text-[10px] uppercase tracking-[0.05em] text-slate-400">
                Generated {formatDateTime(latest.generated_at)} · reviewed before action
              </p>
            )}
          </>
        )}
      </div>
    </section>
  );
}
