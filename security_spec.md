# SunMedX Firestore Security Specification

## 1. Data Invariants
1. Every document inside `/workspaces/{workspaceId}/*` MUST carry `ownerUid == request.auth.uid`, and single-document writes MUST verify parent `/workspaces/{workspaceId}.data.ownerUid == request.auth.uid`.
2. Private user PII (`/users/{userId}`) is strictly readable and writable only by the authenticated owner (`request.auth.uid == userId`) or a verified admin.
3. Users cannot self-assign `role: 'admin'` on `/users/{userId}` creation or update unless their verified email matches the bootstrapped admin or they exist in `/admins/{uid}`.
4. Terminal states (`PmTask.status == 'Completed'`, `Proposal.status in ['Approved', 'Dismissed']`) are locked against non-admin mutations once finalized.
5. Every `create` requires `createdAt == request.time`, and every `update` preserves `createdAt` and `ownerUid` immutably while requiring `updatedAt == request.time`.
6. All `allow list` queries evaluate `resource.data.ownerUid == request.auth.uid` directly without calling `get()` or `exists()`.

## 2. Dirty Dozen Adversarial Payloads
1. Unauthenticated read of `/workspaces/ws_1/equipment/eq_1` -> `PERMISSION_DENIED`.
2. Unverified email (`email_verified: false`) attempting write on `/users/u1` -> `PERMISSION_DENIED`.
3. Cross-tenant `get` on `/users/victim_uid` by non-admin attacker -> `PERMISSION_DENIED`.
4. Self-escalation payload `{ role: "admin" }` on `/users/attacker_uid` -> `PERMISSION_DENIED`.
5. Shadow-field injection `{ ..., isVerified: true }` on `/workspaces/ws_1/equipment/eq_1` -> `PERMISSION_DENIED`.
6. Owner spoofing `{ ownerUid: "victim_uid" }` on `/workspaces/ws_1/workOrders/wo_1` -> `PERMISSION_DENIED`.
7. Oversized document ID (`"a".repeat(200)`) on `/workspaces/ws_1/equipment/{id}` -> `PERMISSION_DENIED`.
8. Unbounded array (`priorities: ["x", ...15 items]`) on `/workspaces/ws_1/briefings/br_1` -> `PERMISSION_DENIED`.
9. Client-forged `createdAt` timestamp not equal to `request.time` -> `PERMISSION_DENIED`.
10. Mutating immutable `ownerUid` or `createdAt` during `update` -> `PERMISSION_DENIED`.
11. Re-opening a terminal `Proposal` (`status: "Approved"` -> `"Pending"`) by non-admin -> `PERMISSION_DENIED`.
12. Unfiltered `list` query on `/workspaces/ws_1/equipment` without `where('ownerUid', '==', uid)` -> `PERMISSION_DENIED`.
