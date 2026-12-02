import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut as firebaseSignOut } from 'firebase/auth';
import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { PLANS, remainingTrialDays } from '../data/plans.ts';
import { createSeedDataset } from '../data/seedFleet.ts';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  testFirestoreConnection,
} from '../lib/firebase.ts';
import type {
  BillingCycle,
  CalibrationRecord,
  CmmsDataset,
  Equipment,
  FleetBriefing,
  Incident,
  PaymentRecord,
  PlanId,
  PmTask,
  Proposal,
  SafetyTest,
  SubscriptionState,
  SubscriptionStatus,
  UserSession,
  WorkOrder,
} from '../types/cmms.ts';

const EMPTY_DATA: CmmsDataset = {
  assets: [],
  workOrders: [],
  pmTasks: [],
  calibrations: [],
  safetyTests: [],
  incidents: [],
  briefings: [],
  proposals: [],
};

const ADMIN_EMAIL = 'gml87518@gmail.com';

const EQUIPMENT_KEYS = [
  'id',
  'ownerUid',
  'asset_tag',
  'name',
  'equipment_type',
  'manufacturer',
  'model',
  'serial_number',
  'cdsco_reg_no',
  'iec_standard',
  'department',
  'location',
  'criticality',
  'status',
  'contract_type',
  'vendor_name',
  'purchase_date',
  'commissioning_date',
  'purchase_cost',
  'warranty_end',
  'last_pm_date',
  'next_pm_date',
  'last_cal_date',
  'next_cal_date',
  'cal_sticker_no',
  'notes',
  'created_date',
] as const;

const WO_KEYS = [
  'id',
  'ownerUid',
  'wo_number',
  'equipment_id',
  'asset_tag',
  'equipment_name',
  'department',
  'fault_description',
  'reported_by',
  'reported_at',
  'priority',
  'status',
  'engineer_name',
  'downtime_start',
  'downtime_end',
  'downtime_hours',
  'root_cause',
  'corrective_action',
  'parts_used',
  'verification_test',
  'created_date',
] as const;

const PM_KEYS = [
  'id',
  'ownerUid',
  'pm_code',
  'equipment_id',
  'asset_tag',
  'equipment_name',
  'department',
  'frequency',
  'scheduled_date',
  'completed_date',
  'status',
  'engineer_name',
  'leakage_current_ua',
  'checklist_summary',
  'notes',
  'created_date',
] as const;

const CAL_KEYS = [
  'id',
  'ownerUid',
  'cal_code',
  'equipment_id',
  'asset_tag',
  'equipment_name',
  'department',
  'calibration_date',
  'due_date',
  'agency_name',
  'nabl_cert_no',
  'sticker_no',
  'parameters',
  'result',
  'notes',
  'created_date',
] as const;

const SAFETY_KEYS = [
  'id',
  'ownerUid',
  'test_code',
  'equipment_id',
  'asset_tag',
  'equipment_name',
  'department',
  'safety_type',
  'test_date',
  'valid_until',
  'analyzer_model',
  'earth_resistance_ohm',
  'enclosure_leakage_ua',
  'patient_leakage_ua',
  'tested_by',
  'result',
  'notes',
  'created_date',
] as const;

const INCIDENT_KEYS = [
  'id',
  'ownerUid',
  'incident_code',
  'equipment_id',
  'asset_tag',
  'equipment_name',
  'department',
  'incident_date',
  'category',
  'description',
  'immediate_action',
  'reported_by',
  'rca_status',
  'rca_findings',
  'preventive_action',
  'reported_to_committee',
  'created_date',
] as const;

const BRIEFING_KEYS = [
  'id',
  'ownerUid',
  'headline',
  'summary',
  'priorities',
  'metrics_snapshot',
  'generated_at',
] as const;

const PROPOSAL_KEYS = [
  'id',
  'ownerUid',
  'proposal_code',
  'title',
  'category',
  'equipment_id',
  'asset_tag',
  'equipment_name',
  'department',
  'rationale',
  'recommended_action',
  'confidence',
  'status',
  'decided_at',
  'decided_by',
  'created_date',
] as const;

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120) || 'id';
}

function pickCleanFields(
  input: Record<string, unknown>,
  allowedKeys: readonly string[],
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const key of allowedKeys) {
    const val = input[key];
    if (val === undefined || val === null) continue;
    if (typeof val === 'number' && !Number.isFinite(val)) continue;
    out[key] = val;
  }
  return out;
}

function toIsoDateString(val: unknown): string {
  if (!val) return '';
  if (typeof val === 'string') return val;
  if (typeof val === 'object' && val !== null && 'toDate' in val) {
    const fn = (val as { toDate?: () => Date }).toDate;
    if (typeof fn === 'function') return fn().toISOString();
  }
  return '';
}

function sortDescByCreated<T extends { created_date?: string; generated_at?: string }>(items: T[]): T[] {
  return [...items].sort((a, b) => {
    const ta = a.created_date || a.generated_at || '';
    const tb = b.created_date || b.generated_at || '';
    return tb.localeCompare(ta);
  });
}

