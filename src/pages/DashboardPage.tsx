import { useMemo, useState } from 'react';
import { ArrowRight, ArrowUpRight, OctagonAlert } from 'lucide-react';
import { FleetBriefingCard, KpiCard } from '../components/FleetBriefing.tsx';
import { DepartmentEquipmentChart, FleetStatusSpectrum } from '../components/FleetCharts.tsx';
import { EmptyState, PageHeader } from '../components/PageHeader.tsx';
import { StatusTag } from '../components/StatusTag.tsx';
import { useCmms } from '../context/CmmsContext.tsx';
import { calibrationState, daysUntil, formatDate, formatDateTime } from '../lib/cmms.ts';
import { computeFleetMetrics } from '../lib/metrics.ts';
import { Link } from '../lib/router.tsx';

const WO_FILTERS = ['All', 'Critical', 'In Progress', 'Pending Parts'] as const;

const PRIORITY_RANK: Record<string, number> = {
  Critical: 0,
  High: 1,
  Medium: 2,
  Low: 3,
};

const PRIORITY_EDGE: Record<string, string> = {
  Critical: 'bg-red-500',
  High: 'bg-amber-500',
  Medium: 'bg-sky-500',
  Low: 'bg-slate-300',
};

function formatPercent(val: number | null): string {
  return val === null ? '—' : `${val.toFixed(1)}%`;
}

