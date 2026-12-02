import { calibrationState, daysUntil } from './cmms.ts';
import type {
  CmmsDataset,
  Equipment,
  Incident,
  PmTask,
  SafetyTest,
  WorkOrder,
} from '../types/cmms.ts';

const WINDOW_DAYS = 90;

function mean(values: Array<number | null>): number | null {
  const valid = values.filter((v): v is number => typeof v === 'number' && !Number.isNaN(v));
  return valid.length ? valid.reduce((sum, v) => sum + v, 0) / valid.length : null;
}

function inTrailingWindow(dateStr: string | undefined, windowDays: number): boolean {
  const delta = daysUntil(dateStr);
  return delta !== null && delta <= 0 && delta >= -windowDays;
}

export interface FleetMetrics {
  fleet: number;
  uptime: number | null;
  mtbf: number | null;
  pmAdherence: number | null;
  compliance: number | null;
  openWorkOrders: number;
  criticalOpen: number;
  downtimeHours: number;
  pmOverdue: PmTask[];
  calExpiring: Equipment[];
  safetyExpiring: SafetyTest[];
  registerComplete: number | null;
  calValid: number | null;
  safetyValid: number | null;
  rcaClosed: number | null;
}

export function computeFleetMetrics({
  assets,
  workOrders,
  pmTasks,
  safetyTests,
  incidents,
}: {
  assets: Equipment[];
  workOrders: WorkOrder[];
  pmTasks: PmTask[];
  safetyTests: SafetyTest[];
  incidents: Incident[];
}): FleetMetrics {
  const fleet = assets.length;
  const availableHours = fleet * WINDOW_DAYS * 24;
  const windowWos = workOrders.filter((w) => inTrailingWindow(w.reported_at, WINDOW_DAYS));
  const downtimeHours =
    Math.round(windowWos.reduce((sum, w) => sum + (Number(w.downtime_hours) || 0), 0) * 10) / 10;

  const uptime = availableHours > 0 ? ((availableHours - downtimeHours) / availableHours) * 100 : null;
  const operatingHours = Math.max(availableHours - downtimeHours, 0);
  const mtbf = windowWos.length ? operatingHours / windowWos.length : null;

  const windowPms = pmTasks.filter((p) => inTrailingWindow(p.scheduled_date, WINDOW_DAYS));
  const completedOnTime = windowPms.filter(
    (p) => p.status === 'Completed' && p.completed_date && (daysUntil(p.completed_date) ?? 1) <= 0,
  );
  const pmAdherence = windowPms.length ? (completedOnTime.length / windowPms.length) * 100 : null;

  const registerComplete = fleet
    ? (assets.filter((a) => a.cdsco_reg_no && a.next_pm_date && a.department).length / fleet) * 100
    : null;

  const calValid = fleet
    ? (assets.filter((a) => calibrationState(a.next_cal_date) === 'Valid').length / fleet) * 100
    : null;

  const safetyValid = fleet
    ? (assets.filter((a) =>
        safetyTests
          .filter((t) => t.equipment_id === a.id || t.asset_tag === a.asset_tag)
          .some((t) => t.result === 'Pass' && calibrationState(t.valid_until) !== 'Overdue'),
      ).length /
        fleet) *
      100
    : null;

  const rcaClosed = incidents.length
    ? (incidents.filter((i) => i.rca_status === 'Completed' || i.rca_status === 'Filed').length /
        incidents.length) *
      100
    : 100;

  const compliance = mean([registerComplete, calValid, safetyValid, pmAdherence, rcaClosed]);
  const openWos = workOrders.filter((w) => w.status !== 'Resolved');
  const criticalOpen = openWos.filter((w) => w.priority === 'Critical');

  const pmOverdue = pmTasks.filter(
    (p) => p.status !== 'Completed' && (daysUntil(p.scheduled_date) ?? 0) < 0,
  );

  const calExpiring = assets.filter((a) => {
    const state = calibrationState(a.next_cal_date);
    return state === 'Overdue' || state === 'Due soon';
  });

  const safetyExpiring = safetyTests
    .filter((s) => calibrationState(s.valid_until) !== 'Valid' || s.result === 'Fail - Quarantine')
    .sort((a, b) => (daysUntil(a.valid_until) ?? 0) - (daysUntil(b.valid_until) ?? 0));

  return {
    fleet,
    uptime,
    mtbf,
    pmAdherence,
    compliance,
    openWorkOrders: openWos.length,
    criticalOpen: criticalOpen.length,
    downtimeHours,
    pmOverdue,
    calExpiring,
    safetyExpiring,
    registerComplete,
    calValid,
    safetyValid,
    rcaClosed,
  };
}