function buildSubscriptionState(raw: Record<string, unknown> | null): SubscriptionState {
  const planId = ((raw?.planId as PlanId) || 'professional') as PlanId;
  const cycle = ((raw?.cycle as BillingCycle) || 'Monthly') as BillingCycle;
  const rawStatus = ((raw?.status as SubscriptionStatus) || 'trialing') as SubscriptionStatus;
  const trialEndsAt =
    typeof raw?.trialEndsAt === 'string' && raw.trialEndsAt
      ? raw.trialEndsAt
      : new Date(Date.now() + 14 * 86_400_000).toISOString();
  const currentPeriodEnd =
    typeof raw?.currentPeriodEnd === 'string' ? raw.currentPeriodEnd : undefined;

  const planDef = PLANS.find((p) => p.id === planId) || PLANS[1];
  const trialDays = remainingTrialDays(trialEndsAt);
  const periodDays = currentPeriodEnd ? remainingTrialDays(currentPeriodEnd) : 0;

  let effectiveStatus: SubscriptionStatus = rawStatus;
  if (rawStatus === 'trialing' && trialDays <= 0) {
    effectiveStatus = 'expired';
  } else if (rawStatus === 'active' && currentPeriodEnd && periodDays <= 0) {
    effectiveStatus = 'past_due';
  }

  const canWrite = effectiveStatus === 'trialing' || effectiveStatus === 'active';
  const hasProFeatures =
    canWrite && (effectiveStatus === 'trialing' || planId === 'professional' || planId === 'enterprise');

  return {
    planId,
    cycle,
    status: rawStatus,
    effectiveStatus,
    assetLimit: planDef.assetLimit,
    seatsLimit: planDef.seats,
    trialEndsAt,
    currentPeriodEnd,
    gateway: raw?.gateway === 'stripe' || raw?.gateway === 'razorpay' ? raw.gateway : undefined,
    lastPaymentId: typeof raw?.lastPaymentId === 'string' ? raw.lastPaymentId : undefined,
    daysRemaining: rawStatus === 'active' && currentPeriodEnd ? periodDays : trialDays,
    canWrite,
    hasProFeatures,
  };
}

interface CmmsContextValue extends CmmsDataset {
  loading: boolean;
  authReady: boolean;
  error: string | null;
  session: UserSession | null;
  subscription: SubscriptionState;
  payments: PaymentRecord[];
  signInWithGoogle: (hospitalName?: string) => Promise<UserSession>;
  signOut: () => Promise<void>;
  updateHospitalName: (name: string) => Promise<void>;
  getIdToken: () => Promise<string>;
  activatePaidSubscription: (receipt: {
    paymentId: string;
    orderId?: string;
    gateway: 'stripe' | 'razorpay';
    planId: PlanId;
    cycle: BillingCycle;
    amountInr: number;
    currency: string;
    currentPeriodEnd: string;
    receiptSignature: string;
  }) => Promise<void>;
  createAsset: (payload: Partial<Equipment>) => Promise<Equipment>;
  bulkCreateAssets: (items: Array<Partial<Equipment>>) => Promise<number>;
  updateAsset: (id: string, payload: Partial<Equipment>) => Promise<Equipment>;
  createWorkOrder: (payload: Partial<WorkOrder>) => Promise<WorkOrder>;
  updateWorkOrder: (id: string, payload: Partial<WorkOrder>) => Promise<WorkOrder>;
  createPmTask: (payload: Partial<PmTask>) => Promise<PmTask>;
  updatePmTask: (id: string, payload: Partial<PmTask>) => Promise<PmTask>;
  createCalibration: (payload: Partial<CalibrationRecord>) => Promise<CalibrationRecord>;
  createSafetyTest: (payload: Partial<SafetyTest>) => Promise<SafetyTest>;
  createIncident: (payload: Partial<Incident>) => Promise<Incident>;
  updateIncident: (id: string, payload: Partial<Incident>) => Promise<Incident>;
  decideProposal: (id: string, status: 'Approved' | 'Dismissed') => Promise<Proposal>;
  generateBriefing: (payload: unknown) => Promise<FleetBriefing>;
  generateProposals: (context: unknown) => Promise<Proposal[]>;
}

const CmmsContext = createContext<CmmsContextValue | null>(null);

