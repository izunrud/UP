import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const rulesSource = readFileSync(new URL('./firestore.rules', import.meta.url), 'utf8');
const blueprint = JSON.parse(
  readFileSync(new URL('./firebase-blueprint.json', import.meta.url), 'utf8')
);

interface MockAuth {
  uid: string;
  token: { email_verified: boolean };
}

interface RequestCtx {
  auth: MockAuth | null;
  time: number;
  parentUserExists: boolean;
}

const ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const ISO_REGEX = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/;

function isValidId(id: unknown): id is string {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && ID_REGEX.test(id);
}

function isVerified(ctx: RequestCtx): boolean {
  return ctx.auth !== null && ctx.auth.token.email_verified === true;
}

function isOwner(ctx: RequestCtx, userId: string): boolean {
  return ctx.auth !== null && ctx.auth.uid === userId;
}

function hasAll(obj: Record<string, unknown>, keys: string[]): boolean {
  return keys.every((k) => k in obj);
}

function hasOnly(obj: Record<string, unknown>, keys: string[]): boolean {
  const allowed = new Set(keys);
  return Object.keys(obj).every((k) => allowed.has(k));
}

function affectedKeysHasOnly(
  incoming: Record<string, unknown>,
  existing: Record<string, unknown>,
  allowed: string[]
): boolean {
  const allowedSet = new Set(allowed);
  const allKeys = new Set([...Object.keys(incoming), ...Object.keys(existing)]);
  for (const k of allKeys) {
    if (JSON.stringify(incoming[k]) !== JSON.stringify(existing[k])) {
      if (!allowedSet.has(k)) return false;
    }
  }
  return true;
}

function isValidWorkoutSetMap(s: unknown): boolean {
  if (!s || typeof s !== 'object' || Array.isArray(s)) return false;
  const rec = s as Record<string, unknown>;
  return (
    hasAll(rec, ['id', 'ex', 'w', 'r']) &&
    hasOnly(rec, ['id', 'ex', 'w', 'r']) &&
    typeof rec.id === 'string' &&
    rec.id.length >= 1 &&
    rec.id.length <= 64 &&
    typeof rec.ex === 'string' &&
    rec.ex.length >= 1 &&
    rec.ex.length <= 100 &&
    typeof rec.w === 'number' &&
    rec.w >= 0 &&
    rec.w <= 10000 &&
    typeof rec.r === 'number' &&
    rec.r >= 1 &&
    rec.r <= 1000
  );
}

function isValidWorkout(
  ctx: RequestCtx,
  data: Record<string, unknown>,
  userId: string,
  workoutId: string
): boolean {
  return (
    ctx.auth !== null &&
    hasAll(data, ['uid', 'workoutId', 'date', 'name', 'sets', 'vol', 'max', 'createdAt', 'updatedAt']) &&
    hasOnly(data, ['uid', 'workoutId', 'date', 'name', 'sets', 'vol', 'max', 'createdAt', 'updatedAt']) &&
    isValidId(data.uid) &&
    data.uid === ctx.auth.uid &&
    data.uid === userId &&
    typeof data.workoutId === 'number' &&
    Number.isInteger(data.workoutId) &&
    data.workoutId > 0 &&
    String(data.workoutId) === workoutId &&
    typeof data.date === 'string' &&
    data.date.length >= 10 &&
    data.date.length <= 40 &&
    ISO_REGEX.test(data.date) &&
    typeof data.name === 'string' &&
    data.name.length >= 1 &&
    data.name.length <= 100 &&
    Array.isArray(data.sets) &&
    data.sets.length <= 150 &&
    (data.sets.length === 0 || isValidWorkoutSetMap(data.sets[0])) &&
    typeof data.vol === 'number' &&
    data.vol >= 0 &&
    data.vol <= 10000000 &&
    typeof data.max === 'number' &&
    data.max >= 0 &&
    data.max <= 10000 &&
    typeof data.createdAt === 'number' &&
    typeof data.updatedAt === 'number'
  );
}

function canCreateWorkout(
  ctx: RequestCtx,
  userId: string,
  workoutId: string,
  incoming: Record<string, unknown>
): boolean {
  return (
    isVerified(ctx) &&
    isValidId(userId) &&
    isValidId(workoutId) &&
    isOwner(ctx, userId) &&
    isValidWorkout(ctx, incoming, userId, workoutId) &&
    incoming.createdAt === ctx.time &&
    incoming.updatedAt === ctx.time &&
    ctx.parentUserExists
  );
}

