import { useMemo, useState } from 'react';
import { Check, ClipboardList, Plus } from 'lucide-react';
import { EmptyState, PageHeader } from '../components/PageHeader.tsx';
import { RecordModal } from '../components/RecordModal.tsx';
import { StatusTag } from '../components/StatusTag.tsx';
import { useCmms } from '../context/CmmsContext.tsx';
import {
  addFrequencyMonths,
  daysUntil,
  formatDate,
  nextCode,
  todayISO,
} from '../lib/cmms.ts';
import { PM_TASK_FIELDS } from '../lib/formSchemas.ts';
import { Link } from '../lib/router.tsx';
import type { PmTask } from '../types/cmms.ts';

const TH_CLASS =
  'px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.05em] text-slate-500 font-medium whitespace-nowrap';
const TD_CLASS = 'px-4 py-3 text-[12.5px] text-slate-700 align-top';

export function PpmPage() {
  const { assets, pmTasks, createPmTask, updatePmTask } = useCmms();
  const [modalOpen, setModalOpen] = useState(false);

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
      PM_TASK_FIELDS.map((f) =>
        f.name === 'equipment_id' ? { ...f, options: equipmentOptions } : f,
      ),
    [equipmentOptions],
  );

  const enriched = useMemo(() => {
    return pmTasks
      .map((pm) => {
        const delta = daysUntil(pm.scheduled_date);
        const state =
          pm.status === 'Completed'
            ? 'Completed'
            : delta !== null && delta < 0
              ? 'Overdue'
              : delta !== null && delta <= 30
                ? 'Due soon'
                : 'Scheduled';
        return { ...pm, state, delta };
      })
      .sort((a, b) => {
        if (a.status === 'Completed' && b.status !== 'Completed') return 1;
        if (a.status !== 'Completed' && b.status === 'Completed') return -1;
        return (a.delta ?? 9999) - (b.delta ?? 9999);
      });
  }, [pmTasks]);

  const summary = useMemo(
    () => ({
      overdue: enriched.filter((p) => p.state === 'Overdue').length,
      due: enriched.filter((p) => p.state === 'Due soon').length,
      completed: enriched.filter((p) => p.status === 'Completed').length,
    }),
    [enriched],
  );

  const handleMarkComplete = async (pm: PmTask) => {
    const completedDate = todayISO();
    const nextPm = addFrequencyMonths(completedDate, pm.frequency || 'Quarterly');
    await updatePmTask(pm.id, {
      status: 'Completed',
      completed_date: completedDate,
      next_pm_date: nextPm,
    } as Partial<PmTask> & { next_pm_date: string });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Preventive maintenance"
        title="PPM programme"
        description="Frequency-based planned preventive maintenance schedules with electrical leakage checks and engineer sign-off."
        actions={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-[#0369A1] px-3 text-[13px] font-medium text-white hover:bg-[#075985] whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            Schedule PPM
          </button>
        }
      />

      <div className="grid gap-px overflow-hidden rounded-sm border border-[#E2E8F0] bg-[#E2E8F0] sm:grid-cols-3">
        {[
          { k: 'Overdue', v: summary.overdue, tone: 'text-red-600' },
          { k: 'Due within 30 days', v: summary.due, tone: 'text-amber-600' },
          { k: 'Completed', v: summary.completed, tone: 'text-emerald-600' },
        ].map((stat) => (
          <div key={stat.k} className="bg-white px-4 py-3">
            <div className="label-micro">{stat.k}</div>
            <div className={`mt-1 font-heading text-[24px] font-bold leading-none font-mono ${stat.tone}`}>
              {stat.v}
            </div>
          </div>
        ))}
      </div>

      <div className="overflow-hidden rounded-sm border border-[#E2E8F0] bg-white">
        {enriched.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No PPM scheduled"
            body="Schedule the first preventive maintenance task to build the device's planned maintenance record."
            action={
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="inline-flex h-9 items-center rounded-sm bg-[#0369A1] px-3 text-[12.5px] font-medium text-white"
              >
                Schedule PPM
              </button>
            }
          />
        ) : (
          <div className="scroll-thin overflow-x-auto">
            <table className="w-full min-w-[920px] text-left">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
                  <th className={TH_CLASS}>Task</th>
                  <th className={TH_CLASS}>Asset</th>
                  <th className={TH_CLASS}>Frequency</th>
                  <th className={TH_CLASS}>Scheduled</th>
                  <th className={TH_CLASS}>Engineer</th>
                  <th className={TH_CLASS}>Status</th>
                  <th className={TH_CLASS}>Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {enriched.map((pm) => (
                  <tr key={pm.id} className="hover:bg-[#F8FAFC]">
                    <td className={TD_CLASS}>
                      <div className="font-mono text-[11.5px] font-medium text-[#0F172A]">
                        {pm.pm_code}
                      </div>
                      <div className="mt-1 max-w-xs text-[12px] text-slate-500">
                        {pm.checklist_summary || 'Standard PPM scope'}
                      </div>
                    </td>
                    <td className={TD_CLASS}>
                      <Link
                        to={`/assets/${pm.equipment_id}`}
                        className="tag-mono rounded-sm border border-[#E2E8F0] bg-white px-1.5 py-0.5 text-slate-600 hover:border-[#0369A1] hover:text-[#0369A1]"
                      >
                        {pm.asset_tag}
                      </Link>
                      <div className="mt-1 font-medium text-[#0F172A]">{pm.equipment_name}</div>
                      <div className="text-[11.5px] text-slate-400">{pm.department || '—'}</div>
                    </td>
                    <td className={TD_CLASS}>{pm.frequency}</td>
                    <td className={TD_CLASS}>
                      <div className="font-mono text-[11.5px]">
                        {formatDate(pm.scheduled_date)}
                      </div>
                      {pm.completed_date && (
                        <div className="mt-0.5 font-mono text-[10.5px] text-emerald-600">
                          Done {formatDate(pm.completed_date)}
                        </div>
                      )}
                    </td>
                    <td className={TD_CLASS}>
                      <div>{pm.engineer_name || '—'}</div>
                      {pm.leakage_current_ua !== undefined && (
                        <div className="font-mono text-[10.5px] text-slate-400">
                          Leakage: {pm.leakage_current_ua} µA
                        </div>
                      )}
                    </td>
                    <td className={TD_CLASS}>
                      <StatusTag value={pm.state} />
                    </td>
                    <td className={TD_CLASS}>
                      {pm.status !== 'Completed' ? (
                        <button
                          type="button"
                          onClick={() => handleMarkComplete(pm)}
                          className="inline-flex items-center gap-1 rounded-sm border border-[#E2E8F0] bg-white px-2.5 py-1 text-[12px] font-medium text-[#0F172A] hover:border-emerald-600 hover:text-emerald-700 whitespace-nowrap"
                        >
                          <Check className="h-3.5 w-3.5" />
                          Mark complete
                        </button>
                      ) : (
                        <span className="font-mono text-[11px] text-slate-400">Signed off</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <RecordModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        title="Schedule preventive maintenance"
        description="Assign frequency, scheduled date, and checklist scope."
        fields={fields}
        initial={{ frequency: 'Quarterly', scheduled_date: todayISO() }}
        onFieldChange={(name, val, draft) => {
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
        }}
        onSubmit={async (values) => {
          await createPmTask({
            ...values,
            pm_code: nextCode('PM', pmTasks.map((p) => p.pm_code)),
            status: 'Scheduled',
          });
        }}
        submitLabel="Schedule PPM"
      />
    </div>
  );
}
