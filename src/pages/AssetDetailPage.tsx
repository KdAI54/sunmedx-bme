import { useMemo, useState } from 'react';
import { ArrowLeft, Pencil, Printer } from 'lucide-react';
import { RecordModal } from '../components/RecordModal.tsx';
import { StatusTag } from '../components/StatusTag.tsx';
import { useCmms } from '../context/CmmsContext.tsx';
import {
  calibrationState,
  formatDate,
  formatDateTime,
  formatINR,
} from '../lib/cmms.ts';
import { EQUIPMENT_FIELDS } from '../lib/formSchemas.ts';
import { Link } from '../lib/router.tsx';

function SpecRow({ label, value }: { label: string; value?: string | number | null }) {
  return (
    <div className="flex items-baseline justify-between gap-4 border-b border-[#E2E8F0] py-2 last:border-0">
      <span className="font-mono text-[10px] uppercase tracking-[0.05em] text-slate-500">
        {label}
      </span>
      <span className="text-right text-[12.5px] text-[#0F172A]">{value || '—'}</span>
    </div>
  );
}

export function AssetDetailPage({ assetId }: { assetId: string }) {
  const {
    assets,
    workOrders,
    pmTasks,
    calibrations,
    safetyTests,
    incidents,
    loading,
    updateAsset,
  } = useCmms();
  const [editOpen, setEditOpen] = useState(false);

  const asset = assets.find((a) => a.id === assetId);

  const history = useMemo(() => {
    if (!asset) return { wos: [], pms: [], cals: [], tests: [], incs: [] };
    const belongs = (rec: { equipment_id?: string; asset_tag?: string }) =>
      rec.equipment_id === asset.id || rec.asset_tag === asset.asset_tag;
    return {
      wos: workOrders
        .filter(belongs)
        .sort((a, b) => new Date(b.reported_at || 0).getTime() - new Date(a.reported_at || 0).getTime()),
      pms: pmTasks
        .filter(belongs)
        .sort(
          (a, b) =>
            new Date(b.scheduled_date || 0).getTime() - new Date(a.scheduled_date || 0).getTime(),
        ),
      cals: calibrations
        .filter(belongs)
        .sort(
          (a, b) =>
            new Date(b.calibration_date || 0).getTime() -
            new Date(a.calibration_date || 0).getTime(),
        ),
      tests: safetyTests
        .filter(belongs)
        .sort((a, b) => new Date(b.test_date || 0).getTime() - new Date(a.test_date || 0).getTime()),
      incs: incidents
        .filter(belongs)
        .sort(
          (a, b) =>
            new Date(b.incident_date || 0).getTime() - new Date(a.incident_date || 0).getTime(),
        ),
    };
  }, [asset, workOrders, pmTasks, calibrations, safetyTests, incidents]);

  if (loading && !asset) {
    return <div className="h-64 animate-pulse rounded-sm border border-[#E2E8F0] bg-white" />;
  }

  if (!asset) {
    return (
      <div className="rounded-sm border border-[#E2E8F0] bg-white p-10 text-center">
        <p className="text-[14px] text-slate-600">This asset is no longer on the register.</p>
        <Link
          to="/assets"
          className="mt-3 inline-block text-[13px] font-medium text-[#0369A1] hover:underline"
        >
          Back to asset master
        </Link>
      </div>
    );
  }

  const totalDowntime =
    Math.round(history.wos.reduce((s, w) => s + (Number(w.downtime_hours) || 0), 0) * 10) / 10;
  const failures = history.wos.length;
  const commissionedHours = asset.commissioning_date
    ? Math.max((Date.now() - new Date(asset.commissioning_date).getTime()) / 3_600_000, 0)
    : 90 * 24;
  const mtbf = failures ? Math.max((commissionedHours - totalDowntime) / failures, 0) : null;
  const uptime =
    commissionedHours > 0
      ? Math.max(((commissionedHours - totalDowntime) / commissionedHours) * 100, 0)
      : 100;

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/assets"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-slate-600 hover:text-[#0369A1]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Asset master
        </Link>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-[#E2E8F0] bg-white px-3 text-[13px] font-medium text-[#0F172A] hover:bg-[#F8FAFC] whitespace-nowrap shrink-0"
          >
            <Printer className="h-3.5 w-3.5" />
            Print history card
          </button>
          <button
            type="button"
            onClick={() => setEditOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-[#0369A1] px-3 text-[13px] font-medium text-white hover:bg-[#075985] whitespace-nowrap shrink-0"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit equipment
          </button>
        </div>
      </div>

      {/* Equipment History Card Header */}
      <section className="rounded-sm border border-[#E2E8F0] bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#E2E8F0] pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="tag-mono rounded-sm border border-[#CBD5E1] bg-[#F8FAFC] px-2 py-0.5 text-[#0369A1]">
                {asset.asset_tag}
              </span>
              <StatusTag value={asset.status} />
              <StatusTag value={asset.criticality} />
            </div>
            <h1 className="mt-2 font-heading text-[24px] font-bold tracking-[-0.02em] text-[#0F172A]">
              {asset.name}
            </h1>
            <p className="mt-0.5 text-[13.5px] text-slate-500">
              {[asset.manufacturer, asset.model, asset.department, asset.location]
                .filter(Boolean)
                .join(' · ')}
            </p>
          </div>
          <div className="text-left sm:text-right">
            <div className="label-micro">NABH Equipment History Card</div>
            <div className="mt-1 font-mono text-[12px] text-slate-600">
              CDSCO: {asset.cdsco_reg_no || 'Pending'}
            </div>
            <div className="font-mono text-[11px] text-slate-400">
              {asset.iec_standard || 'IEC 60601-1'}
            </div>
          </div>
        </div>

        <div className="mt-4 grid gap-px overflow-hidden rounded-sm border border-[#E2E8F0] bg-[#E2E8F0] sm:grid-cols-4">
          <div className="bg-white px-4 py-3">
            <div className="label-micro">Availability</div>
            <div className="mt-1 font-mono text-[18px] font-semibold text-[#0F172A]">
              {uptime.toFixed(2)}%
            </div>
          </div>
          <div className="bg-white px-4 py-3">
            <div className="label-micro">Asset MTBF</div>
            <div className="mt-1 font-mono text-[18px] font-semibold text-[#0F172A]">
              {mtbf !== null ? `${Math.round(mtbf).toLocaleString('en-IN')} h` : '—'}
            </div>
          </div>
          <div className="bg-white px-4 py-3">
            <div className="label-micro">Lifetime downtime</div>
            <div className="mt-1 font-mono text-[18px] font-semibold text-[#0F172A]">
              {totalDowntime} h
            </div>
          </div>
          <div className="bg-white px-4 py-3">
            <div className="label-micro">Calibration status</div>
            <div className="mt-1">
              <StatusTag value={calibrationState(asset.next_cal_date)} />
            </div>
          </div>
        </div>

        <div className="mt-5 grid gap-6 md:grid-cols-2">
          <div>
            <h2 className="label-micro mb-2 text-[#0F172A]">Identification &amp; regulatory</h2>
            <SpecRow label="Serial number" value={asset.serial_number} />
            <SpecRow label="Equipment type" value={asset.equipment_type} />
            <SpecRow label="Department" value={asset.department} />
            <SpecRow label="Location" value={asset.location} />
            <SpecRow label="CDSCO reg. no." value={asset.cdsco_reg_no} />
            <SpecRow label="IEC standard" value={asset.iec_standard} />
          </div>
          <div>
            <h2 className="label-micro mb-2 text-[#0F172A]">Lifecycle &amp; contract cover</h2>
            <SpecRow label="Contract cover" value={`${asset.contract_type} · ${asset.vendor_name || '—'}`} />
            <SpecRow label="Commissioning date" value={formatDate(asset.commissioning_date)} />
            <SpecRow label="Purchase cost" value={formatINR(asset.purchase_cost)} />
            <SpecRow label="Warranty end" value={formatDate(asset.warranty_end)} />
            <SpecRow label="Next PPM due" value={formatDate(asset.next_pm_date)} />
            <SpecRow label="Calibration sticker" value={`${asset.cal_sticker_no || '—'} · due ${formatDate(asset.next_cal_date)}`} />
          </div>
        </div>

        {asset.notes && (
          <div className="mt-4 border-t border-[#E2E8F0] pt-3 text-[13px] text-slate-600">
            <span className="label-micro mr-2">Notes:</span>
            {asset.notes}
          </div>
        )}
      </section>

      {/* Linked Service Timelines */}
      <div className="grid gap-5 lg:grid-cols-2">
        <section className="rounded-sm border border-[#E2E8F0] bg-white">
          <header className="border-b border-[#E2E8F0] px-4 py-3">
            <span className="label-micro text-[#0F172A]">
              Breakdowns &amp; corrective work ({history.wos.length})
            </span>
          </header>
          {history.wos.length === 0 ? (
            <p className="px-4 py-6 text-[13px] text-slate-500">No breakdowns logged.</p>
          ) : (
            <ul className="divide-y divide-[#E2E8F0]">
              {history.wos.map((wo) => (
                <li key={wo.id} className="px-4 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11.5px] font-medium text-[#0F172A]">
                      {wo.wo_number} · {wo.downtime_hours ?? 0} h downtime
                    </span>
                    <StatusTag value={wo.status} />
                  </div>
                  <p className="mt-1 text-[13px] text-slate-700">{wo.fault_description}</p>
                  <p className="mt-1 font-mono text-[10.5px] text-slate-400">
                    {formatDateTime(wo.reported_at)} · {wo.engineer_name || 'Unassigned'}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-sm border border-[#E2E8F0] bg-white">
          <header className="border-b border-[#E2E8F0] px-4 py-3">
            <span className="label-micro text-[#0F172A]">
              Preventive maintenance ({history.pms.length})
            </span>
          </header>
          {history.pms.length === 0 ? (
            <p className="px-4 py-6 text-[13px] text-slate-500">No PPM tasks recorded.</p>
          ) : (
            <ul className="divide-y divide-[#E2E8F0]">
              {history.pms.map((pm) => (
                <li key={pm.id} className="px-4 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11.5px] font-medium text-[#0F172A]">
                      {pm.pm_code} · {pm.frequency}
                    </span>
                    <StatusTag value={pm.status} />
                  </div>
                  <p className="mt-1 text-[12.5px] text-slate-600">{pm.checklist_summary || 'Standard PPM checklist'}</p>
                  <p className="mt-1 font-mono text-[10.5px] text-slate-400">
                    Scheduled {formatDate(pm.scheduled_date)}
                    {pm.completed_date ? ` · Completed ${formatDate(pm.completed_date)}` : ''}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-sm border border-[#E2E8F0] bg-white">
          <header className="border-b border-[#E2E8F0] px-4 py-3">
            <span className="label-micro text-[#0F172A]">
              NABL calibrations ({history.cals.length})
            </span>
          </header>
          {history.cals.length === 0 ? (
            <p className="px-4 py-6 text-[13px] text-slate-500">No calibration certificates on file.</p>
          ) : (
            <ul className="divide-y divide-[#E2E8F0]">
              {history.cals.map((cal) => (
                <li key={cal.id} className="px-4 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11.5px] font-medium text-[#0F172A]">
                      {cal.nabl_cert_no || cal.cal_code}
                    </span>
                    <StatusTag value={cal.result} />
                  </div>
                  <p className="mt-1 text-[12.5px] text-slate-600">{cal.agency_name}</p>
                  <p className="mt-1 font-mono text-[10.5px] text-slate-400">
                    Calibrated {formatDate(cal.calibration_date)} · Due {formatDate(cal.due_date)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-sm border border-[#E2E8F0] bg-white">
          <header className="border-b border-[#E2E8F0] px-4 py-3">
            <span className="label-micro text-[#0F172A]">
              IS/IEC 60601-1 safety &amp; incidents ({history.tests.length + history.incs.length})
            </span>
          </header>
          {history.tests.length === 0 && history.incs.length === 0 ? (
            <p className="px-4 py-6 text-[13px] text-slate-500">No safety tests or incidents recorded.</p>
          ) : (
            <ul className="divide-y divide-[#E2E8F0]">
              {history.tests.map((test) => (
                <li key={test.id} className="px-4 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11.5px] font-medium text-[#0F172A]">
                      {test.test_code} · Earth {test.earth_resistance_ohm} Ω · Patient {test.patient_leakage_ua} µA
                    </span>
                    <StatusTag value={test.result} />
                  </div>
                  <p className="mt-1 font-mono text-[10.5px] text-slate-400">
                    {formatDate(test.test_date)} · {test.analyzer_model} · Valid until{' '}
                    {formatDate(test.valid_until)}
                  </p>
                </li>
              ))}
              {history.incs.map((inc) => (
                <li key={inc.id} className="px-4 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11.5px] font-medium text-[#0F172A]">
                      {inc.incident_code} · {inc.category}
                    </span>
                    <StatusTag value={inc.rca_status} />
                  </div>
                  <p className="mt-1 text-[12.5px] text-slate-600">{inc.description}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <RecordModal
        open={editOpen}
        onOpenChange={setEditOpen}
        title={`Edit ${asset.asset_tag}`}
        description="Update identification, contract cover, or schedule dates."
        fields={EQUIPMENT_FIELDS}
        initial={asset as unknown as Record<string, unknown>}
        onSubmit={async (values) => {
          await updateAsset(asset.id, values);
        }}
        submitLabel="Update equipment"
      />
    </div>
  );
}