function canUpdateWorkout(
  ctx: RequestCtx,
  userId: string,
  workoutId: string,
  existing: Record<string, unknown>,
  incoming: Record<string, unknown>
): boolean {
  return (
    isVerified(ctx) &&
    isValidId(userId) &&
    isValidId(workoutId) &&
    isOwner(ctx, userId) &&
    isValidWorkout(ctx, incoming, userId, workoutId) &&
    existing.uid === ctx.auth?.uid &&
    incoming.uid === existing.uid &&
    incoming.workoutId === existing.workoutId &&
    incoming.date === existing.date &&
    incoming.createdAt === existing.createdAt &&
    incoming.updatedAt === ctx.time &&
    affectedKeysHasOnly(incoming, existing, ['name', 'sets', 'vol', 'max', 'updatedAt']) &&
    ctx.parentUserExists
  );
}

function canGetUser(ctx: RequestCtx, userId: string): boolean {
  return isVerified(ctx) && isValidId(userId) && isOwner(ctx, userId);
}

function canListWorkouts(
  ctx: RequestCtx,
  userId: string,
  resourceData: Record<string, unknown>
): boolean {
  return (
    isVerified(ctx) &&
    isOwner(ctx, userId) &&
    resourceData.uid === ctx.auth?.uid &&
    ctx.parentUserExists
  );
}

describe('Firestore Rules Structural & Blueprint Invariants', () => {
  it('declares rules_version 2 and default-deny safety net first', () => {
    assert.match(rulesSource, /rules_version\s*=\s*'2';/);
    const defaultDenyIdx = rulesSource.indexOf('match /{document=**}');
    const usersMatchIdx = rulesSource.indexOf('match /users/{userId}');
    assert.ok(defaultDenyIdx > 0 && defaultDenyIdx < usersMatchIdx);
  });

  it('covers every collection declared in firebase-blueprint.json', () => {
    const paths = Object.keys(blueprint.firestore);
    assert.deepEqual(paths, [
      '/users/{userId}',
      '/users/{userId}/workouts/{workoutId}',
      '/users/{userId}/templates/{templateId}',
    ]);
    assert.match(rulesSource, /match \/users\/\{userId\}/);
    assert.match(rulesSource, /match \/workouts\/\{workoutId\}/);
    assert.match(rulesSource, /match \/templates\/\{templateId\}/);
  });

  it('denies listing users and requires verified email + ownership', () => {
    assert.match(rulesSource, /allow list:\s*if false;/);
    assert.match(rulesSource, /request\.auth\.token\.email_verified == true/);
    assert.match(rulesSource, /resource\.data\.uid == request\.auth\.uid/);
  });
});