export function CmmsProvider({ children }: { children: React.ReactNode }) {
  const [data, setData] = useState<CmmsDataset>(EMPTY_DATA);
  const [rawSubscription, setRawSubscription] = useState<Record<string, unknown> | null>(null);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [authReady, setAuthReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [session, setSession] = useState<UserSession | null>(null);

  const subscription = useMemo(
    () => buildSubscriptionState(rawSubscription),
    [rawSubscription],
  );

  useEffect(() => {
    testFirestoreConnection();
  }, []);

  const ensureWorkspaceProvisioned = useCallback(
    async (firebaseUser: User, preferredHospital?: string): Promise<UserSession> => {
      const uid = firebaseUser.uid;
      const wsId = `ws_${sanitizeId(uid)}`;
      const email = firebaseUser.email || '';
      const displayName = firebaseUser.displayName || email.split('@')[0] || 'Biomedical Engineer';
      const defaultHospital = preferredHospital?.trim() || 'SunMedX Multispecialty Hospital';
      const role: 'admin' | 'engineer' = email === ADMIN_EMAIL ? 'admin' : 'engineer';

      const userRef = doc(db, 'users', uid);
      let userSnap;
      try {
        userSnap = await getDoc(userRef);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${uid}`);
      }

      let resolvedHospital = defaultHospital;
      let resolvedName = displayName;
      let resolvedRole: 'admin' | 'engineer' = role;

      if (!userSnap.exists()) {
        try {
          await setDoc(userRef, {
            uid,
            email,
            fullName: displayName.slice(0, 120),
            role,
            hospitalName: defaultHospital.slice(0, 160),
            defaultWorkspaceId: wsId,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `users/${uid}`);
        }
      } else {
        const uData = userSnap.data();
        resolvedHospital = String(uData.hospitalName || defaultHospital);
        resolvedName = String(uData.fullName || displayName);
        resolvedRole = uData.role === 'admin' ? 'admin' : 'engineer';
        if (preferredHospital?.trim() && preferredHospital.trim() !== resolvedHospital) {
          resolvedHospital = preferredHospital.trim().slice(0, 160);
          try {
            await updateDoc(userRef, {
              hospitalName: resolvedHospital,
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
          }
        }
      }

      // Ensure workspace root exists BEFORE writing subcollections (isWorkspaceOwner checks committed parent)
      const wsRef = doc(db, 'workspaces', wsId);
      let wsSnap;
      try {
        wsSnap = await getDoc(wsRef);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `workspaces/${wsId}`);
      }

      let isSeeded = false;
      if (!wsSnap.exists()) {
        try {
          await setDoc(wsRef, {
            id: wsId,
            name: resolvedHospital.slice(0, 160),
            ownerUid: uid,
            seeded: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `workspaces/${wsId}`);
        }
      } else {
        isSeeded = Boolean(wsSnap.data().seeded);
      }

      // Ensure subscription/current exists
      const subRef = doc(db, 'workspaces', wsId, 'subscription', 'current');
      let subSnap;
      try {
        subSnap = await getDoc(subRef);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `workspaces/${wsId}/subscription/current`);
      }

      const defaultTrialEndsAt = new Date(Date.now() + 14 * 86_400_000).toISOString();
      let trialEndsAt = defaultTrialEndsAt;
      let planId: PlanId = 'professional';

      if (!subSnap.exists()) {
        try {
          await setDoc(subRef, {
            planId: 'professional',
            cycle: 'Monthly',
            status: 'trialing',
            assetLimit: 500,
            seatsLimit: 100,
            trialEndsAt: defaultTrialEndsAt,
            ownerUid: uid,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `workspaces/${wsId}/subscription/current`);
        }
      } else {
        const sData = subSnap.data();
        trialEndsAt = String(sData.trialEndsAt || defaultTrialEndsAt);
        planId = (sData.planId as PlanId) || 'professional';
      }

      // Seed initial realistic clinical fleet if new workspace
      if (!isSeeded) {
        const seed = createSeedDataset();
        const batch = writeBatch(db);

        for (const eq of seed.assets) {
          const clean = pickCleanFields({ ...eq, ownerUid: uid }, EQUIPMENT_KEYS);
          batch.set(doc(db, 'workspaces', wsId, 'equipment', eq.id), {
            ...clean,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        for (const wo of seed.workOrders) {
          const clean = pickCleanFields({ ...wo, ownerUid: uid }, WO_KEYS);
          batch.set(doc(db, 'workspaces', wsId, 'workOrders', wo.id), {
            ...clean,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        for (const pm of seed.pmTasks) {
          const clean = pickCleanFields({ ...pm, ownerUid: uid }, PM_KEYS);
          batch.set(doc(db, 'workspaces', wsId, 'pmTasks', pm.id), {
            ...clean,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        for (const cal of seed.calibrations) {
          const clean = pickCleanFields({ ...cal, ownerUid: uid }, CAL_KEYS);
          batch.set(doc(db, 'workspaces', wsId, 'calibrations', cal.id), {
            ...clean,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        for (const st of seed.safetyTests) {
          const clean = pickCleanFields({ ...st, ownerUid: uid }, SAFETY_KEYS);
          batch.set(doc(db, 'workspaces', wsId, 'safetyTests', st.id), {
            ...clean,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        for (const inc of seed.incidents) {
          const clean = pickCleanFields({ ...inc, ownerUid: uid }, INCIDENT_KEYS);
          batch.set(doc(db, 'workspaces', wsId, 'incidents', inc.id), {
            ...clean,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        for (const br of seed.briefings) {
          const clean = pickCleanFields({ ...br, ownerUid: uid }, BRIEFING_KEYS);
          batch.set(doc(db, 'workspaces', wsId, 'briefings', br.id), {
            ...clean,
            createdAt: serverTimestamp(),
          });
        }
        for (const pr of seed.proposals) {
          const clean = pickCleanFields({ ...pr, ownerUid: uid }, PROPOSAL_KEYS);
          batch.set(doc(db, 'workspaces', wsId, 'proposals', pr.id), {
            ...clean,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        batch.update(wsRef, { seeded: true, updatedAt: serverTimestamp() });

        try {
          await batch.commit();
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `workspaces/${wsId}/seed`);
        }
      }

      return {
        uid,
        email,
        full_name: resolvedName,
        role: resolvedRole,
        hospital_name: resolvedHospital,
        workspace_id: wsId,
        plan_id: planId,
        trial_ends_at: trialEndsAt,
      };
    },
    [],
  );

  // Sync Firebase Auth state & attach scoped Firestore snapshot listeners
  useEffect(() => {
    let unsubs: Array<() => void> = [];
    let cancelled = false;

    const stopListeners = () => {
      for (const fn of unsubs) fn();
      unsubs = [];
    };

    const unsubAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      stopListeners();
      if (!firebaseUser) {
        if (!cancelled) {
          setSession(null);
          setData(EMPTY_DATA);
          setRawSubscription(null);
          setPayments([]);
          setLoading(false);
          setAuthReady(true);
        }
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const userSession = await ensureWorkspaceProvisioned(firebaseUser);
        if (cancelled) return;
        setSession(userSession);

        const uid = userSession.uid;
        const wsId = userSession.workspace_id;

        const listenCol = <T,>(
          colName: string,
          onData: (rows: T[]) => void,
        ) => {
          const colPath = `workspaces/${wsId}/${colName}`;
          const q = query(collection(db, 'workspaces', wsId, colName), where('ownerUid', '==', uid));
          return onSnapshot(
            q,
            (snap) => {
              const rows = snap.docs.map((d) => d.data() as T);
              onData(rows);
            },
            (err) => {
              handleFirestoreError(err, OperationType.LIST, colPath);
            },
          );
        };

        unsubs.push(
          onSnapshot(
            doc(db, 'workspaces', wsId, 'subscription', 'current'),
            (snap) => {
              if (snap.exists()) {
                const subData = snap.data();
                setRawSubscription(subData);
                setSession((prev) =>
                  prev
                    ? {
                        ...prev,
                        plan_id: (subData.planId as PlanId) || prev.plan_id,
                        trial_ends_at: String(subData.trialEndsAt || prev.trial_ends_at),
                      }
                    : prev,
                );
              }
            },
            (err) => {
              handleFirestoreError(
                err,
                OperationType.GET,
                `workspaces/${wsId}/subscription/current`,
              );
            },
          ),
          listenCol<PaymentRecord>('payments', (rows) => {
            const normalized = rows
              .map((r) => ({ ...r, createdAtIso: toIsoDateString(r.createdAt) }))
              .sort((a, b) => (b.createdAtIso || '').localeCompare(a.createdAtIso || ''));
            setPayments(normalized);
          }),
          listenCol<Equipment>('equipment', (rows) =>
            setData((prev) => ({ ...prev, assets: sortDescByCreated(rows) })),
          ),
          listenCol<WorkOrder>('workOrders', (rows) =>
            setData((prev) => ({ ...prev, workOrders: sortDescByCreated(rows) })),
          ),
          listenCol<PmTask>('pmTasks', (rows) =>
            setData((prev) => ({ ...prev, pmTasks: sortDescByCreated(rows) })),
          ),
          listenCol<CalibrationRecord>('calibrations', (rows) =>
            setData((prev) => ({ ...prev, calibrations: sortDescByCreated(rows) })),
          ),
          listenCol<SafetyTest>('safetyTests', (rows) =>
            setData((prev) => ({ ...prev, safetyTests: sortDescByCreated(rows) })),
          ),
          listenCol<Incident>('incidents', (rows) =>
            setData((prev) => ({ ...prev, incidents: sortDescByCreated(rows) })),
          ),
          listenCol<FleetBriefing>('briefings', (rows) =>
            setData((prev) => ({ ...prev, briefings: sortDescByCreated(rows) })),
          ),
          listenCol<Proposal>('proposals', (rows) =>
            setData((prev) => ({ ...prev, proposals: sortDescByCreated(rows) })),
          ),
        );
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to initialize Firebase workspace.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
          setAuthReady(true);
        }
      }
    });

    return () => {
      cancelled = true;
      stopListeners();
      unsubAuth();
    };
  }, [ensureWorkspaceProvisioned]);

  const signInWithGoogle = async (hospitalName?: string): Promise<UserSession> => {
    const cred = await signInWithPopup(auth, googleProvider);
    const s = await ensureWorkspaceProvisioned(cred.user, hospitalName);
    setSession(s);
    return s;
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
  };

  const updateHospitalName = async (name: string) => {
    if (!session) throw new Error('Sign in required.');
    const clean = name.trim().slice(0, 160);
    if (!clean) return;
    const batch = writeBatch(db);
    batch.update(doc(db, 'users', session.uid), {
      hospitalName: clean,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'workspaces', session.workspace_id), {
      name: clean,
      updatedAt: serverTimestamp(),
    });
    try {
      await batch.commit();
      setSession((prev) => (prev ? { ...prev, hospital_name: clean } : prev));
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `workspaces/${session.workspace_id}`);
    }
  };

  const getIdToken = useCallback(async () => {
    const current = auth.currentUser;
    if (!current) {
      throw new Error('Authentication required. Please sign in.');
    }
    return current.getIdToken();
  }, []);

  const requireSession = (): UserSession => {
    if (!session) throw new Error('Please sign in to access your hospital workspace.');
    return session;
  };

  const requireWriteSubscription = () => {
    if (!subscription.canWrite) {
      throw new Error('Your 14-day trial has ended. Activate a subscription on the Billing page to continue creating or modifying records.');
    }
  };

  const activatePaidSubscription = async (receipt: {
    paymentId: string;
    orderId?: string;
    gateway: 'stripe' | 'razorpay';
    planId: PlanId;
    cycle: BillingCycle;
    amountInr: number;
    currency: string;
    currentPeriodEnd: string;
    receiptSignature: string;
  }) => {
    const s = requireSession();
    const safePaymentId = sanitizeId(receipt.paymentId);
    const planDef = PLANS.find((p) => p.id === receipt.planId) || PLANS[1];
    const assetLimit = planDef.assetLimit ?? 1_000_000;
    const seatsLimit = planDef.seats ?? 100_000;

    const batch = writeBatch(db);
    const payPayload: Record<string, unknown> = {
      paymentId: safePaymentId,
      gateway: receipt.gateway,
      planId: receipt.planId,
      cycle: receipt.cycle,
      amountInr: Number(receipt.amountInr),
      currency: receipt.currency || 'INR',
      status: 'succeeded',
      receiptSignature: receipt.receiptSignature,
      ownerUid: s.uid,
      createdAt: serverTimestamp(),
    };
    if (receipt.orderId) {
      payPayload.orderId = sanitizeId(receipt.orderId);
    }

    batch.set(doc(db, 'workspaces', s.workspace_id, 'payments', safePaymentId), payPayload);
    batch.update(doc(db, 'workspaces', s.workspace_id, 'subscription', 'current'), {
      planId: receipt.planId,
      cycle: receipt.cycle,
      status: 'active',
      assetLimit,
      seatsLimit,
      currentPeriodEnd: receipt.currentPeriodEnd,
      gateway: receipt.gateway,
      lastPaymentId: safePaymentId,
      updatedAt: serverTimestamp(),
    });

    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `workspaces/${s.workspace_id}/subscription/current`);
    }
  };

  const createAsset = async (payload: Partial<Equipment>) => {
    const s = requireSession();
    requireWriteSubscription();
    if (subscription.assetLimit !== null && data.assets.length >= subscription.assetLimit) {
      throw new Error(
        `Asset limit reached (${data.assets.length}/${subscription.assetLimit} on ${subscription.planId}). Upgrade on the Billing page to register more equipment.`,
      );
    }
    if (!payload.asset_tag || !payload.name) {
      throw new Error('Asset tag and equipment name are required.');
    }
    const id = makeId('eq');
    const item: Equipment = {
      id,
      asset_tag: String(payload.asset_tag).trim(),
      name: String(payload.name).trim(),
      equipment_type: payload.equipment_type || 'Ventilator',
      manufacturer: payload.manufacturer || '',
      model: payload.model || '',
      serial_number: payload.serial_number || '',
      cdsco_reg_no: payload.cdsco_reg_no || '',
      iec_standard: payload.iec_standard || '',
      department: payload.department || 'ICU',
      location: payload.location || '',
      criticality: payload.criticality || 'Medium Risk',
      status: payload.status || 'Active',
      contract_type: payload.contract_type || 'None',
      vendor_name: payload.vendor_name || '',
      purchase_date: payload.purchase_date || '',
      commissioning_date: payload.commissioning_date || '',
      purchase_cost:
        payload.purchase_cost !== undefined && String(payload.purchase_cost) !== ''
          ? Number(payload.purchase_cost)
          : undefined,
      warranty_end: payload.warranty_end || '',
      last_pm_date: payload.last_pm_date || '',
      next_pm_date: payload.next_pm_date || '',
      last_cal_date: payload.last_cal_date || '',
      next_cal_date: payload.next_cal_date || '',
      cal_sticker_no: payload.cal_sticker_no || '',
      notes: payload.notes || '',
      created_date: new Date().toISOString(),
    };
    const clean = pickCleanFields({ ...item, ownerUid: s.uid }, EQUIPMENT_KEYS);
    try {
      await setDoc(doc(db, 'workspaces', s.workspace_id, 'equipment', id), {
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `workspaces/${s.workspace_id}/equipment/${id}`);
    }
    return item;
  };

  const bulkCreateAssets = async (items: Array<Partial<Equipment>>) => {
    const s = requireSession();
    requireWriteSubscription();
    if (!subscription.hasProFeatures) {
      throw new Error('Bulk CSV registry import requires an active Professional or Enterprise plan.');
    }
    const validRows = items.filter((r) => r.asset_tag && r.name);
    if (
      subscription.assetLimit !== null &&
      data.assets.length + validRows.length > subscription.assetLimit
    ) {
      throw new Error(
        `Import would exceed your ${subscription.assetLimit}-asset plan cap. Upgrade on Billing or split the file.`,
      );
    }
    const batch = writeBatch(db);
    let count = 0;
    for (const row of validRows) {
      const id = makeId('eq');
      const item: Equipment = {
        id,
        asset_tag: String(row.asset_tag).trim(),
        name: String(row.name).trim(),
        equipment_type: row.equipment_type || 'Multiparameter Monitor',
        manufacturer: row.manufacturer || '',
        model: row.model || '',
        serial_number: row.serial_number || '',
        cdsco_reg_no: row.cdsco_reg_no || '',
        iec_standard: row.iec_standard || '',
        department: row.department || 'ICU',
        location: row.location || '',
        criticality: row.criticality || 'Medium Risk',
        status: row.status || 'Active',
        contract_type: row.contract_type || 'None',
        vendor_name: row.vendor_name || '',
        purchase_date: row.purchase_date || '',
        commissioning_date: row.commissioning_date || '',
        purchase_cost:
          row.purchase_cost !== undefined && String(row.purchase_cost) !== ''
            ? Number(row.purchase_cost)
            : undefined,
        warranty_end: row.warranty_end || '',
        last_pm_date: row.last_pm_date || '',
        next_pm_date: row.next_pm_date || '',
        last_cal_date: row.last_cal_date || '',
        next_cal_date: row.next_cal_date || '',
        cal_sticker_no: row.cal_sticker_no || '',
        notes: row.notes || '',
        created_date: new Date().toISOString(),
      };
      const clean = pickCleanFields({ ...item, ownerUid: s.uid }, EQUIPMENT_KEYS);
      batch.set(doc(db, 'workspaces', s.workspace_id, 'equipment', id), {
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      count += 1;
    }
    if (count > 0) {
      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `workspaces/${s.workspace_id}/equipment`);
      }
    }
    return count;
  };

  const updateAsset = async (id: string, payload: Partial<Equipment>) => {
    const s = requireSession();
    requireWriteSubscription();
    const existing = data.assets.find((a) => a.id === id);
    if (!existing) throw new Error('Asset not found.');
    const patch = pickCleanFields(
      {
        ...payload,
        purchase_cost:
          payload.purchase_cost !== undefined && String(payload.purchase_cost) !== ''
            ? Number(payload.purchase_cost)
            : undefined,
      },
      EQUIPMENT_KEYS.filter((k) => k !== 'id' && k !== 'ownerUid' && k !== 'created_date'),
    );
    try {
      await updateDoc(doc(db, 'workspaces', s.workspace_id, 'equipment', id), {
        ...patch,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `workspaces/${s.workspace_id}/equipment/${id}`);
    }
    return { ...existing, ...payload };
  };

  const createWorkOrder = async (payload: Partial<WorkOrder>) => {
    const s = requireSession();
    requireWriteSubscription();
    if (!payload.equipment_id || !payload.fault_description) {
      throw new Error('Equipment and fault description are required.');
    }
    const asset = data.assets.find((a) => a.id === payload.equipment_id);
    const id = makeId('wo');
    const nowIso = new Date().toISOString();
    const item: WorkOrder = {
      id,
      wo_number: payload.wo_number || `WO-${String(data.workOrders.length + 42).padStart(4, '0')}`,
      equipment_id: payload.equipment_id,
      asset_tag: payload.asset_tag || asset?.asset_tag || '',
      equipment_name: payload.equipment_name || asset?.name || '',
      department: payload.department || asset?.department || '',
      fault_description: payload.fault_description,
      reported_by: payload.reported_by || 'Clinical Staff',
      reported_at: payload.reported_at || nowIso,
      priority: payload.priority || 'High',
      status: payload.status || 'Open',
      engineer_name: payload.engineer_name || 'Unassigned',
      downtime_start: payload.downtime_start || nowIso,
      downtime_end: payload.downtime_end || '',
      downtime_hours:
        payload.downtime_hours !== undefined && String(payload.downtime_hours) !== ''
          ? Number(payload.downtime_hours)
          : undefined,
      root_cause: payload.root_cause || '',
      corrective_action: payload.corrective_action || '',
      parts_used: payload.parts_used || '',
      verification_test: payload.verification_test || '',
      created_date: nowIso,
    };
    const batch = writeBatch(db);
    const clean = pickCleanFields({ ...item, ownerUid: s.uid }, WO_KEYS);
    batch.set(doc(db, 'workspaces', s.workspace_id, 'workOrders', id), {
      ...clean,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    if (asset && item.status !== 'Resolved') {
      batch.update(doc(db, 'workspaces', s.workspace_id, 'equipment', asset.id), {
        status: 'Under Repair',
        updatedAt: serverTimestamp(),
      });
    }
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `workspaces/${s.workspace_id}/workOrders/${id}`);
    }
    return item;
  };

  const updateWorkOrder = async (id: string, payload: Partial<WorkOrder>) => {
    const s = requireSession();
    requireWriteSubscription();
    const existing = data.workOrders.find((w) => w.id === id);
    if (!existing) throw new Error('Work order not found.');

    const updated = { ...existing, ...payload };
    const patch = pickCleanFields(
      {
        ...payload,
        downtime_hours:
          payload.downtime_hours !== undefined && String(payload.downtime_hours) !== ''
            ? Number(payload.downtime_hours)
            : undefined,
      },
      [
        'fault_description',
        'reported_by',
        'priority',
        'status',
        'engineer_name',
        'downtime_start',
        'downtime_end',
        'downtime_hours',
        'root_cause',
        'corrective_action',
        'parts_used',
        'verification_test',
      ],
    );
    const batch = writeBatch(db);
    batch.update(doc(db, 'workspaces', s.workspace_id, 'workOrders', id), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
    const asset = data.assets.find((a) => a.id === updated.equipment_id);
    if (asset) {
      if (updated.status === 'Resolved') {
        batch.update(doc(db, 'workspaces', s.workspace_id, 'equipment', asset.id), {
          status: 'Active',
          updatedAt: serverTimestamp(),
        });
      } else if (updated.status === 'Pending Parts' || updated.status === 'In Progress') {
        batch.update(doc(db, 'workspaces', s.workspace_id, 'equipment', asset.id), {
          status: 'Under Repair',
          updatedAt: serverTimestamp(),
        });
      }
    }
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `workspaces/${s.workspace_id}/workOrders/${id}`);
    }
    return updated;
  };

  const createPmTask = async (payload: Partial<PmTask>) => {
    const s = requireSession();
    requireWriteSubscription();
    if (!payload.equipment_id || !payload.scheduled_date) {
      throw new Error('Equipment and scheduled date are required.');
    }
    const asset = data.assets.find((a) => a.id === payload.equipment_id);
    const id = makeId('pm');
    const item: PmTask = {
      id,
      pm_code: payload.pm_code || `PM-${String(data.pmTasks.length + 116).padStart(4, '0')}`,
      equipment_id: payload.equipment_id,
      asset_tag: payload.asset_tag || asset?.asset_tag || '',
      equipment_name: payload.equipment_name || asset?.name || '',
      department: payload.department || asset?.department || '',
      frequency: payload.frequency || 'Quarterly',
      scheduled_date: payload.scheduled_date,
      completed_date: payload.completed_date || '',
      status: payload.status === 'Completed' ? 'Completed' : 'Scheduled',
      engineer_name: payload.engineer_name || 'Biomedical Team',
      leakage_current_ua:
        payload.leakage_current_ua !== undefined && String(payload.leakage_current_ua) !== ''
          ? Number(payload.leakage_current_ua)
          : undefined,
      checklist_summary: payload.checklist_summary || '',
      notes: payload.notes || '',
      created_date: new Date().toISOString(),
    };
    const batch = writeBatch(db);
    const clean = pickCleanFields({ ...item, ownerUid: s.uid }, PM_KEYS);
    batch.set(doc(db, 'workspaces', s.workspace_id, 'pmTasks', id), {
      ...clean,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    if (asset && item.status === 'Scheduled') {
      batch.update(doc(db, 'workspaces', s.workspace_id, 'equipment', asset.id), {
        next_pm_date: item.scheduled_date,
        updatedAt: serverTimestamp(),
      });
    }
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `workspaces/${s.workspace_id}/pmTasks/${id}`);
    }
    return item;
  };

  const updatePmTask = async (id: string, payload: Partial<PmTask> & { next_pm_date?: string }) => {
    const s = requireSession();
    requireWriteSubscription();
    const existing = data.pmTasks.find((p) => p.id === id);
    if (!existing) throw new Error('PPM task not found.');
    const patch = pickCleanFields(
      {
        ...payload,
        leakage_current_ua:
          payload.leakage_current_ua !== undefined && String(payload.leakage_current_ua) !== ''
            ? Number(payload.leakage_current_ua)
            : undefined,
      },
      [
        'frequency',
        'scheduled_date',
        'completed_date',
        'status',
        'engineer_name',
        'leakage_current_ua',
        'checklist_summary',
        'notes',
      ],
    );
    const batch = writeBatch(db);
    batch.update(doc(db, 'workspaces', s.workspace_id, 'pmTasks', id), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
    const updated = { ...existing, ...payload };
    const asset = data.assets.find((a) => a.id === updated.equipment_id);
    if (asset && updated.status === 'Completed' && updated.completed_date) {
      const eqUpdate: Record<string, unknown> = {
        last_pm_date: updated.completed_date,
        updatedAt: serverTimestamp(),
      };
      if (payload.next_pm_date) eqUpdate.next_pm_date = payload.next_pm_date;
      batch.update(doc(db, 'workspaces', s.workspace_id, 'equipment', asset.id), eqUpdate);
    }
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `workspaces/${s.workspace_id}/pmTasks/${id}`);
    }
    return updated;
  };

  const createCalibration = async (payload: Partial<CalibrationRecord>) => {
    const s = requireSession();
    requireWriteSubscription();
    if (!payload.equipment_id || !payload.calibration_date || !payload.due_date) {
      throw new Error('Equipment, calibration date, and due date are required.');
    }
    const asset = data.assets.find((a) => a.id === payload.equipment_id);
    const id = makeId('cal');
    const item: CalibrationRecord = {
      id,
      cal_code: payload.cal_code || `CAL-${String(data.calibrations.length + 207).padStart(4, '0')}`,
      equipment_id: payload.equipment_id,
      asset_tag: payload.asset_tag || asset?.asset_tag || '',
      equipment_name: payload.equipment_name || asset?.name || '',
      department: payload.department || asset?.department || '',
      calibration_date: payload.calibration_date,
      due_date: payload.due_date,
      agency_name: payload.agency_name || 'NABL Accredited Lab',
      nabl_cert_no: payload.nabl_cert_no || '',
      sticker_no: payload.sticker_no || '',
      parameters: payload.parameters || '',
      result: payload.result || 'Pass',
      notes: payload.notes || '',
      created_date: new Date().toISOString(),
    };
    const batch = writeBatch(db);
    const clean = pickCleanFields({ ...item, ownerUid: s.uid }, CAL_KEYS);
    batch.set(doc(db, 'workspaces', s.workspace_id, 'calibrations', id), {
      ...clean,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    if (asset) {
      const eqPatch: Record<string, unknown> = {
        last_cal_date: item.calibration_date,
        next_cal_date: item.due_date,
        updatedAt: serverTimestamp(),
      };
      if (item.sticker_no) eqPatch.cal_sticker_no = item.sticker_no;
      batch.update(doc(db, 'workspaces', s.workspace_id, 'equipment', asset.id), eqPatch);
    }
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `workspaces/${s.workspace_id}/calibrations/${id}`);
    }
    return item;
  };

  const createSafetyTest = async (payload: Partial<SafetyTest>) => {
    const s = requireSession();
    requireWriteSubscription();
    if (!payload.equipment_id || !payload.test_date) {
      throw new Error('Equipment and test date are required.');
    }
    const asset = data.assets.find((a) => a.id === payload.equipment_id);
    const id = makeId('st');
    const item: SafetyTest = {
      id,
      test_code: payload.test_code || `EST-${String(data.safetyTests.length + 307).padStart(4, '0')}`,
      equipment_id: payload.equipment_id,
      asset_tag: payload.asset_tag || asset?.asset_tag || '',
      equipment_name: payload.equipment_name || asset?.name || '',
      department: payload.department || asset?.department || '',
      safety_type: payload.safety_type || 'Electrical Safety (IS/IEC 60601-1)',
      test_date: payload.test_date,
      valid_until: payload.valid_until || '',
      analyzer_model: payload.analyzer_model || 'Fluke ESA615',
      earth_resistance_ohm: Number(payload.earth_resistance_ohm ?? 0),
      enclosure_leakage_ua: Number(payload.enclosure_leakage_ua ?? 0),
      patient_leakage_ua: Number(payload.patient_leakage_ua ?? 0),
      tested_by: payload.tested_by || 'Biomedical Team',
      result: payload.result || 'Pass',
      notes: payload.notes || '',
      created_date: new Date().toISOString(),
    };
    const batch = writeBatch(db);
    const clean = pickCleanFields({ ...item, ownerUid: s.uid }, SAFETY_KEYS);
    batch.set(doc(db, 'workspaces', s.workspace_id, 'safetyTests', id), {
      ...clean,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    if (asset) {
      if (item.result === 'Fail - Quarantine') {
        batch.update(doc(db, 'workspaces', s.workspace_id, 'equipment', asset.id), {
          status: 'Idle',
          updatedAt: serverTimestamp(),
        });
      } else if (item.result === 'Pass' && asset.status === 'Idle') {
        batch.update(doc(db, 'workspaces', s.workspace_id, 'equipment', asset.id), {
          status: 'Active',
          updatedAt: serverTimestamp(),
        });
      }
    }
    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `workspaces/${s.workspace_id}/safetyTests/${id}`);
    }
    return item;
  };

  const createIncident = async (payload: Partial<Incident>) => {
    const s = requireSession();
    requireWriteSubscription();
    if (!payload.equipment_id || !payload.description) {
      throw new Error('Equipment and incident description are required.');
    }
    const asset = data.assets.find((a) => a.id === payload.equipment_id);
    const id = makeId('inc');
    const item: Incident = {
      id,
      incident_code: payload.incident_code || `INC-${String(data.incidents.length + 16).padStart(4, '0')}`,
      equipment_id: payload.equipment_id,
      asset_tag: payload.asset_tag || asset?.asset_tag || '',
      equipment_name: payload.equipment_name || asset?.name || '',
      department: payload.department || asset?.department || '',
      incident_date: payload.incident_date || new Date().toISOString().slice(0, 10),
      category: payload.category || 'Equipment Malfunction',
      description: payload.description,
      immediate_action: payload.immediate_action || '',
      reported_by: payload.reported_by || 'Clinical Staff',
      rca_status: payload.rca_status || 'Pending',
      rca_findings: payload.rca_findings || '',
      preventive_action: payload.preventive_action || '',
      reported_to_committee: Boolean(payload.reported_to_committee),
      created_date: new Date().toISOString(),
    };
    const clean = pickCleanFields({ ...item, ownerUid: s.uid }, INCIDENT_KEYS);
    try {
      await setDoc(doc(db, 'workspaces', s.workspace_id, 'incidents', id), {
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `workspaces/${s.workspace_id}/incidents/${id}`);
    }
    return item;
  };

  const updateIncident = async (id: string, payload: Partial<Incident>) => {
    const s = requireSession();
    requireWriteSubscription();
    const existing = data.incidents.find((i) => i.id === id);
    if (!existing) throw new Error('Incident not found.');
    const patch = pickCleanFields(payload as Record<string, unknown>, [
      'category',
      'description',
      'immediate_action',
      'rca_status',
      'rca_findings',
      'preventive_action',
      'reported_to_committee',
    ]);
    try {
      await updateDoc(doc(db, 'workspaces', s.workspace_id, 'incidents', id), {
        ...patch,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `workspaces/${s.workspace_id}/incidents/${id}`);
    }
    return { ...existing, ...payload };
  };

  const decideProposal = async (id: string, status: 'Approved' | 'Dismissed') => {
    const s = requireSession();
    requireWriteSubscription();
    if (!subscription.hasProFeatures) {
      throw new Error('Proposal decisions require an active Professional or Enterprise plan.');
    }
    const prop = data.proposals.find((p) => p.id === id);
    if (!prop) throw new Error('Proposal not found.');

    const decidedAt = new Date().toISOString();
    const decidedBy = s.full_name || 'Biomedical Engineer';
    const batch = writeBatch(db);

    batch.update(doc(db, 'workspaces', s.workspace_id, 'proposals', id), {
      status,
      decided_at: decidedAt,
      decided_by: decidedBy,
      updatedAt: serverTimestamp(),
    });

    if (status === 'Approved' && prop.equipment_id) {
      const asset = data.assets.find((a) => a.id === prop.equipment_id);
      if (prop.category === 'PPM Schedule' && asset) {
        const pmId = makeId('pm');
        const nextDate = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10);
        const pm: PmTask = {
          id: pmId,
          pm_code: `PM-${String(data.pmTasks.length + 116).padStart(4, '0')}`,
          equipment_id: asset.id,
          asset_tag: asset.asset_tag,
          equipment_name: asset.name,
          department: asset.department,
          frequency: 'Quarterly',
          scheduled_date: nextDate,
          status: 'Scheduled',
          engineer_name: decidedBy,
          checklist_summary: prop.recommended_action,
          notes: `Generated from approved proposal ${prop.proposal_code}`,
          created_date: decidedAt,
        };
        batch.set(doc(db, 'workspaces', s.workspace_id, 'pmTasks', pmId), {
          ...pickCleanFields({ ...pm, ownerUid: s.uid }, PM_KEYS),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else if (prop.category === 'Work Order' && asset) {
        const woId = makeId('wo');
        const wo: WorkOrder = {
          id: woId,
          wo_number: `WO-${String(data.workOrders.length + 42).padStart(4, '0')}`,
          equipment_id: asset.id,
          asset_tag: asset.asset_tag,
          equipment_name: asset.name,
          department: asset.department,
          fault_description: prop.recommended_action,
          reported_by: `Proposal ${prop.proposal_code}`,
          reported_at: decidedAt,
          priority: 'High',
          status: 'Open',
          engineer_name: decidedBy,
          downtime_start: decidedAt,
          created_date: decidedAt,
        };
        batch.set(doc(db, 'workspaces', s.workspace_id, 'workOrders', woId), {
          ...pickCleanFields({ ...wo, ownerUid: s.uid }, WO_KEYS),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    }

    try {
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `workspaces/${s.workspace_id}/proposals/${id}`);
    }
    return { ...prop, status, decided_at: decidedAt, decided_by: decidedBy };
  };

  async function authedPost<T>(url: string, body: unknown): Promise<T> {
    const token = await getIdToken();
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    });
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json?.error || 'Request failed');
    }
    return json as T;
  }

  const generateBriefing = async (payload: unknown) => {
    const s = requireSession();
    requireWriteSubscription();
    if (!subscription.hasProFeatures) {
      throw new Error('Fleet AI briefing requires an active Professional or Enterprise plan.');
    }
    const created = await authedPost<FleetBriefing>('/api/ai/briefing', payload);
    const id = makeId('br');
    const briefing: FleetBriefing = {
      ...created,
      id,
      generated_at: created.generated_at || new Date().toISOString(),
    };
    const clean = pickCleanFields({ ...briefing, ownerUid: s.uid }, BRIEFING_KEYS);
    try {
      await setDoc(doc(db, 'workspaces', s.workspace_id, 'briefings', id), {
        ...clean,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `workspaces/${s.workspace_id}/briefings/${id}`);
    }
    return briefing;
  };

  const generateProposals = async (context: unknown) => {
    const s = requireSession();
    requireWriteSubscription();
    if (!subscription.hasProFeatures) {
      throw new Error('AI proposals require an active Professional or Enterprise plan.');
    }
    const res = await authedPost<{
      items: Array<{
        title: string;
        category: Proposal['category'];
        asset_tag: string;
        rationale: string;
        recommended_action: string;
        confidence: number;
      }>;
    }>('/api/ai/proposals', { context });

    const batch = writeBatch(db);
    const created: Proposal[] = [];
    for (const item of (res.items || []).slice(0, 3)) {
      const asset = data.assets.find((a) => a.asset_tag === item.asset_tag);
      const validCategory: Proposal['category'] =
        item.category === 'PPM Schedule' ||
        item.category === 'Calibration' ||
        item.category === 'Safety Verification' ||
        item.category === 'Work Order'
          ? item.category
          : 'PPM Schedule';
      const id = makeId('prop');
      const prop: Proposal = {
        id,
        proposal_code: `PRP-${String(data.proposals.length + created.length + 21).padStart(4, '0')}`,
        title: String(item.title).slice(0, 240),
        category: validCategory,
        equipment_id: asset?.id,
        asset_tag: item.asset_tag,
        equipment_name: asset?.name,
        department: asset?.department,
        rationale: String(item.rationale).slice(0, 2000),
        recommended_action: String(item.recommended_action).slice(0, 1000),
        confidence: Math.round(Math.max(60, Math.min(99, Number(item.confidence) || 82))),
        status: 'Pending',
        created_date: new Date().toISOString(),
      };
      const clean = pickCleanFields({ ...prop, ownerUid: s.uid }, PROPOSAL_KEYS);
      batch.set(doc(db, 'workspaces', s.workspace_id, 'proposals', id), {
        ...clean,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      created.push(prop);
    }

    if (created.length > 0) {
      try {
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `workspaces/${s.workspace_id}/proposals`);
      }
    }
    return created;
  };

  return (
    <CmmsContext.Provider
      value={{
        ...data,
        loading,
        authReady,
        error,
        session,
        subscription,
        payments,
        signInWithGoogle,
        signOut,
        updateHospitalName,
        getIdToken,
        activatePaidSubscription,
        createAsset,
        bulkCreateAssets,
        updateAsset,
        createWorkOrder,
        updateWorkOrder,
        createPmTask,
        updatePmTask,
        createCalibration,
        createSafetyTest,
        createIncident,
        updateIncident,
        decideProposal,
        generateBriefing,
        generateProposals,
      }}
    >
      {children}
    </CmmsContext.Provider>
  );
}

export function useCmms(): CmmsContextValue {
  const ctx = useContext(CmmsContext);
  if (!ctx) {
    throw new Error('useCmms must be used within CmmsProvider');
  }
  return ctx;
}
