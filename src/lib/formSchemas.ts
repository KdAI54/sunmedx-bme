import {
  CONTRACT_TYPES,
  CRITICALITIES,
  DEPARTMENTS,
  EQUIPMENT_STATUSES,
  EQUIPMENT_TYPES,
  INCIDENT_CATEGORIES,
  PM_FREQUENCIES,
  RCA_STATUSES,
  SAFETY_TYPES,
  WO_PRIORITIES,
  WO_STATUSES,
} from './cmms.ts';
import type { FieldDef } from '../components/RecordModal.tsx';

export const EQUIPMENT_FIELDS: FieldDef[] = [
  { name: 'asset_tag', label: 'Asset tag', required: true, placeholder: 'SMX-VENT-0417' },
  { name: 'name', label: 'Equipment name', required: true, placeholder: 'ICU ventilator' },
  { name: 'equipment_type', label: 'Equipment type', type: 'select', options: EQUIPMENT_TYPES },
  { name: 'manufacturer', label: 'Manufacturer', placeholder: 'Dräger' },
  { name: 'model', label: 'Model', placeholder: 'Savina 300' },
  { name: 'serial_number', label: 'Serial number' },
  { name: 'cdsco_reg_no', label: 'CDSCO registration no.' },
  { name: 'iec_standard', label: 'IEC standard', placeholder: 'IEC 60601-2-12' },
  { name: 'department', label: 'Department', type: 'select', options: DEPARTMENTS },
  { name: 'location', label: 'Location', placeholder: 'ICU bed 04' },
  { name: 'criticality', label: 'Criticality', type: 'select', options: CRITICALITIES },
  { name: 'status', label: 'Status', type: 'select', options: EQUIPMENT_STATUSES },
  { name: 'contract_type', label: 'Contract cover', type: 'select', options: CONTRACT_TYPES },
  { name: 'vendor_name', label: 'Vendor' },
  { name: 'purchase_date', label: 'Purchase date', type: 'date' },
  { name: 'commissioning_date', label: 'Commissioning date', type: 'date' },
  { name: 'purchase_cost', label: 'Purchase cost (₹)', type: 'number' },
  { name: 'warranty_end', label: 'Warranty end', type: 'date' },
  { name: 'next_pm_date', label: 'Next PPM due', type: 'date' },
  { name: 'next_cal_date', label: 'Next calibration due', type: 'date' },
  { name: 'cal_sticker_no', label: 'Calibration sticker no.' },
  { name: 'notes', label: 'Notes', type: 'textarea', span: 2 },
];

export const WORK_ORDER_FIELDS: FieldDef[] = [
  { name: 'equipment_id', label: 'Equipment', type: 'select', required: true, span: 2 },
  { name: 'fault_description', label: 'Reported fault', type: 'textarea', required: true, span: 2 },
  { name: 'reported_by', label: 'Reported by', placeholder: 'Ward in-charge name' },
  { name: 'priority', label: 'Priority', type: 'select', options: WO_PRIORITIES },
  { name: 'status', label: 'Status', type: 'select', options: WO_STATUSES },
  { name: 'engineer_name', label: 'Assigned engineer' },
  { name: 'downtime_start', label: 'Downtime start', type: 'datetime-local' },
  { name: 'downtime_end', label: 'Downtime end', type: 'datetime-local' },
  { name: 'root_cause', label: 'Root cause', type: 'textarea', span: 2 },
  { name: 'corrective_action', label: 'Corrective action', type: 'textarea', span: 2 },
  { name: 'parts_used', label: 'Spare parts used', placeholder: 'Flow sensor 8410170 × 1' },
  { name: 'verification_test', label: 'Verification test result' },
];

export const PM_TASK_FIELDS: FieldDef[] = [
  { name: 'equipment_id', label: 'Equipment', type: 'select', required: true, span: 2 },
  { name: 'frequency', label: 'Frequency', type: 'select', options: PM_FREQUENCIES },
  { name: 'scheduled_date', label: 'Scheduled date', type: 'date', required: true },
  { name: 'engineer_name', label: 'Assigned engineer' },
  { name: 'leakage_current_ua', label: 'Earth leakage (µA)', type: 'number' },
  { name: 'checklist_summary', label: 'Checklist scope', type: 'textarea', span: 2 },
  { name: 'notes', label: 'Notes', type: 'textarea', span: 2 },
];

export const CALIBRATION_FIELDS: FieldDef[] = [
  { name: 'equipment_id', label: 'Equipment', type: 'select', required: true, span: 2 },
  { name: 'calibration_date', label: 'Calibration date', type: 'date', required: true },
  { name: 'due_date', label: 'Next due date', type: 'date', required: true },
  { name: 'agency_name', label: 'NABL agency' },
  { name: 'nabl_cert_no', label: 'NABL certificate no.' },
  { name: 'sticker_no', label: 'Sticker no.' },
  { name: 'parameters', label: 'Parameters verified', type: 'textarea', span: 2 },
  { name: 'result', label: 'Result', type: 'select', options: ['Pass', 'Conditional', 'Fail'] },
  { name: 'notes', label: 'Notes', type: 'textarea', span: 2 },
];

export const SAFETY_TEST_FIELDS: FieldDef[] = [
  { name: 'equipment_id', label: 'Equipment', type: 'select', required: true, span: 2 },
  { name: 'safety_type', label: 'Test type', type: 'select', options: SAFETY_TYPES },
  { name: 'test_date', label: 'Test date', type: 'date', required: true },
  { name: 'valid_until', label: 'Valid until', type: 'date' },
  { name: 'analyzer_model', label: 'Analyzer model', placeholder: 'Fluke ESA615' },
  { name: 'earth_resistance_ohm', label: 'Earth resistance (Ω)', type: 'number' },
  { name: 'enclosure_leakage_ua', label: 'Enclosure leakage (µA)', type: 'number' },
  { name: 'patient_leakage_ua', label: 'Patient leakage (µA)', type: 'number' },
  { name: 'tested_by', label: 'Tested by' },
  { name: 'result', label: 'Result', type: 'select', options: ['Pass', 'Fail - Quarantine'] },
  { name: 'notes', label: 'Notes', type: 'textarea', span: 2 },
];

export const INCIDENT_FIELDS: FieldDef[] = [
  { name: 'equipment_id', label: 'Equipment', type: 'select', required: true, span: 2 },
  { name: 'incident_date', label: 'Incident date', type: 'date', required: true },
  { name: 'category', label: 'Category', type: 'select', options: INCIDENT_CATEGORIES },
  { name: 'description', label: 'What happened', type: 'textarea', required: true, span: 2 },
  { name: 'immediate_action', label: 'Immediate action', type: 'textarea', span: 2 },
  { name: 'reported_by', label: 'Reported by' },
  { name: 'rca_status', label: 'RCA status', type: 'select', options: RCA_STATUSES },
  { name: 'rca_findings', label: 'RCA findings', type: 'textarea', span: 2 },
  { name: 'preventive_action', label: 'Preventive action', type: 'textarea', span: 2 },
  { name: 'reported_to_committee', label: 'Reported to safety committee', type: 'select', options: ['Yes', 'No'] },
];
