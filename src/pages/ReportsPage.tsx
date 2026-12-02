import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { ContractCoverageChart, DepartmentEquipmentChart } from '../components/FleetCharts.tsx';
import { PageHeader } from '../components/PageHeader.tsx';
import { useCmms } from '../context/CmmsContext.tsx';
import { calibrationState, formatDateTime, formatINR } from '../lib/cmms.ts';

function downloadCsv(filename: string, rows: Array<Record<string, unknown>>) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]);
  const escapeCell = (val: unknown) => {
    const s = String(val ?? '').replace(/"/g, '""');
    return `"${s}"`;
  };
  const csv = [
    headers.join(','),
    ...rows.map((r) => headers.map((h) => escapeCell(r[h])).join(',')),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

const CAL_COLORS: Record<string, string> = {
  Valid: '#10B981',
  'Due soon': '#F59E0B',
  Overdue: '#E11D48',
  None: '#CBD5E1',
};

const DEPT_PALETTE = ['#E11D48', '#F59E0B', '#0284C7', '#0D9488', '#4F46E5', '#64748B'];

export function ReportsPage() {
  const { assets, workOrders, calibrations, subscription } = useCmms();
  const [hoveredDept, setHoveredDept] = useState<string | null>(null);

  const deptDowntime = useMemo(() => {
    const map = new Map<string, number>();
    for (const wo of workOrders) {
      const dept = wo.department || 'Unassigned';
      map.set(dept, (map.get(dept) || 0) + (Number(wo.downtime_hours) || 0));
    }
    return Array.from(map.entries())
      .map(([department, downtime]) => ({
        department,
        downtime: Math.round(downtime * 10) / 10,
      }))
      .sort((a, b) => b.downtime - a.downtime);
  }, [workOrders]);

  const maxDowntime = Math.max(...deptDowntime.map((d) => d.downtime), 10);

  const calBreakdown = useMemo(() => {
    const counts: Record<string, number> = { Valid: 0, 'Due soon': 0, Overdue: 0, None: 0 };
    for (const asset of assets) {
      const s = calibrationState(asset.next_cal_date);
      counts[s] = (counts[s] || 0) + 1;
    }
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .filter((item) => item.value > 0);
  }, [assets]);

  const totalAssets = assets.length || 1;
  const donutSegments = useMemo(() => {
    const radius = 58;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;
    return calBreakdown.map((seg) => {
      const fraction = seg.value / totalAssets;
      const length = fraction * circumference;
      const out = {
        ...seg,
        dashArray: `${length} ${circumference - length}`,
        dashOffset: -offset,
      };
      offset += length;
      return out;
    });
  }, [calBreakdown, totalAssets]);

  const monthlyFailures = useMemo(() => {
    const map = new Map<string, number>();
    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setUTCMonth(d.getUTCMonth() - i);
      const key = d.toISOString().slice(0, 7);
      map.set(key, 0);
    }
    for (const wo of workOrders) {
      const key = (wo.reported_at || '').slice(0, 7);
      if (map.has(key)) {
        map.set(key, (map.get(key) || 0) + 1);
      }
    }
    return Array.from(map.entries()).map(([key, failures]) => {
      const [yr, mo] = key.split('-');
      const label = new Date(Date.UTC(Number(yr), Number(mo) - 1, 1)).toLocaleDateString('en-GB', {
        month: 'short',
        year: '2-digit',
        timeZone: 'UTC',
      });
      return { label, failures };
    });
  }, [workOrders]);

  const maxFailures = Math.max(...monthlyFailures.map((m) => m.failures), 4);
  const capitalTotal = assets.reduce((sum, a) => sum + (Number(a.purchase_cost) || 0), 0);
  const coveredCount = assets.filter(
    (a) => a.contract_type === 'AMC' || a.contract_type === 'CMC',
  ).length;

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Extracts & audit packs"
        title="Reports"
        description="Department downtime, calibration standing, and audit-ready CSV extracts drawn directly from the live registers."
        actions={
          subscription.hasProFeatures ? (
          <>
            <button
              type="button"
              onClick={() =>
                downloadCsv(
                  'sunmedx-assets.csv',
                  assets.map((a) => ({
                    asset_tag: a.asset_tag,
                    name: a.name,
                    manufacturer: a.manufacturer,
                    model: a.model,
                    serial_number: a.serial_number,
                    cdsco_reg_no: a.cdsco_reg_no,
                    department: a.department,
                    criticality: a.criticality,
                    status: a.status,
                    contract_type: a.contract_type,
                    next_pm_date: a.next_pm_date || '',
                    next_cal_date: a.next_cal_date || '',
                  })),
                )
              }
              className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-[#E2E8F0] bg-white px-3 text-[12.5px] font-medium text-[#0F172A] hover:bg-[#F8FAFC] whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Assets CSV
            </button>
            <button
              type="button"
              onClick={() =>
                downloadCsv(
                  'sunmedx-work-orders.csv',
                  workOrders.map((w) => ({
                    wo_number: w.wo_number,
                    asset_tag: w.asset_tag,
                    equipment: w.equipment_name,
                    department: w.department,
                    reported_at: w.reported_at,
                    priority: w.priority,
                    status: w.status,
                    downtime_hours: w.downtime_hours ?? '',
                    engineer: w.engineer_name,
                    root_cause: w.root_cause || '',
                  })),
                )
              }
              className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-[#E2E8F0] bg-white px-3 text-[12.5px] font-medium text-[#0F172A] hover:bg-[#F8FAFC] whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Work orders CSV
            </button>
            <button
              type="button"
              onClick={() =>
                downloadCsv(
                  'sunmedx-calibration.csv',
                  calibrations.map((c) => ({
                    cal_code: c.cal_code,
                    asset_tag: c.asset_tag,
                    equipment: c.equipment_name,
                    calibration_date: c.calibration_date,
                    due_date: c.due_date,
                    agency: c.agency_name,
                    nabl_certificate: c.nabl_cert_no,
                    sticker: c.sticker_no,
                    result: c.result,
                  })),
                )
              }
              className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-[#E2E8F0] bg-white px-3 text-[12.5px] font-medium text-[#0F172A] hover:bg-[#F8FAFC] whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Calibration CSV
            </button>
          </>
          ) : undefined
        }
      />

      <div className="grid gap-5 lg:grid-cols-12">
        <section className="rounded-sm border border-[#E2E8F0] bg-white lg:col-span-6">
          <header className="flex items-baseline justify-between border-b border-[#E2E8F0] px-4 py-3">
            <span className="label-micro text-[#0F172A]">Downtime by department</span>
            <span className="font-mono text-[10.5px] text-slate-400">hours logged, all records</span>
          </header>
          <div className="p-5">
            {deptDowntime.length === 0 ? (
              <p className="py-12 text-center text-[13px] text-slate-400">No downtime logged yet.</p>
            ) : (
              <div className="space-y-3">
                {deptDowntime.map((row, idx) => {
                  const pct = Math.max((row.downtime / maxDowntime) * 100, 2);
                  const active = hoveredDept === row.department;
                  const barColor = DEPT_PALETTE[idx % DEPT_PALETTE.length];
                  return (
                    <div
                      key={row.department}
                      onMouseEnter={() => setHoveredDept(row.department)}
                      onMouseLeave={() => setHoveredDept(null)}
                      className={`grid grid-cols-12 items-center gap-3 rounded-sm px-1.5 py-1 transition-colors ${
                        active ? 'bg-[#F8FAFC]' : ''
                      }`}
                    >
                      <div className="col-span-4 truncate text-[12.5px] font-medium text-[#0F172A]">
                        {row.department}
                      </div>
                      <div className="col-span-6 h-4 overflow-hidden rounded-sm bg-[#F1F5F9]">
                        <div
                          className="h-full transition-opacity"
                          style={{
                            width: `${pct}%`,
                            backgroundColor: barColor,
                            opacity: hoveredDept && !active ? 0.55 : 1,
                          }}
                        />
                      </div>
                      <div className="col-span-2 text-right font-mono text-[12px] font-medium text-slate-700">
                        {row.downtime} h
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        <section className="rounded-sm border border-[#E2E8F0] bg-white lg:col-span-3">
          <header className="flex items-baseline justify-between border-b border-[#E2E8F0] px-4 py-3">
            <span className="label-micro text-[#0F172A]">Calibration position</span>
            <span className="font-mono text-[10px] text-slate-400">by validity</span>
          </header>
          <div className="flex flex-col items-center justify-center p-5">
            <svg viewBox="0 0 160 160" className="h-44 w-44">
              <circle
                cx="80"
                cy="80"
                r="58"
                fill="none"
                stroke="#F1F5F9"
                strokeWidth="22"
              />
              {donutSegments.map((seg) => (
                <circle
                  key={seg.name}
                  cx="80"
                  cy="80"
                  r="58"
                  fill="none"
                  stroke={CAL_COLORS[seg.name] || '#CBD5E1'}
                  strokeWidth="22"
                  strokeDasharray={seg.dashArray}
                  strokeDashoffset={seg.dashOffset}
                  transform="rotate(-90 80 80)"
                />
              ))}
              <text
                x="80"
                y="77"
                textAnchor="middle"
                className="fill-[#0F172A] font-heading text-[22px] font-bold"
              >
                {assets.length}
              </text>
              <text
                x="80"
                y="95"
                textAnchor="middle"
                className="fill-slate-400 font-mono text-[9px] uppercase"
              >
                Assets
              </text>
            </svg>
            <ul className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1.5">
              {calBreakdown.map((item) => (
                <li
                  key={item.name}
                  className="flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.04em] text-slate-600"
                >
                  <span
                    className="h-2.5 w-2.5 rounded-sm"
                    style={{ background: CAL_COLORS[item.name] || '#CBD5E1' }}
                  />
                  {item.name}: {item.value}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="rounded-sm border border-[#E2E8F0] bg-white lg:col-span-3">
          <header className="flex items-baseline justify-between border-b border-[#E2E8F0] px-4 py-3">
            <span className="label-micro text-[#0F172A]">Service contracts</span>
            <span className="font-mono text-[10px] text-slate-400">CMC / AMC cover</span>
          </header>
          <div className="p-5">
            <ContractCoverageChart assets={assets} />
          </div>
        </section>

        <div className="lg:col-span-6">
          <DepartmentEquipmentChart assets={assets} maxRows={8} />
        </div>

        <section className="rounded-sm border border-[#E2E8F0] bg-white lg:col-span-6">
          <header className="flex items-baseline justify-between border-b border-[#E2E8F0] px-4 py-3">
            <span className="label-micro text-[#0F172A]">Breakdown frequency</span>
            <span className="font-mono text-[10.5px] text-slate-400">
              work orders opened per month
            </span>
          </header>
          <div className="p-5">
            <div className="grid grid-cols-6 items-end gap-4 h-44 border-b border-[#E2E8F0] pb-2">
              {monthlyFailures.map((m) => {
                const heightPct = Math.max((m.failures / maxFailures) * 100, m.failures > 0 ? 12 : 4);
                const barFill =
                  m.failures >= 3
                    ? 'bg-[#E11D48]'
                    : m.failures === 2
                      ? 'bg-[#F59E0B]'
                      : m.failures === 1
                        ? 'bg-[#0284C7]'
                        : 'bg-slate-200';
                return (
                  <div key={m.label} className="flex h-full flex-col items-center justify-end gap-1.5">
                    <span className="font-mono text-[11px] font-medium text-slate-700">{m.failures}</span>
                    <div
                      className={`w-full max-w-[44px] rounded-t-sm transition-all ${barFill}`}
                      style={{ height: `${heightPct}%` }}
                    />
                  </div>
                );
              })}
            </div>
            <div className="mt-2 grid grid-cols-6 gap-4 text-center font-mono text-[10.5px] text-slate-500">
              {monthlyFailures.map((m) => (
                <span key={m.label}>{m.label}</span>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-[#E2E8F0] pt-3 font-mono text-[10px] uppercase tracking-[0.04em] text-slate-500">
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-[1px] bg-[#0284C7]" />1 fault
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-[1px] bg-[#F59E0B]" />2 faults
              </span>
              <span className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-[1px] bg-[#E11D48]" />3+ faults
              </span>
            </div>
          </div>
        </section>
      </div>

      <section className="overflow-hidden rounded-sm border border-[#E2E8F0] bg-white">
        <header className="border-b border-[#E2E8F0] px-4 py-3">
          <span className="label-micro text-[#0F172A]">Capital position</span>
        </header>
        <div className="grid gap-px bg-[#E2E8F0] sm:grid-cols-3">
          {[
            { k: 'Registered assets', v: String(assets.length), accent: 'border-t-2 border-t-[#0284C7]' },
            { k: 'Recorded capital value', v: formatINR(capitalTotal), accent: 'border-t-2 border-t-[#0D9488]' },
            { k: 'Under AMC / CMC', v: String(coveredCount), accent: 'border-t-2 border-t-[#4F46E5]' },
          ].map((stat) => (
            <div key={stat.k} className={`bg-white px-4 py-3.5 ${stat.accent}`}>
              <div className="label-micro">{stat.k}</div>
              <div className="kpi-value mt-1 text-[20px] font-bold text-[#0F172A]">{stat.v}</div>
            </div>
          ))}
        </div>
      </section>

      <p className="font-mono text-[10px] uppercase tracking-[0.04em] text-slate-400">
        Extracts reflect the register at {formatDateTime(new Date().toISOString())}
      </p>
    </div>
  );
}
