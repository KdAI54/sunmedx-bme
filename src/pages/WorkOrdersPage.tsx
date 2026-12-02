import { useEffect, useMemo, useState } from 'react';
import { Plus, Wrench } from 'lucide-react';
import { EmptyState, PageHeader } from '../components/PageHeader.tsx';
import { RecordModal } from '../components/RecordModal.tsx';
import { StatusTag } from '../components/StatusTag.tsx';
import { useCmms } from '../context/CmmsContext.tsx';
import {
  WO_STATUSES,
  calculateHoursBetween,
  formatDateTime,
  nextCode,
} from '../lib/cmms.ts';
import { WORK_ORDER_FIELDS } from '../lib/formSchemas.ts';
import { Link, useRouter } from '../lib/router.tsx';
import type { WorkOrder } from '../types/cmms.ts';

const TH_CLASS =
  'px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.05em] text-slate-500 font-medium whitespace-nowrap';
const TD_CLASS = 'px-4 py-3 text-[12.5px] text-slate-700 align-top';

export function WorkOrdersPage() {
  const { search } = useRouter();
  const { assets, workOrders, createWorkOrder, updateWorkOrder } = useCmms();
  const [createOpen, setCreateOpen] = useState(false);
  const [editingWo, setEditingWo] = useState<WorkOrder | null>(null);
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    if (new URLSearchParams(search).get('new') === '1') {
      setCreateOpen(true);
    }
  }, [search]);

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
      WORK_ORDER_FIELDS.map((f) =>
        f.name === 'equipment_id' ? { ...f, options: equipmentOptions } : f,
      ),
    [equipmentOptions],
  );

  const filtered = useMemo(() => {
    return workOrders
      .filter((w) => !statusFilter || w.status === statusFilter)
      .sort((a, b) => {
        const aDone = a.status === 'Resolved' ? 1 : 0;
        const bDone = b.status === 'Resolved' ? 1 : 0;
        if (aDone !== bDone) return aDone - bDone;
        return new Date(b.reported_at || 0).getTime() - new Date(a.reported_at || 0).getTime();
      });
  }, [workOrders, statusFilter]);

  const enrichEquipmentFields = (
    name: string,
    val: string,
    draft: Record<string, unknown>,
  ) => {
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
        eyebrow="Maintenance"
        title="Work orders"
        description="Breakdowns and corrective work against the register. Downtime recorded here feeds the fleet MTBF and uptime measures."
        actions={
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-[#0369A1] px-3 text-[13px] font-medium text-white hover:bg-[#075985] whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            Log breakdown
          </button>
        }
      />

      <div className="flex flex-wrap items-center gap-1.5">
        {['', ...WO_STATUSES].map((status) => (
          <button
            key={status || 'all'}
            type="button"
            onClick={() => setStatusFilter(status)}
            className={`rounded-sm px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.05em] transition-colors whitespace-nowrap shrink-0 ${
              statusFilter === status
                ? 'bg-[#0F172A] text-white'
                : 'bg-white text-slate-500 ring-1 ring-inset ring-[#E2E8F0] hover:bg-[#F8FAFC]'
            }`}
          >
            {status || 'All'}
          </button>
        ))}
        <span className="ml-auto font-mono text-[10.5px] uppercase tracking-[0.05em] text-slate-400">
          {filtered.length} records
        </span>
      </div>

      <div className="overflow-hidden rounded-sm border border-[#E2E8F0] bg-white">
        {filtered.length === 0 ? (
          <EmptyState
            icon={Wrench}
            title="No work orders here"
            body="Log a breakdown to start the downtime clock and build the device's service history."
            action={
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="inline-flex h-9 items-center rounded-sm bg-[#0369A1] px-3 text-[12.5px] font-medium text-white"
              >
                Log breakdown
              </button>
            }
          />
        ) : (
          <div className="scroll-thin overflow-x-auto">
            <table className="w-full min-w-[920px] text-left">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
                  <th className={TH_CLASS}>Work order</th>
                  <th className={TH_CLASS}>Asset</th>
                  <th className={TH_CLASS}>Fault</th>
                  <th className={TH_CLASS}>Priority</th>
                  <th className={TH_CLASS}>Status</th>
                  <th className={TH_CLASS}>Downtime</th>
                  <th className={TH_CLASS}>Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {filtered.map((wo) => (
                  <tr key={wo.id} className="hover:bg-[#F8FAFC]">
                    <td className={TD_CLASS}>
                      <div className="font-mono text-[11.5px] font-medium text-[#0F172A]">
                        {wo.wo_number}
                      </div>
                      <div className="mt-0.5 font-mono text-[10.5px] text-slate-400">
                        {formatDateTime(wo.reported_at)}
                      </div>
                    </td>
                    <td className={TD_CLASS}>
                      <Link
                        to={`/assets/${wo.equipment_id}`}
                        className="tag-mono rounded-sm border border-[#E2E8F0] bg-white px-1.5 py-0.5 text-slate-600 hover:border-[#0369A1] hover:text-[#0369A1]"
                      >
                        {wo.asset_tag}
                      </Link>
                      <div className="mt-1 font-medium text-[#0F172A]">{wo.equipment_name}</div>
                      <div className="text-[11.5px] text-slate-400">{wo.department || '—'}</div>
                    </td>
                    <td className={TD_CLASS}>
                      <div className="max-w-sm text-[#0F172A]">{wo.fault_description}</div>
                      {wo.root_cause && (
                        <div className="mt-1 text-[11.5px] text-slate-500">
                          RCA: {wo.root_cause}
                        </div>
                      )}
                      {wo.engineer_name && (
                        <div className="mt-1 font-mono text-[10.5px] text-slate-400">
                          Engineer: {wo.engineer_name}
                        </div>
                      )}
                    </td>
                    <td className={TD_CLASS}>
                      <StatusTag value={wo.priority} />
                    </td>
                    <td className={TD_CLASS}>
                      <StatusTag value={wo.status} />
                    </td>
                    <td className={TD_CLASS}>
                      <span className="font-mono text-[12px] text-[#0F172A]">
                        {wo.downtime_hours !== undefined && wo.downtime_hours !== null
                          ? `${wo.downtime_hours} h`
                          : 'Active'}
                      </span>
                    </td>
                    <td className={TD_CLASS}>
                      <button
                        type="button"
                        onClick={() => setEditingWo(wo)}
                        className="rounded-sm border border-[#E2E8F0] bg-white px-2.5 py-1 text-[12px] font-medium text-[#0F172A] hover:border-[#0369A1] hover:text-[#0369A1] whitespace-nowrap"
                      >
                        Update
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <RecordModal
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Log equipment breakdown"
        description="Start the downtime clock and assign a biomedical engineer."
        fields={fields}
        initial={{
          priority: 'High',
          status: 'Open',
          downtime_start: new Date().toISOString().slice(0, 16),
        }}
        onFieldChange={enrichEquipmentFields}
        onSubmit={async (values) => {
          const nowIso = new Date().toISOString();
          const downtimeStart = String(values.downtime_start || nowIso);
          const downtimeEnd = values.downtime_end ? String(values.downtime_end) : undefined;
          await createWorkOrder({
            ...values,
            wo_number: nextCode('WO', workOrders.map((w) => w.wo_number)),
            reported_at: nowIso,
            downtime_start: downtimeStart,
            downtime_end: downtimeEnd,
            downtime_hours: calculateHoursBetween(downtimeStart, downtimeEnd) ?? undefined,
          });
        }}
        submitLabel="Open work order"
      />

      <RecordModal
        open={Boolean(editingWo)}
        onOpenChange={(open) => {
          if (!open) setEditingWo(null);
        }}
        title={editingWo ? `Update ${editingWo.wo_number}` : 'Update work order'}
        description="Record root cause, spares consumed, and verification test results."
        fields={fields}
        initial={
          editingWo
            ? {
                ...editingWo,
                downtime_start: editingWo.downtime_start
                  ? editingWo.downtime_start.slice(0, 16)
                  : '',
                downtime_end: editingWo.downtime_end ? editingWo.downtime_end.slice(0, 16) : '',
              }
            : undefined
        }
        onFieldChange={enrichEquipmentFields}
        onSubmit={async (values) => {
          if (!editingWo) return;
          const downtimeHours = calculateHoursBetween(
            String(values.downtime_start || ''),
            String(values.downtime_end || ''),
          );
          await updateWorkOrder(editingWo.id, {
            ...values,
            downtime_hours: downtimeHours ?? editingWo.downtime_hours,
          });
        }}
        submitLabel="Save update"
      />
    </div>
  );
}
