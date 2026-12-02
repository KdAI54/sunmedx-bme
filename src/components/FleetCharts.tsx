import { useMemo, useState } from 'react';
import type { Equipment } from '../types/cmms.ts';

const STATUS_SERIES = [
  { key: 'Active', label: 'Active', hex: '#10B981', text: 'text-emerald-700', bgSoft: 'bg-emerald-50/70' },
  { key: 'Under Repair', label: 'Under repair', hex: '#F59E0B', text: 'text-amber-700', bgSoft: 'bg-amber-50/70' },
  { key: 'Idle', label: 'Idle / standby', hex: '#4F46E5', text: 'text-indigo-700', bgSoft: 'bg-indigo-50/70' },
  { key: 'Condemned', label: 'Condemned', hex: '#64748B', text: 'text-slate-600', bgSoft: 'bg-slate-100/80' },
] as const;

export function FleetStatusSpectrum({ assets }: { assets: Equipment[] }) {
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const total = assets.length;

  const breakdown = useMemo(() => {
    const counts = new Map<string, number>();
    for (const a of assets) {
      counts.set(a.status, (counts.get(a.status) || 0) + 1);
    }
    return STATUS_SERIES.map((item) => {
      const count = counts.get(item.key) || 0;
      const pct = total > 0 ? Math.round((count / total) * 100) : 0;
      return { ...item, count, pct };
    });
  }, [assets, total]);

  const activeItem = breakdown.find((b) => b.key === hoveredKey) || null;

  return (
    <section className="overflow-hidden rounded-sm border border-[#E2E8F0] bg-white">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] px-4 py-3">
        <span className="label-micro text-[#0F172A]">Fleet operational state</span>
        <span className="font-mono text-[10.5px] text-slate-500">
          {activeItem
            ? `${activeItem.label}: ${activeItem.count} devices (${activeItem.pct}%)`
            : `${total} total registered devices`}
        </span>
      </header>

      <div className="p-4">
        <div
          className="flex h-3 w-full overflow-hidden rounded-sm bg-[#F1F5F9]"
          role="img"
          aria-label="Fleet operational status distribution"
        >
          {total === 0 ? (
            <div className="h-full w-full bg-slate-200" />
          ) : (
            breakdown.map((item) =>
              item.count > 0 ? (
                <div
                  key={item.key}
                  onMouseEnter={() => setHoveredKey(item.key)}
                  onMouseLeave={() => setHoveredKey(null)}
                  className="h-full transition-opacity first:rounded-l-sm last:rounded-r-sm"
                  style={{
                    width: `${(item.count / total) * 100}%`,
                    backgroundColor: item.hex,
                    opacity: hoveredKey && hoveredKey !== item.key ? 0.35 : 1,
                  }}
                  title={`${item.label}: ${item.count} (${item.pct}%)`}
                />
              ) : null,
            )
          )}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
          {breakdown.map((item) => {
            const focused = hoveredKey === item.key;
            return (
              <div
                key={item.key}
                onMouseEnter={() => setHoveredKey(item.key)}
                onMouseLeave={() => setHoveredKey(null)}
                className={`rounded-sm border border-[#E2E8F0] px-3 py-2.5 transition-colors ${
                  focused ? item.bgSoft : 'bg-[#F8FAFC]/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.04em] text-slate-600">
                    <span
                      className="h-2 w-2 shrink-0 rounded-[1px]"
                      style={{ backgroundColor: item.hex }}
                    />
                    {item.label}
                  </span>
                  <span className="font-mono text-[10px] text-slate-400">{item.pct}%</span>
                </div>
                <div className={`kpi-value mt-1.5 text-[20px] font-bold ${item.text}`}>
                  {item.count}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

const RISK_SERIES = [
  { key: 'Life Support', label: 'Life support', hex: '#E11D48' },
  { key: 'High Risk', label: 'High risk', hex: '#F59E0B' },
  { key: 'Medium Risk', label: 'Medium risk', hex: '#0284C7' },
  { key: 'Low Risk', label: 'Low risk', hex: '#0D9488' },
] as const;

export function DepartmentEquipmentChart({
  assets,
  maxRows = 7,
}: {
  assets: Equipment[];
  maxRows?: number;
}) {
  const [hoveredDept, setHoveredDept] = useState<string | null>(null);

  const rows = useMemo(() => {
    const map = new Map<
      string,
      {
        department: string;
        total: number;
        counts: Record<string, number>;
      }
    >();

    for (const a of assets) {
      const dept = a.department || 'Unassigned';
      const entry = map.get(dept) || {
        department: dept,
        total: 0,
        counts: { 'Life Support': 0, 'High Risk': 0, 'Medium Risk': 0, 'Low Risk': 0 },
      };
      entry.total += 1;
      const crit = entry.counts[a.criticality] !== undefined ? a.criticality : 'Medium Risk';
      entry.counts[crit] += 1;
      map.set(dept, entry);
    }

    return Array.from(map.values())
      .sort((a, b) => b.total - a.total)
      .slice(0, maxRows);
  }, [assets, maxRows]);

  const maxCount = Math.max(...rows.map((r) => r.total), 1);
  const activeRow = rows.find((r) => r.department === hoveredDept) || null;

  return (
    <section className="overflow-hidden rounded-sm border border-[#E2E8F0] bg-white">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E8F0] px-4 py-3">
        <span className="label-micro text-[#0F172A]">Fleet mix by department &amp; risk class</span>
        <span className="font-mono text-[10.5px] text-slate-500">
          {activeRow
            ? `${activeRow.department}: ${activeRow.counts['Life Support']} life-support, ${activeRow.counts['High Risk']} high-risk`
            : 'hover bar for criticality split'}
        </span>
      </header>

      <div className="p-4">
        {rows.length === 0 ? (
          <p className="py-10 text-center text-[13px] text-slate-400">
            No department records available yet.
          </p>
        ) : (
          <>
            <div className="space-y-2.5">
              {rows.map((row) => {
                const isHovered = hoveredDept === row.department;
                return (
                  <div
                    key={row.department}
                    onMouseEnter={() => setHoveredDept(row.department)}
                    onMouseLeave={() => setHoveredDept(null)}
                    className={`grid grid-cols-12 items-center gap-3 rounded-sm px-1.5 py-1 transition-colors ${
                      isHovered ? 'bg-[#F8FAFC]' : ''
                    }`}
                  >
                    <div className="col-span-4 truncate text-[12.5px] font-medium text-[#0F172A]">
                      {row.department}
                    </div>
                    <div className="col-span-6">
                      <div
                        className="flex h-3.5 overflow-hidden rounded-sm bg-[#F1F5F9]"
                        style={{ width: `${Math.max((row.total / maxCount) * 100, 12)}%` }}
                      >
                        {RISK_SERIES.map((risk) => {
                          const count = row.counts[risk.key] || 0;
                          if (count === 0) return null;
                          return (
                            <div
                              key={risk.key}
                              style={{
                                width: `${(count / row.total) * 100}%`,
                                backgroundColor: risk.hex,
                              }}
                              title={`${row.department} · ${risk.label}: ${count}`}
                            />
                          );
                        })}
                      </div>
                    </div>
                    <div className="col-span-2 text-right font-mono text-[11.5px] font-medium text-slate-700">
                      {row.total} {row.total === 1 ? 'unit' : 'units'}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1.5 border-t border-[#E2E8F0] pt-3">
              {RISK_SERIES.map((risk) => (
                <span
                  key={risk.key}
                  className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.04em] text-slate-600"
                >
                  <span
                    className="h-2 w-2 rounded-[1px]"
                    style={{ backgroundColor: risk.hex }}
                  />
                  {risk.label}
                </span>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

export interface RadarPillar {
  label: string;
  shortLabel: string;
  value: number | null;
  color: string;
}

export function ComplianceRadarChart({ pillars }: { pillars: RadarPillar[] }) {
  const cx = 150;
  const cy = 128;
  const radius = 84;
  const rings = [25, 50, 75, 100];

  const vertexCoords = (index: number, pct: number) => {
    const angle = -Math.PI / 2 + (index * 2 * Math.PI) / pillars.length;
    const r = (Math.max(0, Math.min(100, pct)) / 100) * radius;
    return {
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
      labelX: cx + (radius + 22) * Math.cos(angle),
      labelY: cy + (radius + 18) * Math.sin(angle),
    };
  };

  const polygonPoints = pillars
    .map((p, idx) => {
      const pt = vertexCoords(idx, p.value ?? 0);
      return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <div className="flex flex-col items-center">
      <svg
        viewBox="0 0 300 258"
        className="w-full max-w-[300px]"
        role="img"
        aria-label="Five-pillar NABH compliance radar"
      >
        {rings.map((ring) => {
          const pts = pillars
            .map((_, idx) => {
              const pt = vertexCoords(idx, ring);
              return `${pt.x.toFixed(1)},${pt.y.toFixed(1)}`;
            })
            .join(' ');
          return (
            <polygon
              key={ring}
              points={pts}
              fill="none"
              stroke={ring === 100 ? '#CBD5E1' : '#E2E8F0'}
              strokeDasharray={ring === 100 ? undefined : '2 3'}
              strokeWidth="1"
            />
          );
        })}

        {pillars.map((p, idx) => {
          const outer = vertexCoords(idx, 100);
          return (
            <line
              key={p.shortLabel}
              x1={cx}
              y1={cy}
              x2={outer.x}
              y2={outer.y}
              stroke="#E2E8F0"
              strokeWidth="1"
            />
          );
        })}

        <polygon
          points={polygonPoints}
          fill="rgba(2, 132, 199, 0.14)"
          stroke="#0369A1"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {pillars.map((p, idx) => {
          const pt = vertexCoords(idx, p.value ?? 0);
          const outer = vertexCoords(idx, 100);
          const textAnchor =
            Math.abs(outer.labelX - cx) < 10 ? 'middle' : outer.labelX > cx ? 'start' : 'end';
          return (
            <g key={p.shortLabel}>
              <circle
                cx={pt.x}
                cy={pt.y}
                r="4.2"
                fill={p.color}
                stroke="#FFFFFF"
                strokeWidth="1.5"
              />
              <text
                x={outer.labelX}
                y={outer.labelY - 2}
                textAnchor={textAnchor}
                className="fill-[#0F172A] font-mono text-[9.5px] font-semibold uppercase"
              >
                {p.shortLabel}
              </text>
              <text
                x={outer.labelX}
                y={outer.labelY + 10}
                textAnchor={textAnchor}
                style={{ fill: p.color }}
                className="font-mono text-[9.5px] font-medium"
              >
                {p.value === null ? '—' : `${p.value.toFixed(0)}%`}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

const CONTRACT_COLORS: Record<string, string> = {
  CMC: '#10B981',
  AMC: '#0284C7',
  Warranty: '#4F46E5',
  None: '#94A3B8',
};

export function ContractCoverageChart({ assets }: { assets: Equipment[] }) {
  const total = assets.length || 1;
  const segments = useMemo(() => {
    const counts: Record<string, number> = { CMC: 0, AMC: 0, Warranty: 0, None: 0 };
    for (const a of assets) {
      const k = counts[a.contract_type] !== undefined ? a.contract_type : 'None';
      counts[k] += 1;
    }
    const radius = 58;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;
    return Object.entries(counts)
      .filter(([, value]) => value > 0)
      .map(([name, value]) => {
        const len = (value / total) * circumference;
        const out = {
          name,
          value,
          pct: Math.round((value / total) * 100),
          color: CONTRACT_COLORS[name] || '#94A3B8',
          dashArray: `${len} ${circumference - len}`,
          dashOffset: -offset,
        };
        offset += len;
        return out;
      });
  }, [assets, total]);

  const covered = assets.filter((a) => a.contract_type !== 'None').length;
  const coveredPct = assets.length ? Math.round((covered / assets.length) * 100) : 0;

  return (
    <div className="flex flex-col items-center justify-center">
      <svg viewBox="0 0 160 160" className="h-44 w-44" role="img" aria-label="Service contract split">
        <circle cx="80" cy="80" r="58" fill="none" stroke="#F1F5F9" strokeWidth="22" />
        {segments.map((seg) => (
          <circle
            key={seg.name}
            cx="80"
            cy="80"
            r="58"
            fill="none"
            stroke={seg.color}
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
          {coveredPct}%
        </text>
        <text
          x="80"
          y="95"
          textAnchor="middle"
          className="fill-slate-400 font-mono text-[9px] uppercase"
        >
          Covered
        </text>
      </svg>

      <ul className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1.5">
        {segments.map((seg) => (
          <li
            key={seg.name}
            className="flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-[0.04em] text-slate-600"
          >
            <span className="h-2.5 w-2.5 rounded-sm" style={{ background: seg.color }} />
            {seg.name}: {seg.value} ({seg.pct}%)
          </li>
        ))}
      </ul>
    </div>
  );
}
