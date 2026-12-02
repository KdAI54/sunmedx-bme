export type Department =
  | 'ICU'
  | 'NICU'
  | 'Operation Theatre'
  | 'Emergency'
  | 'Dialysis'
  | 'Radiology'
  | 'Cardiology'
  | 'Labour Room'
  | 'Wards'
  | 'CSSD'
  | 'Laboratory';

export type Criticality = 'Life Support' | 'High Risk' | 'Medium Risk' | 'Low Risk';
export type EquipmentStatus = 'Active' | 'Under Repair' | 'Idle' | 'Condemned';
export type ContractType = 'AMC' | 'CMC' | 'Warranty' | 'None';
export type PmFrequency = 'Monthly' | 'Quarterly' | 'Bi-Annual' | 'Annual';
export type WorkOrderPriority = 'Critical' | 'High' | 'Medium' | 'Low';
export type WorkOrderStatus = 'Open' | 'In Progress' | 'Pending Parts' | 'Resolved';
export type CalibrationResult = 'Pass' | 'Conditional' | 'Fail';
export type SafetyTestResult = 'Pass' | 'Fail - Quarantine';
export type IncidentCategory = 'Adverse Event (Patient Harm)' | 'Near-Miss' | 'Equipment Malfunction';
export type RcaStatus = 'Pending' | 'Completed' | 'Filed';
export type ProposalStatus = 'Pending' | 'Approved' | 'Dismissed';

export interface Equipment {
  id: string;
  asset_tag: string;
  name: string;
  equipment_type: string;
  manufacturer: string;
  model: string;
  serial_number: string;
  cdsco_reg_no: string;
  iec_standard: string;
  department: string;
  location: string;
  criticality: Criticality | string;
  status: EquipmentStatus | string;
  contract_type: ContractType | string;
  vendor_name: string;
  purchase_date?: string;
  commissioning_date?: string;
  purchase_cost?: number;
  warranty_end?: string;
  last_pm_date?: string;
  next_pm_date?: string;
  last_cal_date?: string;
  next_cal_date?: string;
  cal_sticker_no?: string;
  notes?: string;
  created_date: string;
}

export interface WorkOrder {
  id: string;
  wo_number: string;
  equipment_id: string;
  asset_tag: string;
  equipment_name: string;
  department: string;
  fault_description: string;
  reported_by: string;
  reported_at: string;
  priority: WorkOrderPriority | string;
  status: WorkOrderStatus | string;
  engineer_name: string;
  downtime_start?: string;
  downtime_end?: string;
  downtime_hours?: number;
  root_cause?: string;
  corrective_action?: string;
  parts_used?: string;
  verification_test?: string;
  created_date: string;
}

export interface PmTask {
  id: string;
  pm_code: string;
  equipment_id: string;
  asset_tag: string;
  equipment_name: string;
  department: string;
  frequency: PmFrequency | string;
  scheduled_date: string;
  completed_date?: string;
  status: 'Scheduled' | 'Completed';
  engineer_name: string;
  leakage_current_ua?: number;
  checklist_summary?: string;
  notes?: string;
  created_date: string;
}

export interface CalibrationRecord {
  id: string;
  cal_code: string;
  equipment_id: string;
  asset_tag: string;
  equipment_name: string;
  department: string;
  calibration_date: string;
  due_date: string;
  agency_name: string;
  nabl_cert_no: string;
  sticker_no: string;
  parameters: string;
  result: CalibrationResult | string;
  notes?: string;
  created_date: string;
}

export interface SafetyTest {
  id: string;
  test_code: string;
  equipment_id: string;
  asset_tag: string;
  equipment_name: string;
  department: string;
  safety_type: string;
  test_date: string;
  valid_until: string;
  analyzer_model: string;
  earth_resistance_ohm: number;
  enclosure_leakage_ua: number;
  patient_leakage_ua: number;
  tested_by: string;
  result: SafetyTestResult | string;
  notes?: string;
  created_date: string;
}

export interface Incident {
  id: string;
  incident_code: string;
  equipment_id: string;
  asset_tag: string;
  equipment_name: string;
  department: string;
  incident_date: string;
  category: IncidentCategory | string;
  description: string;
  immediate_action: string;
  reported_by: string;
  rca_status: RcaStatus | string;
  rca_findings?: string;
  preventive_action?: string;
  reported_to_committee: boolean;
  created_date: string;
}

export interface FleetBriefing {
  id: string;
  headline: string;
  summary: string;
  priorities: string[];
  metrics_snapshot?: string;
  generated_at: string;
}

export interface Proposal {
  id: string;
  proposal_code: string;
  title: string;
  category: 'PPM Schedule' | 'Calibration' | 'Safety Verification' | 'Work Order';
  equipment_id?: string;
  asset_tag?: string;
  equipment_name?: string;
  department?: string;
  rationale: string;
  recommended_action: string;
  confidence: number;
  status: ProposalStatus;
  decided_at?: string;
  decided_by?: string;
  created_date: string;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface Conversation {
  id: string;
  name: string;
  messages: AssistantMessage[];
  updated_at: string;
}

export type PlanId = 'essential' | 'professional' | 'enterprise';
export type BillingCycle = 'Monthly' | 'Annual';
export type SubscriptionStatus = 'trialing' | 'active' | 'past_due' | 'expired';

export interface SubscriptionState {
  planId: PlanId;
  cycle: BillingCycle;
  status: SubscriptionStatus;
  effectiveStatus: SubscriptionStatus;
  assetLimit: number | null;
  seatsLimit: number | null;
  trialEndsAt: string;
  currentPeriodEnd?: string;
  gateway?: 'stripe' | 'razorpay';
  lastPaymentId?: string;
  daysRemaining: number;
  canWrite: boolean;
  hasProFeatures: boolean;
}

export interface PaymentRecord {
  paymentId: string;
  gateway: 'stripe' | 'razorpay';
  orderId?: string;
  planId: PlanId;
  cycle: BillingCycle;
  amountInr: number;
  currency: string;
  status: 'succeeded' | 'pending' | 'failed';
  receiptSignature: string;
  ownerUid: string;
  createdAt?: unknown;
  createdAtIso?: string;
}

export interface UserSession {
  uid: string;
  email: string;
  full_name: string;
  role: 'admin' | 'engineer';
  hospital_name: string;
  workspace_id: string;
  plan_id: PlanId;
  trial_ends_at: string;
}

export interface CmmsDataset {
  assets: Equipment[];
  workOrders: WorkOrder[];
  pmTasks: PmTask[];
  calibrations: CalibrationRecord[];
  safetyTests: SafetyTest[];
  incidents: Incident[];
  briefings: FleetBriefing[];
  proposals: Proposal[];
}
