import { useMemo } from 'react';
import { FleetBriefingCard, KpiCard } from '../components/FleetBriefing.tsx';
import { ComplianceRadarChart, FleetStatusSpectrum } from '../components/FleetCharts.tsx';
import { PageHeader } from '../components/PageHeader.tsx';
import { useCmms } from '../context/CmmsContext.tsx';
import { computeFleetMetrics } from '../lib/metrics.ts';

export function InsightsPage() {
  const { assets, workOrders, pmTasks, safetyTests, incidents } = useCmms();

  const metrics = useMemo(
    () => computeFleetMetrics({ assets, workOrders, pmTasks, safetyTests, incidents }),
    [assets, workOrders, pmTasks, safetyTests, incidents],
  );

  const measures = [
    {
      label: 'Equipment uptime',
      value: metrics.uptime === null ? '—' : `${metrics.uptime.toFixed(1)}%`,
      sub: 'availability across the fleet, 90 days',
      tone: ((metrics.uptime ?? 100) >= 98 ? 'ok' : 'warning') as 'ok' | 'warning',
      dotColor: '#10B981',
      method:
        'Available hours less recorded downtime, divided by available hours, over the trailing 90 days.',
    },
    {
      label: 'MTBF',
      value: metrics.mtbf === null ? '—' : `${Math.round(metrics.mtbf).toLocaleString('en-IN')} h`,
      sub: 'mean operating hours between failures',
      tone: 'info' as const,
      dotColor: '#0284C7',
      method:
        'Operating hours in the window divided by the number of breakdowns opened in the same window.',
    },
    {
      label: 'PM adherence',
      value: metrics.pmAdherence === null ? '—' : `${metrics.pmAdherence.toFixed(0)}%`,
      sub: 'scheduled tasks completed on time',
      tone: ((metrics.pmAdherence ?? 100) >= 90 ? 'ok' : 'warning') as 'ok' | 'warning',
      dotColor: '#0D9488',
      method:
        'PPM tasks whose completion date fell on or before their scheduled date, against tasks due in the window.',
    },
    {
      label: 'NABH compliance',
      value: metrics.compliance === null ? '—' : `${metrics.compliance.toFixed(1)}%`,
      sub: 'mean of the five evidence registers',
      tone: ((metrics.compliance ?? 100) >= 90 ? 'insight' : 'warning') as 'insight' | 'warning',
      dotColor: '#4F46E5',
      method:
        'Mean of register completeness, calibration validity, safety validity, PM adherence and incident RCA closure.',
    },
  ];

  const radarPillars = [
    { label: 'Register', shortLabel: 'Register', value: metrics.registerComplete, color: '#0284C7' },
    { label: 'NABL Cal', shortLabel: 'NABL Cal', value: metrics.calValid, color: '#0D9488' },
    { label: '60601-1', shortLabel: '60601-1', value: metrics.safetyValid, color: '#10B981' },
    { label: 'PPM', shortLabel: 'PPM', value: metrics.pmAdherence, color: '#4F46E5' },
    { label: 'RCA', shortLabel: 'RCA', value: metrics.rcaClosed, color: '#D97706' },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Intelligence"
        title="Fleet insight"
        description="Four measures computed from the register itself — no manual reporting — with a written briefing and multi-axis radar visualised from the same figures."
      />

      <div className="grid gap-px overflow-hidden rounded-sm border border-[#E2E8F0] bg-[#E2E8F0] sm:grid-cols-2 lg:grid-cols-4">
        {measures.map((m) => (
          <KpiCard key={m.label} label={m.label} value={m.value} sub={m.sub} tone={m.tone} />
        ))}
      </div>

      <FleetStatusSpectrum assets={assets} />

      <div className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <FleetBriefingCard metrics={metrics} assets={assets} workOrders={workOrders} />
        </div>

        <section className="rounded-sm border border-[#E2E8F0] bg-white lg:col-span-6">
          <header className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-3">
            <span className="label-micro text-[#0F172A]">Five-register balance</span>
            <span className="font-mono text-[10px] uppercase text-slate-400">NABH HCO telemetry</span>
          </header>
          <div className="grid gap-4 p-4 sm:grid-cols-12 sm:items-center">
            <div className="sm:col-span-6">
              <ComplianceRadarChart pillars={radarPillars} />
            </div>
            <ul className="divide-y divide-[#E2E8F0] sm:col-span-6">
              {measures.map((m) => (
                <li key={m.label} className="py-2.5 first:pt-0 last:pb-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="flex items-center gap-2 text-[12.5px] font-medium text-[#0F172A]">
                      <span
                        className="h-2 w-2 shrink-0 rounded-[1px]"
                        style={{ backgroundColor: m.dotColor }}
                      />
                      {m.label}
                    </span>
                    <span className="font-mono text-[11.5px] font-semibold text-slate-700">
                      {m.value}
                    </span>
                  </div>
                  <p className="mt-1 text-[11.5px] leading-[1.45] text-slate-500">{m.method}</p>
                </li>
              ))}
            </ul>
          </div>
          <p className="border-t border-[#E2E8F0] px-4 py-2.5 font-mono text-[10px] uppercase leading-relaxed tracking-[0.04em] text-slate-400">
            Figures update as records are entered. A measure shows a dash until the underlying
            records exist.
          </p>
        </section>
      </div>
    </div>
  );
}
