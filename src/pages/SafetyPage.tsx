import { useMemo, useState } from 'react';
import { Plus, ShieldCheck } from 'lucide-react';
import { EmptyState, PageHeader } from '../components/PageHeader.tsx';
import { RecordModal } from '../components/RecordModal.tsx';
import { StatusTag } from '../components/StatusTag.tsx';
import { useCmms } from '../context/CmmsContext.tsx';
import {
  calibrationState,
  formatDate,
  nextCode,
  todayISO,
} from '../lib/cmms.ts';
import { SAFETY_TEST_FIELDS } from '../lib/formSchemas.ts';
import { Link } from '../lib/router.tsx';

const TH_CLASS =
  'px-4 py-2.5 font-mono text-[10px] uppercase tracking-[0.05em] text-slate-500 font-medium whitespace-nowrap';
const TD_CLASS = 'px-4 py-3 text-[12.5px] text-slate-700 align-top';

export function SafetyPage() {
  const { assets, safetyTests, createSafetyTest } = useCmms();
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
      SAFETY_TEST_FIELDS.map((f) =>
        f.name === 'equipment_id' ? { ...f, options: equipmentOptions } : f,
      ),
    [equipmentOptions],
  );

  const rows = useMemo(
    () =>
      safetyTests
        .map((t) => ({ ...t, state: calibrationState(t.valid_until) }))
        .sort(
          (a, b) => new Date(b.test_date || 0).getTime() - new Date(a.test_date || 0).getTime(),
        ),
    [safetyTests],
  );

  const summary = useMemo(
    () => ({
      pass: rows.filter((r) => r.result === 'Pass' && r.state !== 'Overdue').length,
      expired: rows.filter((r) => r.state === 'Overdue').length,
      quarantine: rows.filter((r) => r.result === 'Fail - Quarantine').length,
    }),
    [rows],
  );

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Electrical safety"
        title="Safety measures"
        description="IS/IEC 60601-1 electrical safety verification with earth resistance and leakage limits. A failed test quarantines the device."
        actions={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-sm bg-[#0369A1] px-3 text-[13px] font-medium text-white hover:bg-[#075985] whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            Record test
          </button>
        }
      />

      <div className="grid gap-px overflow-hidden rounded-sm border border-[#E2E8F0] bg-[#E2E8F0] sm:grid-cols-3">
        {[
          { k: 'Current pass certificates', v: summary.pass, tone: 'text-emerald-600' },
          { k: 'Expired verification', v: summary.expired, tone: 'text-amber-600' },
          { k: 'Quarantined on failure', v: summary.quarantine, tone: 'text-red-600' },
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
            icon={ShieldCheck}
            title="No safety verification on record"
            body="Record an electrical safety test to establish the device's IS/IEC 60601-1 evidence."
            action={
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="inline-flex h-9 items-center rounded-sm bg-[#0369A1] px-3 text-[12.5px] font-medium text-white"
              >
                Record test
              </button>
            }
          />
        ) : (
          <div className="scroll-thin overflow-x-auto">
            <table className="w-full min-w-[1000px] text-left">
              <thead>
                <tr className="border-b border-[#E2E8F0] bg-[#F8FAFC]">
                  <th className={TH_CLASS}>Asset</th>
                  <th className={TH_CLASS}>Test</th>
                  <th className={TH_CLASS}>Date</th>
                  <th className={TH_CLASS}>Earth (Ω)</th>
                  <th className={TH_CLASS}>Enclosure (µA)</th>
                  <th className={TH_CLASS}>Patient (µA)</th>
                  <th className={TH_CLASS}>Valid until</th>
                  <th className={TH_CLASS}>Result</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {rows.map((test) => (
                  <tr key={test.id} className="hover:bg-[#F8FAFC]">
                    <td className={TD_CLASS}>
                      <Link
                        to={`/assets/${test.equipment_id}`}
                        className="tag-mono rounded-sm border border-[#E2E8F0] bg-white px-1.5 py-0.5 text-slate-600 hover:border-[#0369A1] hover:text-[#0369A1]"
                      >
                        {test.asset_tag}
                      </Link>
                      <div className="mt-1 font-medium text-[#0F172A]">{test.equipment_name}</div>
                    </td>
                    <td className={TD_CLASS}>
                      <div>{test.safety_type}</div>
                      <div className="font-mono text-[10.5px] text-slate-400">
                        {test.analyzer_model} · {test.tested_by}
                      </div>
                    </td>
                    <td className={TD_CLASS}>
                      <span className="font-mono text-[11.5px]">{formatDate(test.test_date)}</span>
                    </td>
                    <td className={TD_CLASS}>
                      <span
                        className={`font-mono text-[12px] ${
                          test.earth_resistance_ohm > 0.2
                            ? 'font-semibold text-red-600'
                            : 'text-[#0F172A]'
                        }`}
                      >
                        {test.earth_resistance_ohm.toFixed(2)}
                      </span>
                    </td>
                    <td className={TD_CLASS}>
                      <span className="font-mono text-[12px]">{test.enclosure_leakage_ua}</span>
                    </td>
                    <td className={TD_CLASS}>
                      <span className="font-mono text-[12px]">{test.patient_leakage_ua}</span>
                    </td>
                    <td className={TD_CLASS}>
                      <span className="font-mono text-[11.5px]">
                        {formatDate(test.valid_until)}
                      </span>
                    </td>
                    <td className={TD_CLASS}>
                      <StatusTag value={test.result} />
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
        title="Record electrical safety test"
        description="IS/IEC 60601-1 measurements. Choosing 'Fail - Quarantine' immediately marks the equipment unavailable."
        fields={fields}
        initial={{
          safety_type: 'Electrical Safety (IS/IEC 60601-1)',
          test_date: todayISO(),
          analyzer_model: 'Fluke ESA615',
          result: 'Pass',
        }}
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
          await createSafetyTest({
            ...values,
            test_code: nextCode('EST', safetyTests.map((t) => t.test_code)),
          });
        }}
        submitLabel="Save safety test"
      />
    </div>
  );
}