export function DashboardPage() {
  const { assets, workOrders, pmTasks, safetyTests, incidents, loading } = useCmms();
  const [woFilter, setWoFilter] = useState<(typeof WO_FILTERS)[number]>('All');

  const metrics = useMemo(
    () => computeFleetMetrics({ assets, workOrders, pmTasks, safetyTests, incidents }),
    [assets, workOrders, pmTasks, safetyTests, incidents],
  );

  const visibleWorkOrders = useMemo(() => {
    return workOrders
      .filter((w) => w.status !== 'Resolved')
      .filter((w) => {
        if (woFilter === 'All') return true;
        if (woFilter === 'Critical') return w.priority === 'Critical';
        return w.status === woFilter;
      })
      .sort((a, b) => {
        const diff = (PRIORITY_RANK[a.priority] ?? 9) - (PRIORITY_RANK[b.priority] ?? 9);
        return diff === 0
          ? new Date(b.reported_at || 0).getTime() - new Date(a.reported_at || 0).getTime()
          : diff;
      })
      .slice(0, 8);
  }, [workOrders, woFilter]);

  const calibrationWatch = useMemo(() => {
    return assets
      .map((asset) => ({
        asset,
        state: calibrationState(asset.next_cal_date),
        days: daysUntil(asset.next_cal_date),
      }))
      .filter((item) => item.state !== 'Valid' || (item.days !== null && item.days <= 45))
      .sort((a, b) => (a.days ?? 999) - (b.days ?? 999))
      .slice(0, 6);
  }, [assets]);

  const todayLabel = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Clinical biomedical operations"
        title="Hospital equipment command"
        description={`${todayLabel} · ${metrics.fleet} medical devices on register · trailing 90-day clinical telemetry`}
        actions={
          <Link
            to="/assets"
            className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-[#0F766E] px-3.5 text-[13px] font-medium text-white transition-colors hover:bg-[#115E59] whitespace-nowrap shrink-0"
          >
            Open asset master
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      />

      <div className="flex gap-px overflow-x-auto rounded-sm border border-[#E2E8F0] bg-[#E2E8F0] sm:grid sm:grid-cols-2 sm:overflow-visible lg:grid-cols-4">
        <KpiCard
          className="min-w-[190px] shrink-0"
          label="Active work orders"
          value={loading ? '—' : metrics.openWorkOrders}
          sub="open or awaiting parts"
          tone="info"
        />
        <KpiCard
          className="min-w-[190px] shrink-0"
          label="Critical repairs"
          value={loading ? '—' : metrics.criticalOpen}
          sub="life-support priority"
          tone={metrics.criticalOpen ? 'critical' : 'ok'}
        />
        <KpiCard
          className="min-w-[190px] shrink-0"
          label="PPM overdue"
          value={loading ? '—' : metrics.pmOverdue.length}
          sub="scheduled date passed"
          tone={metrics.pmOverdue.length ? 'warning' : 'ok'}
        />
        <KpiCard
          className="min-w-[190px] shrink-0"
          label="NABH compliance"
          value={loading ? '—' : formatPercent(metrics.compliance)}
          sub="evidence coverage"
          tone={(metrics.compliance ?? 100) >= 90 ? 'ok' : 'warning'}
        />
      </div>

      <div className="grid gap-px overflow-hidden rounded-sm border border-[#E2E8F0] bg-[#E2E8F0] sm:grid-cols-2 lg:grid-cols-4">
        {[
          {
            k: 'Equipment uptime',
            v: formatPercent(metrics.uptime),
            note: '90-day availability',
            dot: 'bg-[#10B981]',
            valClass: 'text-emerald-700',
          },
          {
            k: 'Fleet MTBF',
            v: metrics.mtbf ? `${Math.round(metrics.mtbf).toLocaleString('en-IN')} h` : '—',
            note: 'hours between failures',
            dot: 'bg-[#0284C7]',
            valClass: 'text-[#0369A1]',
          },
          {
            k: 'PM adherence',
            v: metrics.pmAdherence === null ? '—' : `${metrics.pmAdherence.toFixed(0)}%`,
            note: 'completed on schedule',
            dot: 'bg-[#0D9488]',
            valClass: 'text-teal-700',
          },
          {
            k: 'Downtime logged',
            v: `${metrics.downtimeHours} h`,
            note: 'trailing 90 days',
            dot: 'bg-[#F59E0B]',
            valClass: 'text-amber-700',
          },
        ].map((item) => (
          <div key={item.k} className="bg-white px-4 py-3">
            <div className="flex items-center justify-between gap-2">
              <span className="label-micro">{item.k}</span>
              <span className={`h-2 w-2 rounded-[1px] ${item.dot}`} />
            </div>
            <div className={`mt-1.5 font-mono text-[16px] font-semibold ${item.valClass}`}>{item.v}</div>
            <div className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.04em] text-slate-400">
              {item.note}
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <FleetStatusSpectrum assets={assets} />
        </div>
        <div className="lg:col-span-6">
          <DepartmentEquipmentChart assets={assets} maxRows={5} />
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <section className="rounded-sm border border-[#E2E8F0] bg-white">
            <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] px-4 py-3">
              <span className="label-micro text-[#0F172A]">Active work orders</span>
              <div className="flex flex-wrap items-center gap-1.5">
                {WO_FILTERS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setWoFilter(f)}
                    className={`rounded-sm px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.05em] transition-colors whitespace-nowrap shrink-0 ${
                      woFilter === f
                        ? 'bg-[#0F172A] text-white'
                        : 'text-slate-500 ring-1 ring-inset ring-[#E2E8F0] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </header>

            {visibleWorkOrders.length === 0 ? (
              <EmptyState
                icon={OctagonAlert}
                title="No open work orders"
                body="Breakdowns logged by ward staff or biomedical engineers appear here until the unit returns to service."
                action={
                  <Link
                    to="/work-orders?new=1"
                    className="inline-flex h-9 items-center rounded-sm bg-[#0369A1] px-3 text-[12.5px] font-medium text-white"
                  >
                    Log a breakdown
                  </Link>
                }
              />
            ) : (
              <ul className="divide-y divide-[#E2E8F0]">
                {visibleWorkOrders.map((wo) => (
                  <li key={wo.id}>
                    <Link
                      to="/work-orders"
                      className="flex items-start gap-3 px-4 py-3 transition-colors hover:bg-[#F8FAFC]"
                    >
                      <span
                        className={`mt-1 h-8 w-[2px] shrink-0 rounded-full ${
                          PRIORITY_EDGE[wo.priority] || 'bg-slate-300'
                        }`}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="tag-mono rounded-sm border border-[#E2E8F0] px-1.5 py-0.5 text-slate-600">
                            {wo.asset_tag}
                          </span>
                          <span className="truncate text-[13.5px] font-medium text-[#0F172A]">
                            {wo.equipment_name || wo.fault_description}
                          </span>
                        </div>
                        <p className="mt-1 truncate text-[12.5px] text-slate-500">
                          {wo.department || 'Unassigned'} · {wo.engineer_name || 'No engineer'} ·{' '}
                          {wo.wo_number}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1.5">
                        <StatusTag value={wo.status} />
                        <span className="font-mono text-[10px] text-slate-400">
                          {formatDateTime(wo.reported_at)}
                        </span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="space-y-5 lg:col-span-4">
          <section className="rounded-sm border border-[#E2E8F0] bg-white">
            <header className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-3">
              <span className="label-micro text-[#0F172A]">Calibration &amp; safety watch</span>
              <Link
                to="/calibration"
                className="text-slate-400 hover:text-[#0369A1]"
                aria-label="Open calibration register"
              >
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </header>

            {calibrationWatch.length === 0 ? (
              <p className="px-4 py-5 text-[12.5px] leading-[1.5] text-slate-500">
                No calibration or safety exceptions in the next 45 days.
              </p>
            ) : (
              <ul className="divide-y divide-[#E2E8F0]">
                {calibrationWatch.map(({ asset, state, days }) => (
                  <li key={asset.id}>
                    <Link
                      to={`/assets/${asset.id}`}
                      className="flex items-center justify-between gap-2 px-4 py-2.5 transition-colors hover:bg-[#F8FAFC]"
                    >
                      <div className="min-w-0">
                        <div className="tag-mono text-slate-600">{asset.asset_tag}</div>
                        <div className="truncate text-[12.5px] text-[#0F172A]">{asset.name}</div>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <StatusTag value={state === 'None' ? 'Not set' : state} />
                        <span className="font-mono text-[10px] text-slate-400">
                          {days === null ? 'no due date' : formatDate(asset.next_cal_date)}
                        </span>
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <FleetBriefingCard metrics={metrics} assets={assets} workOrders={workOrders} />
        </div>
      </div>
    </div>
  );
}
