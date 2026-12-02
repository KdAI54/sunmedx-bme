import { useState } from 'react';
import { Check, ClipboardCheck, Loader2, Sparkles, X } from 'lucide-react';
import { EmptyState, PageHeader } from '../components/PageHeader.tsx';
import { PlanGateBanner } from '../components/PlanGateBanner.tsx';
import { StatusTag } from '../components/StatusTag.tsx';
import { useCmms } from '../context/CmmsContext.tsx';
import { formatDateTime } from '../lib/cmms.ts';
import { formatDatasetSummaryForAI } from '../lib/metrics.ts';
import { Link } from '../lib/router.tsx';

function confidenceBarColor(score: number): string {
  if (score >= 85) return 'bg-emerald-500';
  if (score >= 70) return 'bg-sky-500';
  return 'bg-amber-500';
}

export function ProposalsPage() {
  const {
    assets,
    workOrders,
    pmTasks,
    calibrations,
    safetyTests,
    incidents,
    briefings,
    proposals,
    subscription,
    decideProposal,
    generateProposals,
  } = useCmms();

  const [busyId, setBusyId] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');

  const pending = proposals.filter((p) => p.status === 'Pending');
  const reviewed = proposals.filter((p) => p.status !== 'Pending');

  const handleDecide = async (id: string, decision: 'Approved' | 'Dismissed') => {
    setBusyId(id);
    setError('');
    try {
      await decideProposal(id, decision);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to record decision.');
    } finally {
      setBusyId(null);
    }
  };

  const handleGenerate = async () => {
    setGenerating(true);
    setError('');
    try {
      const summary = formatDatasetSummaryForAI({
        assets,
        workOrders,
        pmTasks,
        calibrations,
        safetyTests,
        incidents,
        briefings,
        proposals,
      });
      await generateProposals(JSON.parse(summary));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not generate proposals.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Human-in-the-loop governance"
        title="Proposals"
        description="Confidence-scored operational recommendations generated from your live register. Nothing executes on the fleet until an engineer approves."
        actions={
          subscription.hasProFeatures ? (
            <button
              type="button"
              onClick={handleGenerate}
              disabled={generating}
              className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-[#0369A1] px-3 text-[13px] font-medium text-white hover:bg-[#075985] disabled:opacity-60 whitespace-nowrap shrink-0"
            >
              {generating ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              {generating ? 'Analysing fleet…' : 'Generate proposals'}
            </button>
          ) : undefined
        }
      />

      {!subscription.hasProFeatures && (
        <PlanGateBanner
          feature="AI Maintenance & Compliance Proposals"
          reason="Upgrade to Professional or Enterprise to generate new maintenance proposals and execute approved actions."
        />
      )}

      {error && (
        <div className="rounded-sm border border-red-200 bg-red-50 px-4 py-2.5 text-[13px] text-red-700">
          {error}
        </div>
      )}

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="label-micro text-[#0F172A]">Pending review ({pending.length})</h2>
        </div>

        {pending.length === 0 ? (
          <div className="rounded-sm border border-[#E2E8F0] bg-white">
            <EmptyState
              icon={ClipboardCheck}
              title="No pending proposals"
              body="All operational recommendations have been reviewed. Run a fleet scan to surface new maintenance or compliance actions."
              action={
                <button
                  type="button"
                  onClick={handleGenerate}
                  disabled={generating}
                  className="inline-flex h-9 items-center rounded-sm bg-[#0369A1] px-3 text-[12.5px] font-medium text-white"
                >
                  Generate proposals
                </button>
              }
            />
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {pending.map((prop) => {
              const score = Math.max(0, Math.min(100, Number(prop.confidence) || 0));
              const isBusy = busyId === prop.id;
              return (
                <article
                  key={prop.id}
                  className="flex flex-col rounded-sm border border-[#E2E8F0] bg-white"
                >
                  <header className="flex items-start justify-between gap-3 border-b border-[#E2E8F0] px-4 py-3">
                    <div className="min-w-0">
                      <p className="font-mono text-[10px] uppercase tracking-[0.06em] text-slate-500">
                        {prop.proposal_code} · {prop.category}
                      </p>
                      <h3 className="mt-1 font-heading text-[14.5px] font-semibold leading-snug text-[#0F172A]">
                        {prop.title}
                      </h3>
                    </div>
                    <StatusTag value={prop.status} />
                  </header>

                  <div className="flex-1 space-y-3 px-4 py-4">
                    {prop.asset_tag && (
                      <div className="flex items-center gap-2 text-[12px]">
                        {prop.equipment_id ? (
                          <Link
                            to={`/assets/${prop.equipment_id}`}
                            className="tag-mono rounded-sm border border-[#E2E8F0] px-1.5 py-0.5 text-[#0369A1] hover:border-[#0369A1]"
                          >
                            {prop.asset_tag}
                          </Link>
                        ) : (
                          <span className="tag-mono rounded-sm border border-[#E2E8F0] px-1.5 py-0.5 text-slate-600">
                            {prop.asset_tag}
                          </span>
                        )}
                        <span className="truncate text-slate-600">
                          {prop.equipment_name} {prop.department ? `· ${prop.department}` : ''}
                        </span>
                      </div>
                    )}

                    <p className="text-[12.5px] leading-[1.55] text-slate-600">{prop.rationale}</p>

                    <div className="rounded-sm border border-[#E2E8F0] bg-[#F8FAFC] p-2.5">
                      <div className="label-micro">Recommended action</div>
                      <p className="mt-1 text-[12.5px] font-medium text-[#0F172A]">
                        {prop.recommended_action}
                      </p>
                    </div>

                    <div>
                      <div className="flex items-center justify-between font-mono text-[10.5px] text-slate-500">
                        <span>CONFIDENCE</span>
                        <span>{score}%</span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
                        <div
                          className={`h-full rounded-full ${confidenceBarColor(score)}`}
                          style={{ width: `${score}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  <footer className="flex items-center gap-2 border-t border-[#E2E8F0] px-4 py-3">
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDecide(prop.id, 'Approved')}
                      className="inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-sm bg-[#0369A1] px-3 text-[12.5px] font-medium text-white hover:bg-[#075985] disabled:opacity-50"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Approve
                    </button>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleDecide(prop.id, 'Dismissed')}
                      className="inline-flex h-8 items-center justify-center gap-1 rounded-sm border border-[#E2E8F0] bg-white px-3 text-[12.5px] font-medium text-slate-600 hover:bg-[#F8FAFC] disabled:opacity-50"
                    >
                      <X className="h-3.5 w-3.5" />
                      Dismiss
                    </button>
                  </footer>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {reviewed.length > 0 && (
        <section className="overflow-hidden rounded-sm border border-[#E2E8F0] bg-white">
          <header className="border-b border-[#E2E8F0] px-4 py-3">
            <span className="label-micro text-[#0F172A]">Decision audit trail</span>
          </header>
          <ul className="divide-y divide-[#E2E8F0]">
            {reviewed.map((prop) => (
              <li
                key={prop.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-[12.5px]"
              >
                <div className="min-w-0">
                  <span className="font-mono text-[11px] text-slate-400 mr-2">
                    {prop.proposal_code}
                  </span>
                  <span className="font-medium text-[#0F172A]">{prop.title}</span>
                  <div className="mt-0.5 font-mono text-[10.5px] text-slate-400">
                    {prop.decided_by || 'Engineer'} · {formatDateTime(prop.decided_at)}
                  </div>
                </div>
                <StatusTag value={prop.status} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
