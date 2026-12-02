import { useMemo, useState } from 'react';
import { FileCheck2, Plus } from 'lucide-react';
import { ComplianceRadarChart } from '../components/FleetCharts.tsx';
import { EmptyState, PageHeader } from '../components/PageHeader.tsx';
import { RecordModal } from '../components/RecordModal.tsx';
import { StatusTag } from '../components/StatusTag.tsx';
import { useCmms } from '../context/CmmsContext.tsx';
import { formatDate, nextCode, todayISO } from '../lib/cmms.ts';
import { INCIDENT_FIELDS } from '../lib/formSchemas.ts';
import { computeFleetMetrics } from '../lib/metrics.ts';
import { Link } from '../lib/router.tsx';
import type { Incident } from '../types/cmms.ts';

export function CompliancePage() {
  const {
    assets,
    workOrders,
    pmTasks,
    safetyTests,
    incidents,
    createIncident,
    updateIncident,
  } = useCmms();
  const [createOpen, setCreateOpen] = useState(false);
  const [editingIncident, setEditingIncident] = useState<Incident | null>(null);

  const metrics = useMemo(
    () => computeFleetMetrics({ assets, workOrders, pmTasks, safetyTests, incidents }),
    [assets, workOrders, pmTasks, safetyTests, incidents],
  );

  const equipmentOptions = useMemo(
    () =>
      assets.map((a) => ({
        value: a.id,
        label: `${a.asset_tag} · ${a.name}${a.department ? ` (${a.department})` : ''}`,
      })),
    [assets],
  );

  const fields = useMemo(
    () =>
      INCIDENT_FIELDS.map((f) =>
        f.name === 'equipment_id' ? { ...f, options: equipmentOptions } : f,
      ),
    [equipmentOptions],
  );

  const pillars = [
    {
      k: 'Asset register completeness',
      shortLabel: 'Register',
      v: metrics.registerComplete,
      color: '#0284C7',
      note: 'CDSCO number, department and next PPM captured',
    },
    {
      k: 'Calibration validity',
      shortLabel: 'NABL Cal',
      v: metrics.calValid,
      color: '#0D9488',
      note: 'Devices holding an in-date calibration certificate',
    },
    {
      k: 'Electrical safety validity',
      shortLabel: '60601-1',
      v: metrics.safetyValid,
      color: '#10B981',
      note: 'Devices holding a current 60601-1 pass',
    },
    {
      k: 'PPM adherence',
      shortLabel: 'PPM',
      v: metrics.pmAdherence,
      color: '#4F46E5',
      note: 'Scheduled tasks completed by their due date',
    },
    {
      k: 'Incident RCA closure',
      shortLabel: 'RCA',
      v: metrics.rcaClosed,
      color: '#D97706',
      note: 'Incidents with a completed or filed root cause analysis',
    },
  ];

  const enrichFields = (name: string, val: string, draft: Record<string, unknown>) => {
    if (name !== 'equipment_id') return draft;
    const found = assets.find((a) => a.id === val);
    return found
      ? {
          ...draft,
          asset_tag: found.asset_tag,
          equipment_name: found.name,
          department: found.department || '',
        }
      : draft;
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="NABH HCO 5th & 6th edition"
        title="Compliance"
        description="Evidence coverage across the five registers an assessor samples, plus the medical equipment incident register."
        actions={
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-[#0369A1] px-3 text-[13px] font-medium text-white hover:bg-[#075985] whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            Report incident
          </button>
        }
      />

      <div className="grid gap-5 lg:grid-cols-12">
        <section className="overflow-hidden rounded-sm border border-[#E2E8F0] bg-white lg:col-span-5">
          <div className="border-b border-[#E2E8F0] px-4 py-3">
            <span className="label-micro text-[#0F172A]">Evidence coverage</span>
          </div>
          <div className="px-4 py-4">
            <div className="flex items-end justify-between">
              <div>
                <div className="kpi-value text-[32px] font-bold leading-none text-[#0F172A]">
                  {metrics.compliance === null ? '—' : `${metrics.compliance.toFixed(1)}%`}
                </div>
                <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.05em] text-slate-400">
                  mean of five registers
                </div>
              </div>
              <FileCheck2 className="h-5 w-5 text-[#0369A1]" strokeWidth={1.6} />
            </div>

            <div className="mt-4 border-y border-[#E2E8F0] py-3">
              <ComplianceRadarChart
                pillars={pillars.map((p) => ({
                  label: p.k,
                  shortLabel: p.shortLabel,
                  value: p.v,
                  color: p.color,
                }))}
              />
            </div>

            <ul className="mt-4 space-y-3.5">
              {pillars.map((pillar) => (
                <li key={pillar.k}>
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="flex items-center gap-2 text-[12.5px] font-medium text-[#0F172A]">
                      <span
                        className="h-2 w-2 shrink-0 rounded-[1px]"
                        style={{ backgroundColor: pillar.color }}
                      />
                      {pillar.k}
                    </span>
                    <span className="font-mono text-[11px] font-semibold" style={{ color: pillar.color }}>
                      {pillar.v === null ? '—' : `${pillar.v.toFixed(0)}%`}
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#F1F5F9]">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.max(Math.min(pillar.v ?? 0, 100), 0)}%`,
                        backgroundColor: pillar.color,
                      }}
                    />
                  </div>
                  <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.03em] text-slate-400">
                    {pillar.note}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="overflow-hidden rounded-sm border border-[#E2E8F0] bg-white lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[#E2E8F0] px-4 py-3">
            <span className="label-micro text-[#0F172A]">
              Medical equipment incident register ({incidents.length})
            </span>
          </div>

          {incidents.length === 0 ? (
            <EmptyState
              icon={FileCheck2}
              title="No incidents reported"
              body="Adverse events, near-misses, and equipment malfunctions are tracked here with RCA closure for NABH safety committees."
              action={
                <button
                  type="button"
                  onClick={() => setCreateOpen(true)}
                  className="inline-flex h-9 items-center rounded-sm bg-[#0369A1] px-3 text-[12.5px] font-medium text-white"
                >
                  Report incident
                </button>
              }
            />
          ) : (
            <ul className="divide-y divide-[#E2E8F0]">
              {incidents.map((inc) => (
                <li key={inc.id} className="px-4 py-3.5 hover:bg-[#F8FAFC]">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[11.5px] font-medium text-[#0F172A]">
                        {inc.incident_code}
                      </span>
                      <Link
                        to={`/assets/${inc.equipment_id}`}
                        className="tag-mono rounded-sm border border-[#E2E8F0] bg-white px-1.5 py-0.5 text-slate-600 hover:border-[#0369A1] hover:text-[#0369A1]"
                      >
                        {inc.asset_tag}
                      </Link>
                      <StatusTag value={inc.category} />
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusTag value={inc.rca_status} />
                      <button
                        type="button"
                        onClick={() => setEditingIncident(inc)}
                        className="rounded-sm border border-[#E2E8F0] bg-white px-2 py-0.5 text-[11.5px] font-medium text-[#0F172A] hover:border-[#0369A1]"
                      >
                        Update RCA
                      </button>
                    </div>
                  </div>
                  <p className="mt-2 text-[13px] text-[#0F172A]">{inc.description}</p>
                  {inc.rca_findings && (
                    <p className="mt-1 text-[12px] text-slate-500">
                      <span className="font-medium text-slate-700">RCA:</span> {inc.rca_findings}
                    </p>
                  )}
                  <div className="mt-1.5 font-mono text-[10.5px] text-slate-400">
                    {formatDate(inc.incident_date)} · {inc.department} · Reported by{' '}
                    {inc.reported_by}
                    {inc.reported_to_committee ? ' · Safety committee notified' : ''}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <RecordModal
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Report medical equipment incident"
        description="Log adverse events, near-misses, or equipment malfunctions for NABH committee review."
        fields={fields}
        initial={{
          incident_date: todayISO(),
          category: 'Equipment Malfunction',
          rca_status: 'Pending',
          reported_to_committee: 'Yes',
        }}
        onFieldChange={enrichFields}
        onSubmit={async (values) => {
          await createIncident({
            ...values,
            incident_code: nextCode('INC', incidents.map((i) => i.incident_code)),
            reported_to_committee:
              values.reported_to_committee === 'Yes' || values.reported_to_committee === true,
          });
        }}
        submitLabel="File incident"
      />

      <RecordModal
        open={Boolean(editingIncident)}
        onOpenChange={(open) => {
          if (!open) setEditingIncident(null);
        }}
        title={editingIncident ? `Update ${editingIncident.incident_code}` : 'Update incident'}
        description="Complete root cause analysis and preventive action closure."
        fields={fields}
        initial={
          editingIncident
            ? {
                ...editingIncident,
                reported_to_committee: editingIncident.reported_to_committee ? 'Yes' : 'No',
              }
            : undefined
        }
        onFieldChange={enrichFields}
        onSubmit={async (values) => {
          if (!editingIncident) return;
          await updateIncident(editingIncident.id, {
            ...values,
            reported_to_committee:
              values.reported_to_committee === 'Yes' || values.reported_to_committee === true,
          });
        }}
        submitLabel="Save RCA"
      />
    </div>
  );
}
