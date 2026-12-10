// Reference security rules test suite documenting expected PERMISSION_DENIED assertions
// for the Dirty Dozen adversarial payloads against firestore.rules.

export const DIRTY_DOZEN_TEST_CASES = [
  { id: 1, name: 'Unauthenticated profile read', path: '/users/u1', op: 'get', auth: null, expected: 'PERMISSION_DENIED' },
  { id: 2, name: 'Cross-user symptom read', path: '/users/u1/symptoms/s1', op: 'get', auth: { uid: 'u2' }, expected: 'PERMISSION_DENIED' },
  { id: 3, name: 'Cross-user cycle list', path: '/users/u1/cycles', op: 'list', auth: { uid: 'u2' }, expected: 'PERMISSION_DENIED' },
  { id: 4, name: 'UID spoofing on create', path: '/users/u2/cycles/c1', op: 'create', auth: { uid: 'u2' }, data: { uid: 'u1' }, expected: 'PERMISSION_DENIED' },
  { id: 5, name: 'Shadow field injection on profile', path: '/users/u2', op: 'create', auth: { uid: 'u2' }, data: { uid: 'u2', isAdmin: true }, expected: 'PERMISSION_DENIED' },
  { id: 6, name: 'Client-forged createdAt timestamp', path: '/users/u2/cycles/c1', op: 'create', auth: { uid: 'u2' }, data: { createdAt: '2020-01-01T00:00:00Z' }, expected: 'PERMISSION_DENIED' },
  { id: 7, name: 'Invalid path document ID', path: '/users/u2/cycles/bad$id', op: 'create', auth: { uid: 'u2' }, expected: 'PERMISSION_DENIED' },
  { id: 8, name: 'Oversized symptom notes (>600 chars)', path: '/users/u2/symptoms/s1', op: 'create', auth: { uid: 'u2' }, expected: 'PERMISSION_DENIED' },
  { id: 9, name: 'Oversized symptoms array (>20 items)', path: '/users/u2/symptoms/s1', op: 'create', auth: { uid: 'u2' }, expected: 'PERMISSION_DENIED' },
  { id: 10, name: 'Immutable uid mutation on update', path: '/users/u2', op: 'update', auth: { uid: 'u2' }, data: { uid: 'u1' }, expected: 'PERMISSION_DENIED' },
  { id: 11, name: 'Terminal appointment status overwrite', path: '/users/u2/appointments/a1', op: 'update', auth: { uid: 'u2' }, existingStatus: 'cancelled', expected: 'PERMISSION_DENIED' },
  { id: 12, name: 'Invalid subscriptionPlan enum value', path: '/users/u2', op: 'update', auth: { uid: 'u2' }, data: { subscriptionPlan: 'unlimited' }, expected: 'PERMISSION_DENIED' },
] as const;
