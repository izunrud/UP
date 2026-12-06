import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  ID_PATTERN,
  ISO_PATTERN,
  MAX_NAME_LEN,
  MAX_TEMPLATE_EXERCISES,
  MAX_TEMPLATE_SETS,
  MAX_WORKOUT_SETS,
  buildCloudTemplateCreate,
  buildCloudWorkoutCreate,
  buildCloudWorkoutUpdate,
  findUnsyncedLocalTemplates,
  findUnsyncedLocalWorkouts,
  sanitizeDocId,
  sortWorkoutsChronologically,
} from './cloudSync';
import type { Workout, WorkoutTemplate } from '../types/workout';

describe('cloudSync sanitizers & schema boundaries', () => {
  it('sanitizes invalid doc IDs to strictly match blueprint regex', () => {
    const id = sanitizeDocId('bad..id$! with spaces');
    assert.ok(ID_PATTERN.test(id));
    assert.ok(id.length >= 1 && id.length <= 128);

    const emptyFallback = sanitizeDocId('!!!', 'tpl');
    assert.ok(ID_PATTERN.test(emptyFallback));
    assert.ok(emptyFallback.startsWith('tpl_'));
  });

  it('truncates oversized workout names, sets, and normalizes ISO dates', () => {
    const oversizedSets = Array.from({ length: 200 }, (_, i) => ({
      id: `set-${i}`,
      ex: 'Ж'.repeat(150),
      w: 50000,
      r: 0,
    }));
    const workout: Workout = {
      id: 1744000000123.7,
      date: '2026-12-06',
      name: 'Т'.repeat(180),
      sets: oversizedSets,
      vol: 999999999,
      max: 99999,
    };

    const { docId, payload } = buildCloudWorkoutCreate('user_1', workout);
    assert.equal(docId, '1744000000123');
    assert.equal(payload.workoutId, 1744000000123);
    assert.ok(ISO_PATTERN.test(payload.date));
    assert.equal(payload.name.length, MAX_NAME_LEN);
    assert.equal(payload.sets.length, MAX_WORKOUT_SETS);
    assert.equal(payload.sets[0].ex.length, MAX_NAME_LEN);
    assert.equal(payload.sets[0].w, 10000);
    assert.equal(payload.sets[0].r, 1);
  });

  it('builds minimal update payload for workout edits matching affectedKeys allowlist', () => {
    const upd = buildCloudWorkoutUpdate({
      name: 'НОГИ',
      sets: [{ id: 's1', ex: 'ПРИСЕД', w: 100, r: 5 }],
    });
    assert.deepEqual(Object.keys(upd).sort(), ['max', 'name', 'sets', 'vol']);
    assert.equal(upd.vol, 500);
    assert.equal(upd.max, 100);
  });

  it('bounds template exercises and sets per blueprint limits', () => {
    const template: WorkoutTemplate = {
      id: 'tpl_1',
      name: '   ',
      createdAt: '2026-12-06T10:00:00.000Z',
      exercises: Array.from({ length: 70 }, () => ({
        ex: 'ЖИМ',
        sets: Array.from({ length: 40 }, () => ({ w: 60, r: 10 })),
      })),
    };
    const { docId, payload } = buildCloudTemplateCreate('user_1', template);
    assert.equal(docId, 'tpl_1');
    assert.equal(payload.name, 'ШАБЛОН');
    assert.equal(payload.exercises.length, MAX_TEMPLATE_EXERCISES);
    assert.equal(payload.exercises[0].sets.length, MAX_TEMPLATE_SETS);
  });

  it('detects only unsynced local workouts and templates for non-destructive migration', () => {
    const w1: Workout = {
      id: 100,
      date: '2026-12-01T10:00:00.000Z',
      name: 'A',
      sets: [],
      vol: 0,
      max: 0,
    };
    const w2: Workout = {
      id: 200,
      date: '2026-12-02T10:00:00.000Z',
      name: 'B',
      sets: [],
      vol: 0,
      max: 0,
    };
    assert.deepEqual(
      findUnsyncedLocalWorkouts([w1, w2], [w1]).map((w) => w.id),
      [200]
    );

    const t1: WorkoutTemplate = { id: 't1', name: 'T1', exercises: [] };
    const t2: WorkoutTemplate = { id: 't2', name: 'T2', exercises: [] };
    assert.deepEqual(
      findUnsyncedLocalTemplates([t1, t2], [t2]).map((t) => t.id),
      ['t1']
    );

    assert.deepEqual(
      sortWorkoutsChronologically([w2, w1]).map((w) => w.id),
      [100, 200]
    );
  });
});
