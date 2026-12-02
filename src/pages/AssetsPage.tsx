import { useEffect, useMemo, useState } from 'react';
import { Layers, Plus, Search, Upload } from 'lucide-react';
import { EmptyState, PageHeader } from '../components/PageHeader.tsx';
import { PlanGateBanner } from '../components/PlanGateBanner.tsx';
import { RecordModal } from '../components/RecordModal.tsx';
import { StatusTag } from '../components/StatusTag.tsx';
import { useCmms } from '../context/CmmsContext.tsx';
import { CRITICALITIES, DEPARTMENTS, calibrationState, formatDate } from '../lib/cmms.ts';
import { EQUIPMENT_FIELDS } from '../lib/formSchemas.ts';
import { Link, useRouter } from '../lib/router.tsx';

const TH_CLASS =
  'px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.05em] text-slate-500 font-medium whitespace-nowrap';
const TD_CLASS = 'px-4 py-3 text-[12.5px] text-slate-700 align-top';

export function AssetsPage() {
  const { search } = useRouter();
  const { assets, subscription, createAsset } = useCmms();
  const atLimit =
    subscription.assetLimit !== null && assets.length >= subscription.assetLimit;
  const canAddAsset = subscription.canWrite && !atLimit;

  const initialQ = useMemo(() => new URLSearchParams(search).get('q') || '', [search]);
  const [query, setQuery] = useState(initialQ);
  const [deptFilter, setDeptFilter] = useState('');
  const [critFilter, setCritFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    setQuery(initialQ);
  }, [initialQ]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return assets.filter((a) => {
      if (deptFilter && a.department !== deptFilter) return false;
      if (critFilter && a.criticality !== critFilter) return false;
      if (!q) return true;
      return [a.asset_tag, a.name, a.model, a.manufacturer, a.department, a.serial_number]
        .filter(Boolean)
        .some((field) => String(field).toLowerCase().includes(q));
    });
  }, [assets, query, deptFilter, critFilter]);

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Asset management"
        title="Asset master"
        description="One register for every medical device: identification, criticality, contract cover and the next maintenance and calibration due dates."
        actions={
          <>
            <Link
              to="/import"
              className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-[#E2E8F0] bg-white px-3 text-[13px] font-medium text-slate-600 hover:border-[#0369A1] hover:text-[#0F172A] whitespace-nowrap shrink-0"
            >
              <Upload className="h-3.5 w-3.5" />
              Import sheet
            </Link>
            <button
              type="button"
              disabled={!canAddAsset}
              onClick={() => setModalOpen(true)}
              className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-[#0369A1] px-3 text-[13px] font-medium text-white hover:bg-[#075985] disabled:opacity-50 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              Add equipment
            </button>
          </>
        }
      />

      {atLimit && (
        <PlanGateBanner
          feature={`Asset cap reached (${assets.length}/${subscription.assetLimit})`}
          reason={`Your ${subscription.planId} plan supports up to ${subscription.assetLimit} registered devices. Upgrade to Professional or Enterprise for higher capacity.`}
        />
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative w-full sm:max-w-xs">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Asset tag, device, serial"
            className="h-9 w-full rounded-sm border border-[#E2E8F0] bg-white pl-8 pr-3 font-mono text-[12px] text-[#0F172A] placeholder:text-slate-400 focus:border-[#0369A1] focus:outline-none"
          />
        </div>

        <select
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          aria-label="Filter by department"
          className="h-9 rounded-sm border border-[#E2E8F0] bg-white px-2.5 text-[13px] text-[#0F172A] focus:border-[#0369A1] focus:outline-none"
        >
          <option value="">All departments</option>
          {DEPARTMENTS.map((dept) => (
            <option key={dept} value={dept}>
              {dept}
            </option>
          ))}
        </select>

        <select
          value={critFilter}
          onChange={(e) => setCritFilter(e.target.value)}
          aria-label="Filter by criticality"
          className="h-9 rounded-sm border border-[#E2E8F0] bg-white px-2.5 text-[13px] text-[#0F172A] focus:border-[#0369A1] focus:outline-none"
        >
          <option value="">All criticality</option>
          {CRITICALITIES.map((crit) => (
            <option key={crit} value={crit}>
              {crit}
            </option>
          ))}
        </select>

        <span className="ml-auto font-mono text-[10.5px] uppercase tracking-[0.05em] text-slate-400">
          {filtered.length} of {assets.length} assets
        </span>
      </div>

      <div className="overflow-hidden rounded-sm border border-[#E2E8F0] bg-white">
        {filtered.length === 0 ? (
          <EmptyState
            icon={Layers}
            title={assets.length ? 'No asset matches this filter' : 'No equipment registered yet'}
            body={
              assets.length
                ? 'Adjust the search or filters to find the device.'
                : 'Add the first device to start its history card, maintenance schedule and calibration record.'
            }
            action={
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="inline-flex h-9 items-center rounded-sm bg-[#0369A1] px-3 text-[12.5px] font-medium text-white"
              >
                Add equipment
              </button>
            }
          />
        ) : (
          <div className="scroll-thin overflow-x-auto">
            <table className="w-full min-w-[900px] text-left">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
                  <th className={TH_CLASS}>Asset</th>
                  <th className={TH_CLASS}>Department</th>
                  <th className={TH_CLASS}>Criticality</th>
                  <th className={TH_CLASS}>Status</th>
                  <th className={TH_CLASS}>Next PPM</th>
                  <th className={TH_CLASS}>Calibration</th>
                  <th className={TH_CLASS}>Cover</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filtered.map((asset) => {
                  const calState = calibrationState(asset.next_cal_date);
                  return (
                    <tr key={asset.id} className="hover:bg-[#F8FAFC]">
                      <td className={TD_CLASS}>
                        <Link to={`/assets/${asset.id}`} className="group block">
                          <span className="tag-mono rounded-sm border border-[#E2E8F0] bg-white px-1.5 py-0.5 text-slate-600 group-hover:border-[#0369A1] group-hover:text-[#0369A1]">
                            {asset.asset_tag}
                          </span>
                          <div className="mt-1 font-medium text-[#0F172A] group-hover:text-[#0369A1]">
                            {asset.name}
                          </div>
                          <div className="text-[11.5px] text-slate-500">
                            {[asset.manufacturer, asset.model].filter(Boolean).join(' · ') || '—'}
                          </div>
                        </Link>
                      </td>
                      <td className={TD_CLASS}>
                        <div>{asset.department || '—'}</div>
                        <div className="text-[11.5px] text-slate-400">{asset.location || '—'}</div>
                      </td>
                      <td className={TD_CLASS}>
                        <StatusTag value={asset.criticality} />
                      </td>
                      <td className={TD_CLASS}>
                        <StatusTag value={asset.status} />
                      </td>
                      <td className={TD_CLASS}>
                        <span className="font-mono text-[11.5px]">
                          {formatDate(asset.next_pm_date)}
                        </span>
                      </td>
                      <td className={TD_CLASS}>
                        <div className="flex flex-col items-start gap-1">
                          <StatusTag value={calState === 'None' ? 'Not set' : calState} />
                          <span className="font-mono text-[10.5px] text-slate-400">
                            {formatDate(asset.next_cal_date)}
                          </span>
                        </div>
                      </td>
                      <td className={TD_CLASS}>
                        <div className="font-mono text-[11.5px] text-[#0F172A]">
                          {asset.contract_type || 'None'}
                        </div>
                        <div className="text-[11px] text-slate-400">{asset.vendor_name || '—'}</div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <RecordModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title="Add medical equipment"
        description="Register a biomedical asset onto the hospital master inventory."
        fields={EQUIPMENT_FIELDS}
        initial={{ status: 'Active', criticality: 'High Risk', contract_type: 'AMC' }}
        onSubmit={async (values) => {
          await createAsset(values);
        }}
        submitLabel="Register equipment"
      />
    </div>
  );
}