export function buildBriefingPayload(
  metrics: FleetMetrics,
  assets: Equipment[],
  workOrders: WorkOrder[],
) {
  const alerts = [
    ...metrics.pmOverdue.slice(0, 8).map((p) => ({
      label: `PPM overdue · ${p.asset_tag}`,
      detail: `${p.equipment_name || 'Equipment'} — scheduled ${p.scheduled_date}`,
    })),
    ...metrics.calExpiring.slice(0, 8).map((a) => ({
      label: `Calibration ${calibrationState(a.next_cal_date).toLowerCase()} · ${a.asset_tag}`,
      detail: `${a.name} — due ${a.next_cal_date || 'unset'}`,
    })),
    ...workOrders
      .filter((w) => w.status !== 'Resolved' && w.priority === 'Critical')
      .slice(0, 8)
      .map((w) => ({
        label: `Critical breakdown · ${w.asset_tag}`,
        detail: `${w.equipment_name} in ${w.department} — ${w.status}`,
      })),
  ];

  return {
    metrics: {
      assets: metrics.fleet,
      uptime: metrics.uptime,
      mtbf: metrics.mtbf,
      pm_adherence: metrics.pmAdherence,
      compliance: metrics.compliance,
      open_work_orders: metrics.openWorkOrders,
      critical_open: metrics.criticalOpen,
      downtime_hours: metrics.downtimeHours,
      register_complete: metrics.registerComplete,
      calibration_valid: metrics.calValid,
      safety_valid: metrics.safetyValid,
      rca_closed: metrics.rcaClosed,
    },
    fleetSize: assets.length,
    alerts: alerts.slice(0, 20),
  };
}

export function formatDatasetSummaryForAI(data: CmmsDataset): string {
  const m = computeFleetMetrics(data);
  return JSON.stringify(
    {
      summary: {
        totalAssets: m.fleet,
        uptimePct: m.uptime ? Number(m.uptime.toFixed(2)) : null,
        mtbfHours: m.mtbf ? Math.round(m.mtbf) : null,
        pmAdherencePct: m.pmAdherence ? Number(m.pmAdherence.toFixed(1)) : null,
        nabhCompliancePct: m.compliance ? Number(m.compliance.toFixed(1)) : null,
        openWorkOrders: m.openWorkOrders,
        criticalOpenWorkOrders: m.criticalOpen,
        pmOverdueCount: m.pmOverdue.length,
        calExpiringCount: m.calExpiring.length,
        safetyExceptionsCount: m.safetyExpiring.length,
      },
      assets: data.assets.map((a) => ({
        asset_tag: a.asset_tag,
        name: a.name,
        department: a.department,
        criticality: a.criticality,
        status: a.status,
        contract_type: a.contract_type,
        next_pm_date: a.next_pm_date,
        next_cal_date: a.next_cal_date,
        cdsco_reg_no: a.cdsco_reg_no,
      })),
      openWorkOrders: data.workOrders
        .filter((w) => w.status !== 'Resolved')
        .map((w) => ({
          wo_number: w.wo_number,
          asset_tag: w.asset_tag,
          equipment_name: w.equipment_name,
          department: w.department,
          priority: w.priority,
          status: w.status,
          fault_description: w.fault_description,
          reported_at: w.reported_at,
        })),
      overduePmTasks: m.pmOverdue.map((p) => ({
        pm_code: p.pm_code,
        asset_tag: p.asset_tag,
        equipment_name: p.equipment_name,
        department: p.department,
        scheduled_date: p.scheduled_date,
      })),
      safetyTests: data.safetyTests.map((s) => ({
        test_code: s.test_code,
        asset_tag: s.asset_tag,
        equipment_name: s.equipment_name,
        result: s.result,
        valid_until: s.valid_until,
        earth_resistance_ohm: s.earth_resistance_ohm,
        patient_leakage_ua: s.patient_leakage_ua,
      })),
      incidents: data.incidents.map((i) => ({
        incident_code: i.incident_code,
        asset_tag: i.asset_tag,
        category: i.category,
        rca_status: i.rca_status,
        incident_date: i.incident_date,
      })),
    },
    null,
    2,
  );
}
