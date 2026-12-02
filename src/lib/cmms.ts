export const DEPARTMENTS = [
  'ICU',
  'NICU',
  'Operation Theatre',
  'Emergency',
  'Dialysis',
  'Radiology',
  'Cardiology',
  'Labour Room',
  'Wards',
  'CSSD',
  'Laboratory',
] as const;

export const CRITICALITIES = [
  'Life Support',
  'High Risk',
  'Medium Risk',
  'Low Risk',
] as const;

export const EQUIPMENT_STATUSES = [
  'Active',
  'Under Repair',
  'Idle',
  'Condemned',
] as const;

export const CONTRACT_TYPES = ['AMC', 'CMC', 'Warranty', 'None'] as const;

export const PM_FREQUENCIES = ['Monthly', 'Quarterly', 'Bi-Annual', 'Annual'] as const;

export const WO_PRIORITIES = ['Critical', 'High', 'Medium', 'Low'] as const;

export const WO_STATUSES = ['Open', 'In Progress', 'Pending Parts', 'Resolved'] as const;

export const SAFETY_TYPES = [
  'Electrical Safety (IS/IEC 60601-1)',
  'Radiation & Imaging',
  'Medical Gas & Pressure',
  'Defibrillator Energy',
  'Sterilization & Thermal',
] as const;

export const INCIDENT_CATEGORIES = [
  'Adverse Event (Patient Harm)',
  'Near-Miss',
  'Equipment Malfunction',
] as const;

export const RCA_STATUSES = ['Pending', 'Completed', 'Filed'] as const;

export const EQUIPMENT_TYPES = [
  'Ventilator',
  'Multiparameter Monitor',
  'Defibrillator',
  'Infusion Pump',
  'Syringe Pump',
  'Anaesthesia Workstation',
  'Haemodialysis Machine',
  'Electrosurgical Unit',
  'Ultrasound System',
  'OT Table',
  'Surgical Light',
  'Infant Incubator',
  'Radiant Warmer',
  'Suction Apparatus',
  'ECG Machine',
  'Patient Warming Unit',
] as const;

const DAY_MS = 86_400_000;

export function parseDate(value?: string | null): Date | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function daysUntil(value?: string | null): number | null {
  const d = parseDate(value);
  if (!d) return null;
  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const targetUtc = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  return Math.round((targetUtc - todayUtc) / DAY_MS);
}

export function formatDate(value?: string | null): string {
  const d = parseDate(value);
  if (!d) return '—';
  return d.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatDateTime(value?: string | null): string {
  const d = parseDate(value);
  if (!d) return '—';
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'UTC',
  });
}

export function formatINR(value?: number | string | null): string {
  if (value === null || value === undefined || value === '') return '—';
  return `₹${Number(value).toLocaleString('en-IN')}`;
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getInitials(name?: string | null): string {
  if (!name) return 'SM';
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
}

export function calibrationState(dueDate?: string | null): 'None' | 'Overdue' | 'Due soon' | 'Valid' {
  const delta = daysUntil(dueDate);
  if (delta === null) return 'None';
  if (delta < 0) return 'Overdue';
  if (delta <= 30) return 'Due soon';
  return 'Valid';
}

export type StatusTone = 'critical' | 'warning' | 'ok' | 'info' | 'neutral';

export function statusTone(value?: string | null): StatusTone {
  switch (value) {
    case 'Overdue':
    case 'Fail':
    case 'Fail - Quarantine':
    case 'Critical':
    case 'Open':
    case 'Condemned':
    case 'Adverse Event (Patient Harm)':
    case 'Dismissed':
      return 'critical';
    case 'Due soon':
    case 'Pending':
    case 'Conditional':
    case 'Pending Parts':
    case 'High':
    case 'Under Repair':
    case 'In Progress':
    case 'Near-Miss':
      return 'warning';
    case 'Valid':
    case 'Pass':
    case 'Resolved':
    case 'Completed':
    case 'Filed':
    case 'Active':
    case 'Life Support':
    case 'Approved':
      return 'ok';
    case 'High Risk':
    case 'Scheduled':
      return 'info';
    default:
      return 'neutral';
  }
}

export const TONE_CLASSES: Record<StatusTone, string> = {
  critical: 'bg-red-50 text-red-700 ring-1 ring-inset ring-red-200',
  warning: 'bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-200',
  ok: 'bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-200',
  info: 'bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-200',
  neutral: 'bg-slate-50 text-slate-600 ring-1 ring-inset ring-slate-200',
};

export function nextCode(prefix: string, existingCodes: Array<string | undefined | null>): string {
  const nums = (existingCodes || [])
    .map((c) => Number(String(c || '').replace(/\D/g, '')))
    .filter((n) => !Number.isNaN(n));
  const max = nums.length ? Math.max(...nums) : 0;
  return `${prefix}-${String(max + 1).padStart(4, '0')}`;
}

export function calculateHoursBetween(start?: string | null, end?: string | null): number | null {
  if (!start || !end) return null;
  const diff = (new Date(end).getTime() - new Date(start).getTime()) / 3_600_000;
  return diff >= 0 ? Math.round(diff * 10) / 10 : 0;
}

export function addFrequencyMonths(dateStr: string, frequency: string): string {
  const d = parseDate(dateStr) || new Date();
  const months =
    frequency === 'Monthly'
      ? 1
      : frequency === 'Quarterly'
        ? 3
        : frequency === 'Bi-Annual'
          ? 6
          : 12;
  const next = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, d.getUTCDate()));
  return next.toISOString().slice(0, 10);
}