describe('Dirty Dozen Adversarial Payloads (All Must Be Denied)', () => {
  const NOW = 1744000000000;
  const ownerCtx: RequestCtx = {
    auth: { uid: 'user_1', token: { email_verified: true } },
    time: NOW,
    parentUserExists: true,
  };
  const baseWorkout: Record<string, unknown> = {
    uid: 'user_1',
    workoutId: 1744000000000,
    date: '2026-12-06T12:00:00.000Z',
    name: 'ГРУДЬ И СПИНА',
    sets: [{ id: 's1', ex: 'ЖИМ ЛЁЖА', w: 80, r: 8 }],
    vol: 640,
    max: 80,
    createdAt: NOW,
    updatedAt: NOW,
  };

  it('allows a valid owner workout create and valid update', () => {
    assert.equal(canCreateWorkout(ownerCtx, 'user_1', '1744000000000', baseWorkout), true);
    const updatedCtx = { ...ownerCtx, time: NOW + 5000 };
    assert.equal(
      canUpdateWorkout(updatedCtx, 'user_1', '1744000000000', baseWorkout, {
        ...baseWorkout,
        name: 'ГРУДЬ',
        updatedAt: NOW + 5000,
      }),
      true
    );
  });

  it('1. Denies unauthenticated access', () => {
    const anonCtx: RequestCtx = { auth: null, time: NOW, parentUserExists: true };
    assert.equal(canCreateWorkout(anonCtx, 'user_1', '1744000000000', baseWorkout), false);
    assert.equal(canGetUser(anonCtx, 'user_1'), false);
  });

  it('2. Denies unverified email spoof', () => {
    const unverified: RequestCtx = {
      auth: { uid: 'user_1', token: { email_verified: false } },
      time: NOW,
      parentUserExists: true,
    };
    assert.equal(canCreateWorkout(unverified, 'user_1', '1744000000000', baseWorkout), false);
  });

  it('3. Denies cross-user profile get (PII isolation)', () => {
    const attacker: RequestCtx = {
      auth: { uid: 'user_2', token: { email_verified: true } },
      time: NOW,
      parentUserExists: true,
    };
    assert.equal(canGetUser(attacker, 'user_1'), false);
  });

  it('4. Denies cross-user workout list', () => {
    const attacker: RequestCtx = {
      auth: { uid: 'user_2', token: { email_verified: true } },
      time: NOW,
      parentUserExists: true,
    };
    assert.equal(canListWorkouts(attacker, 'user_1', baseWorkout), false);
  });

  it('5. Denies identity spoofing on create', () => {
    assert.equal(
      canCreateWorkout(ownerCtx, 'user_1', '1744000000000', { ...baseWorkout, uid: 'user_2' }),
      false
    );
  });

  it('6. Denies shadow field injection on create', () => {
    assert.equal(
      canCreateWorkout(ownerCtx, 'user_1', '1744000000000', { ...baseWorkout, isAdmin: true }),
      false
    );
  });

  it('7. Denies shadow field injection on update', () => {
    const updatedCtx = { ...ownerCtx, time: NOW + 1000 };
    assert.equal(
      canUpdateWorkout(updatedCtx, 'user_1', '1744000000000', baseWorkout, {
        ...baseWorkout,
        updatedAt: NOW + 1000,
        isVerified: true,
      }),
      false
    );
  });

  it('8. Denies immutable field tampering on update (createdAt, date, workoutId)', () => {
    const updatedCtx = { ...ownerCtx, time: NOW + 1000 };
    assert.equal(
      canUpdateWorkout(updatedCtx, 'user_1', '1744000000000', baseWorkout, {
        ...baseWorkout,
        createdAt: NOW + 1000,
        updatedAt: NOW + 1000,
      }),
      false
    );
    assert.equal(
      canUpdateWorkout(updatedCtx, 'user_1', '1744000000000', baseWorkout, {
        ...baseWorkout,
        date: '2026-12-07T12:00:00.000Z',
        updatedAt: NOW + 1000,
      }),
      false
    );
  });

  it('9. Denies client timestamp forgery on create', () => {
    assert.equal(
      canCreateWorkout(ownerCtx, 'user_1', '1744000000000', { ...baseWorkout, createdAt: NOW - 9999 }),
      false
    );
  });

  it('10. Denies path ID poisoning', () => {
    assert.equal(canCreateWorkout(ownerCtx, 'user_1', 'bad..id$!', baseWorkout), false);
    assert.equal(canCreateWorkout(ownerCtx, 'user_1', 'a'.repeat(200), baseWorkout), false);
  });

  it('11. Denies value & resource poisoning (oversized string / oversized array / invalid set)', () => {
    const updatedCtx = { ...ownerCtx, time: NOW + 1000 };
    assert.equal(
      canUpdateWorkout(updatedCtx, 'user_1', '1744000000000', baseWorkout, {
        ...baseWorkout,
        name: 'X'.repeat(250),
        updatedAt: NOW + 1000,
      }),
      false
    );
    assert.equal(
      canUpdateWorkout(updatedCtx, 'user_1', '1744000000000', baseWorkout, {
        ...baseWorkout,
        sets: Array.from({ length: 151 }, () => ({ id: 's', ex: 'A', w: 10, r: 5 })),
        updatedAt: NOW + 1000,
      }),
      false
    );
    assert.equal(
      canUpdateWorkout(updatedCtx, 'user_1', '1744000000000', baseWorkout, {
        ...baseWorkout,
        sets: ['not-a-map'],
        updatedAt: NOW + 1000,
      }),
      false
    );
  });

  it('12. Denies orphaned subcollection write when parent user doc is missing', () => {
    const orphanCtx: RequestCtx = { ...ownerCtx, parentUserExists: false };
    assert.equal(canCreateWorkout(orphanCtx, 'user_1', '1744000000000', baseWorkout), false);
  });
});
