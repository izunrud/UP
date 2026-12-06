import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import type { Workout, WorkoutTemplate } from '../types/workout';
import {
  MAX_DISPLAY_NAME_LEN,
  MAX_PHOTO_URL_LEN,
  buildCloudTemplateCreate,
  buildCloudTemplateUpdate,
  buildCloudWorkoutCreate,
  buildCloudWorkoutUpdate,
  sanitizeDocId,
  sanitizeTemplateExercises,
  sanitizeText,
  sanitizeWorkoutSets,
  sortWorkoutsChronologically,
} from '../utils/cloudSync';
import { calcWorkoutMetrics } from '../utils/workoutLogic';

const WORKOUTS_QUERY_LIMIT = 250;
const TEMPLATES_QUERY_LIMIT = 100;
const BATCH_CHUNK_SIZE = 400;

export async function ensureUserProfile(user: User): Promise<void> {
  const uid = user.uid;
  const userPath = `users/${uid}`;
  const userRef = doc(db, 'users', uid);
  const displayName = sanitizeText(user.displayName, MAX_DISPLAY_NAME_LEN, '');
  const photoURL = sanitizeText(user.photoURL, MAX_PHOTO_URL_LEN, '');

  let snap;
  try {
    snap = await getDoc(userRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, userPath);
  }

  if (!snap.exists()) {
    try {
      await setDoc(userRef, {
        uid,
        displayName,
        photoURL,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, userPath);
    }
    return;
  }

  const data = snap.data();
  if (data.displayName !== displayName || data.photoURL !== photoURL) {
    try {
      await updateDoc(userRef, {
        displayName,
        photoURL,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, userPath);
    }
  }
}

export function subscribeUserWorkouts(
  uid: string,
  onData: (workouts: Workout[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/workouts`;
  const q = query(
    collection(db, 'users', uid, 'workouts'),
    where('uid', '==', uid),
    limit(WORKOUTS_QUERY_LIMIT)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const parsed: Workout[] = [];
      for (const docSnap of snapshot.docs) {
        const d = docSnap.data();
        const rawSets = Array.isArray(d.sets) ? d.sets : [];
        const sets = sanitizeWorkoutSets(rawSets);
        const metrics = calcWorkoutMetrics(sets);
        const numericId =
          typeof d.workoutId === 'number' && Number.isFinite(d.workoutId)
            ? d.workoutId
            : Number(docSnap.id) || Date.now();
        parsed.push({
          id: numericId,
          date: typeof d.date === 'string' ? d.date : new Date().toISOString(),
          name: typeof d.name === 'string' ? d.name : 'ТРЕНИРОВКА',
          sets,
          vol: typeof d.vol === 'number' ? d.vol : metrics.vol,
          max: typeof d.max === 'number' ? d.max : metrics.max,
        });
      }
      onData(sortWorkoutsChronologically(parsed));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeUserTemplates(
  uid: string,
  onData: (templates: WorkoutTemplate[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const path = `users/${uid}/templates`;
  const q = query(
    collection(db, 'users', uid, 'templates'),
    where('uid', '==', uid),
    limit(TEMPLATES_QUERY_LIMIT)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const parsed: WorkoutTemplate[] = snapshot.docs.map((docSnap) => {
        const d = docSnap.data();
        const rawExercises = Array.isArray(d.exercises) ? d.exercises : [];
        return {
          id: typeof d.templateId === 'string' ? d.templateId : docSnap.id,
          name: typeof d.name === 'string' ? d.name : 'ШАБЛОН',
          createdAt:
            typeof d.createdAtIso === 'string' ? d.createdAtIso : undefined,
          exercises: sanitizeTemplateExercises(rawExercises),
        };
      });
      parsed.sort((a, b) => (a.createdAt || '').localeCompare(b.createdAt || ''));
      onData(parsed);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function createCloudWorkout(
  uid: string,
  workout: Workout
): Promise<void> {
  const { docId, payload } = buildCloudWorkoutCreate(uid, workout);
  const path = `users/${uid}/workouts/${docId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'workouts', docId), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCloudWorkout(
  uid: string,
  workout: Workout
): Promise<void> {
  const docId = String(Math.trunc(workout.id));
  const path = `users/${uid}/workouts/${docId}`;
  const payload = buildCloudWorkoutUpdate(workout);
  try {
    await updateDoc(doc(db, 'users', uid, 'workouts', docId), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudWorkout(
  uid: string,
  workoutId: number
): Promise<void> {
  const docId = String(Math.trunc(workoutId));
  const path = `users/${uid}/workouts/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'workouts', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearAllCloudWorkouts(
  uid: string,
  workoutIds: number[]
): Promise<void> {
  const path = `users/${uid}/workouts`;
  for (let i = 0; i < workoutIds.length; i += BATCH_CHUNK_SIZE) {
    const chunk = workoutIds.slice(i, i + BATCH_CHUNK_SIZE);
    const batch = writeBatch(db);
    for (const id of chunk) {
      batch.delete(doc(db, 'users', uid, 'workouts', String(Math.trunc(id))));
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  }
}

export async function createCloudTemplate(
  uid: string,
  template: WorkoutTemplate
): Promise<void> {
  const { docId, payload } = buildCloudTemplateCreate(uid, template);
  const path = `users/${uid}/templates/${docId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'templates', docId), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateCloudTemplate(
  uid: string,
  template: WorkoutTemplate
): Promise<void> {
  const docId = sanitizeDocId(template.id, 'tpl');
  const path = `users/${uid}/templates/${docId}`;
  const payload = buildCloudTemplateUpdate(template);
  try {
    await updateDoc(doc(db, 'users', uid, 'templates', docId), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCloudTemplate(
  uid: string,
  templateId: string
): Promise<void> {
  const docId = sanitizeDocId(templateId, 'tpl');
  const path = `users/${uid}/templates/${docId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'templates', docId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function migrateLocalDataToCloud(
  uid: string,
  workouts: Workout[],
  templates: WorkoutTemplate[]
): Promise<number> {
  type Op = {
    path: string;
    ref: ReturnType<typeof doc>;
    data: Record<string, unknown>;
  };
  const ops: Op[] = [];

  for (const w of workouts) {
    const { docId, payload } = buildCloudWorkoutCreate(uid, w);
    ops.push({
      path: `users/${uid}/workouts/${docId}`,
      ref: doc(db, 'users', uid, 'workouts', docId),
      data: {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    });
  }

  for (const t of templates) {
    const { docId, payload } = buildCloudTemplateCreate(uid, t);
    ops.push({
      path: `users/${uid}/templates/${docId}`,
      ref: doc(db, 'users', uid, 'templates', docId),
      data: {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    });
  }

  if (ops.length === 0) return 0;

  for (let i = 0; i < ops.length; i += BATCH_CHUNK_SIZE) {
    const chunk = ops.slice(i, i + BATCH_CHUNK_SIZE);
    const batch = writeBatch(db);
    for (const op of chunk) {
      batch.set(op.ref, op.data);
    }
    try {
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, chunk[0].path);
    }
  }

  return ops.length;
}
