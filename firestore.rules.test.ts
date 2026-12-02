/**
 * Security rule verification matrix for SunMedX Biomedical Firestore rules.
 * Maps the 12 adversarial ("Dirty Dozen") payloads from security_spec.md
 * to expected PERMISSION_DENIED outcomes under the Firestore ruleset.
 */
export interface RuleTestCase {
  name: string;
  path: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  auth: { uid: string; email?: string; email_verified?: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'ALLOW' | 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_CASES: RuleTestCase[] = [
  {
    name: '01. Unauthenticated read blocked',
    path: '/workspaces/ws_u1/equipment/eq_01',
    operation: 'get',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '02. Unverified email write blocked',
    path: '/users/u1',
    operation: 'create',
    auth: { uid: 'u1', email: 'u1@example.com', email_verified: false },
    payload: { uid: 'u1', role: 'engineer' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '03. Cross-tenant user PII read blocked',
    path: '/users/victim',
    operation: 'get',
    auth: { uid: 'attacker', email: 'a@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '04. Self-escalation to admin blocked',
    path: '/users/attacker',
    operation: 'create',
    auth: { uid: 'attacker', email: 'a@example.com', email_verified: true },
    payload: { uid: 'attacker', role: 'admin' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '05. Shadow ghost field injection blocked',
    path: '/workspaces/ws_u1/equipment/eq_01',
    operation: 'create',
    auth: { uid: 'u1', email: 'u1@example.com', email_verified: true },
    payload: { id: 'eq_01', ownerUid: 'u1', isVerified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '06. Identity spoofing ownerUid blocked',
    path: '/workspaces/ws_u1/workOrders/wo_01',
    operation: 'create',
    auth: { uid: 'attacker', email: 'a@example.com', email_verified: true },
    payload: { id: 'wo_01', ownerUid: 'u1' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '07. Oversized ID path poisoning blocked',
    path: `/workspaces/ws_u1/equipment/${'x'.repeat(200)}`,
    operation: 'create',
    auth: { uid: 'u1', email: 'u1@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '08. Unbounded priorities array blocked',
    path: '/workspaces/ws_u1/briefings/br_01',
    operation: 'create',
    auth: { uid: 'u1', email: 'u1@example.com', email_verified: true },
    payload: { priorities: new Array(15).fill('x') },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '09. Client-forged createdAt timestamp blocked',
    path: '/workspaces/ws_u1/equipment/eq_02',
    operation: 'create',
    auth: { uid: 'u1', email: 'u1@example.com', email_verified: true },
    payload: { id: 'eq_02', ownerUid: 'u1', createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Mutating immutable ownerUid on update blocked',
    path: '/workspaces/ws_u1/equipment/eq_01',
    operation: 'update',
    auth: { uid: 'u1', email: 'u1@example.com', email_verified: true },
    payload: { ownerUid: 'other_user' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Re-opening terminal proposal status blocked',
    path: '/workspaces/ws_u1/proposals/prop_01',
    operation: 'update',
    auth: { uid: 'u1', email: 'u1@example.com', email_verified: true },
    payload: { status: 'Pending' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Unfiltered list query without ownerUid blocked',
    path: '/workspaces/ws_u1/equipment',
    operation: 'list',
    auth: { uid: 'attacker', email: 'a@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
];
