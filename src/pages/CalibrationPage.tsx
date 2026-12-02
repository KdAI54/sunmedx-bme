import { useMemo, useState } from 'react';
import { Activity, Plus } from 'lucide-react';
import { EmptyState, PageHeader } from '../components/PageHeader.tsx';
import { RecordModal } from '../components/RecordModal.tsx';
import { StatusTag } from '../components/StatusTag.tsx';
import { useCmms } from '../context/CmmsContext.tsx';
import {
  calibrationState,
  daysUntil,
  formatDate,
  nextCode,
  todayISO,
} from '../lib/cmms.ts';
import { CALIBRATION_FIELDS } from '../lib/formSchemas.ts';
import { Link } from '../lib/router.tsx';

const TH_CLASS =
  'px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.05em] text-slate-500 font-medium whitespace-nowrap';
const TD_CLASS = 'px-4 py-3 text-[12.5px] text-slate-700 align-top';

export function CalibrationPage() {
  const { assets, calibrations, createCalibration } = useCmms();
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
      CALIBRATION_FIELDS.map((f) =>
        f.name === 'equipment_id' ? { ...f, options: equipmentOptions } : f,
      ),
    [equipmentOptions],
  );

  const rows = useMemo(
    () =>
      calibrations
        .map((cal) => ({ ...cal, state: calibrationState(cal.due_date) }))
        .sort((a, b) => (daysUntil(a.due_date) ?? 9999) - (daysUntil(b.due_date) ?? 9999)),
    [calibrations],
  );

  const counts = useMemo(
    () => ({
      valid: rows.filter((r) => r.state === 'Valid').length,
      due: rows.filter((r) => r.state === 'Due soon').length,
      overdue: rows.filter((r) => r.state === 'Overdue').length,
    }),
    [rows],
  );

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Metrology"
        title="Calibration & performance"
        description="NABL-traceable calibration certificates with sticker validity. Recording a certificate updates the asset's next due date."
        actions={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-[#0369A1] px-3 text-[13px] font-medium text-white hover:bg-[#075985] whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            Record calibration
          </button>
        }
      />

      <div className="grid gap-px overflow-hidden rounded-sm border border-[#E2E8F0] bg-[#E2E8F0] sm:grid-cols-3">
        {[
          { k: 'Valid certificates', v: counts.valid, tone: 'text-emerald-600' },
          { k: 'Due within 30 days', v: counts.due, tone: 'text-amber-600' },
          { k: 'Overdue', v: counts.overdue, tone: 'text-red-600' },
        ].map((item) => (
          <div key={item.k} className="bg-white px-4 py-3">
            <div className="label-micro">{item.k}</div>
            <div className={`mt-1 font-heading text-[24px] font-bold leading-none font-mono ${item.tone}`}>
              {item.v}
            </div>
          </div>
        ))}
      </div>

      <div className="overflow-hidden rounded-sm border border-[#E2E8F0] bg-white">
        {rows.length === 0 ? (
          <EmptyState
            icon={Activity}
            title="No calibration on record"
            body="Record a NABL certificate to start the traceability chain for this fleet."
            action={
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="inline-flex h-9 items-center rounded-sm bg-[#0369A1] px-3 text-[12.5px] font-medium text-white"
              >
                Record calibration
              </button>
            }
          />
        ) : (
          <div className="scroll-thin overflow-x-auto">
            <table className="w-full min-w-[980px] text-left">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
                  <th className={TH_CLASS}>Asset</th>
                  <th className={TH_CLASS}>Calibrated</th>
                  <th className={TH_CLASS}>Due</th>
                  <th className={TH_CLASS}>Agency</th>
                  <th className={TH_CLASS}>NABL certificate</th>
                  <th className={TH_CLASS}>Sticker</th>
                  <th className={TH_CLASS}>Result</th>
                  <th className={TH_CLASS}>Validity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {rows.map((cal) => (
                  <tr key={cal.id} className="hover:bg-[#F8FAFC]">
                    <td className={TD_CLASS}>
                      <Link
                        to={`/assets/${cal.equipment_id}`}
                        className="tag-mono rounded-sm border border-[#E2E8F0] bg-white px-1.5 py-0.5 text-slate-600 hover:border-[#0369A1] hover:text-[#0369A1]"
                      >
                        {cal.asset_tag}
                      </Link>
                      <div className="mt-1 font-medium text-[#0F172A]">{cal.equipment_name}</div>
                    </td>
                    <td className={TD_CLASS}>
                      <span className="font-mono text-[11.5px]">
                        {formatDate(cal.calibration_date)}
                      </span>
                    </td>
                    <td className={TD_CLASS}>
                      <span className="font-mono text-[11.5px]">{formatDate(cal.due_date)}</span>
                    </td>
                    <td className={TD_CLASS}>
                      <div className="max-w-[200px]">{cal.agency_name}</div>
                    </td>
                    <td className={TD_CLASS}>
                      <span className="font-mono text-[11.5px] text-[#0F172A]">
                        {cal.nabl_cert_no || cal.cal_code}
                      </span>
                    </td>
                    <td className={TD_CLASS}>
                      <span className="font-mono text-[11.5px] text-slate-500">
                        {cal.sticker_no || '—'}
                      </span>
                    </td>
                    <td className={TD_CLASS}>
                      <StatusTag value={cal.result} />
                    </td>
                    <td className={TD_CLASS}>
                      <StatusTag value={cal.state} />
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
        title="Record NABL calibration certificate"
        description="Saving updates the asset's next calibration due date and sticker number."
        fields={fields}
        initial={{ calibration_date: todayISO(), result: 'Pass' }}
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
          await createCalibration({
            ...values,
            cal_code: nextCode('CAL', calibrations.map((c) => c.cal_code)),
          });
        }}
        submitLabel="Save certificate"
      />
    </div>
  );
}
