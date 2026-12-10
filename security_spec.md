# HER CIRCLE Security Specification

## 1. Data Invariants
1. Every document under `/users/{userId}` and its subcollections (`cycles`, `symptoms`, `wellness`, `heraChats`, `orders`, `appointments`, `wishlist`) belongs strictly to `userId` (`request.auth.uid == userId` and `incoming().uid == userId`).
2. Users cannot read, list, create, update, or delete another user's health profile or subcollection documents.
3. Immutable fields (`uid`, `createdAt`) cannot be modified on update.
4. Server timestamps (`request.time`) are mandatory on `createdAt` and `updatedAt`.
5. Terminal statuses (`orders` with `orderStatus == 'Delivered'`, `appointments` with `status == 'cancelled'` or `'completed'`) cannot be modified after reaching terminal state.
6. All strings, arrays, and numbers adhere to strict size, type, and regex bounds defined in `firebase-blueprint.json`.

## 2. Dirty Dozen Attack Payloads (All Expected: PERMISSION_DENIED)
1. Unauthenticated read of `/users/victim_uid`.
2. Cross-user read of `/users/victim_uid/symptoms/s1` by `attacker_uid`.
3. Cross-user `list` query on `/users/victim_uid/cycles` by `attacker_uid`.
4. Identity spoofing on create: `attacker_uid` writes `/users/attacker_uid/cycles/c1` with `uid: "victim_uid"`.
5. Shadow field injection on profile create: adding `"isAdmin": true` or `"ghostField": 1`.
6. Timestamp tampering: supplying client timestamp `createdAt` instead of `request.time`.
7. Path variable poisoning: creating `/users/user1/cycles/invalid$id!` with special characters.
8. Oversized payload DoS: writing `notes` > 600 chars in `SymptomLog`.
9. Unbounded array injection: writing > 20 symptoms in `SymptomLog.symptoms`.
10. Immutable field mutation: changing `uid` or `createdAt` during `UserProfile` update.
11. Terminal state bypass: updating an `appointment` whose `status` is already `'cancelled'`.
12. Enum tampering: setting `subscriptionPlan` to `"enterprise_free"`.
