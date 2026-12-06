import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from './firebase';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { WorkoutView } from './components/WorkoutView';
import { HistoryView } from './components/HistoryView';
import { ProgressView } from './components/ProgressView';
import { AddExerciseModal } from './components/AddExerciseModal';
import { TemplatesModal } from './components/TemplatesModal';
import { TemplateEditorModal } from './components/TemplateEditorModal';
import { EditWorkoutModal } from './components/EditWorkoutModal';
import { ConfirmModal } from './components/ConfirmModal';
import { AccountModal } from './components/AccountModal';
import { InstallAppBanner } from './components/InstallAppBanner';
import { Toast } from './components/Toast';
import { useKeyboardOpen } from './hooks/useKeyboardOpen';
import { usePwaInstall } from './hooks/usePwaInstall';
import type {
  ActiveTab,
  ConfirmDialogState,
  PeriodType,
  Workout,
  WorkoutSet,
  WorkoutTemplate,
} from './types/workout';
import {
  buildTemplateFromWorkout,
  calcWorkoutMetrics,
  generateId,
  getUniqueExercises,
  loadStoredData,
  saveStoredData,
} from './utils/workoutLogic';
import {
  findUnsyncedLocalTemplates,
  findUnsyncedLocalWorkouts,
} from './utils/cloudSync';
import {
  clearAllCloudWorkouts,
  createCloudTemplate,
  createCloudWorkout,
  deleteCloudTemplate,
  deleteCloudWorkout,
  ensureUserProfile,
  migrateLocalDataToCloud,
  subscribeUserTemplates,
  subscribeUserWorkouts,
  updateCloudTemplate,
  updateCloudWorkout,
} from './services/workoutCloud';

const INITIAL_CONFIRM: ConfirmDialogState = {
  open: false,
  title: '',
  message: '',
  destructive: false,
  onConfirm: null,
};

function vibrateGentle() {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    navigator.vibrate(12);
  }
}

function mapGoogleAuthError(error: unknown): string | null {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  if (
    code === 'auth/popup-closed-by-user' ||
    code === 'auth/cancelled-popup-request'
  ) {
    return null;
  }
  if (code === 'auth/popup-blocked') {
    return 'Браузер заблокировал окно входа. Разрешите всплывающие окна и попробуйте снова.';
  }
  if (code === 'auth/network-request-failed') {
    return 'Нет соединения с сетью. Проверьте интернет и попробуйте снова.';
  }
  if (code === 'auth/unauthorized-domain') {
    return 'Этот домен ещё не добавлен в Firebase Authentication (Authorized domains).';
  }
  return 'Не удалось войти через Google. Попробуйте ещё раз.';
}

export default function App() {
  const initialData = useMemo(() => loadStoredData(), []);
  const pwaInstall = usePwaInstall();
  const keyboardOpen = useKeyboardOpen();

  // Auth & cloud sync state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profileReady, setProfileReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [cloudError, setCloudError] = useState<Error | null>(null);
  const [cloudLoaded, setCloudLoaded] = useState({
    workouts: false,
    templates: false,
  });

  const [activeTab, setActiveTab] = useState<ActiveTab>('workout');
  const [workouts, setWorkouts] = useState<Workout[]>(initialData.workouts);
  const [templates, setTemplates] = useState<WorkoutTemplate[]>(
    initialData.templates
  );

  // Latest state refs for one-time local-to-cloud migration
  const workoutsRef = useRef(workouts);
  const templatesRef = useRef(templates);
  workoutsRef.current = workouts;
  templatesRef.current = templates;
  const migratedUidRef = useRef<string | null>(null);

  // Active workout state
  const [workoutName, setWorkoutName] = useState('');
  const [sets, setSets] = useState<WorkoutSet[]>([]);

  // History & Statistics date navigation state
  const [historyViewDate, setHistoryViewDate] = useState(() => new Date());
  const [statsPeriod, setStatsPeriod] = useState<PeriodType>('week');
  const [statsViewDate, setStatsViewDate] = useState(() => new Date());

  // Modals state
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [templatesModalOpen, setTemplatesModalOpen] = useState(false);
  const [editorModalOpen, setEditorModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<WorkoutTemplate | null>(
    null
  );
  const [editingWorkoutId, setEditingWorkoutId] = useState<number | null>(null);
  const [confirmDialog, setConfirmDialog] =
    useState<ConfirmDialogState>(INITIAL_CONFIRM);

  // Toast state
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback((message: string, duration = 2000) => {
    setToastMessage(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
    }, duration);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Surface fatal Firestore errors to ErrorBoundary
  if (cloudError) {
    throw cloudError;
  }

  const runCloudMutation = useCallback((task: () => Promise<void>) => {
    void task().catch((error) => {
      setCloudError(error instanceof Error ? error : new Error(String(error)));
    });
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      if (!active) return;
      setUser(nextUser);
      setAuthReady(true);
      setCloudLoaded({ workouts: false, templates: false });

      if (!nextUser) {
        setProfileReady(false);
        migratedUidRef.current = null;
        const local = loadStoredData();
        setWorkouts(local.workouts);
        setTemplates(local.templates);
        return;
      }

      setProfileReady(false);
      void ensureUserProfile(nextUser)
        .then(() => {
          if (active) setProfileReady(true);
        })
        .catch((error) => {
          if (active) {
            setCloudError(
              error instanceof Error ? error : new Error(String(error))
            );
          }
        });
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Live Firestore subscriptions gated on authReady, user.uid, and profileReady
  const uid = user?.uid ?? null;
  useEffect(() => {
    if (!authReady || !uid || !profileReady) return;

    const unsubWorkouts = subscribeUserWorkouts(
      uid,
      (cloudWorkouts) => {
        setWorkouts(cloudWorkouts);
        setCloudLoaded((prev) =>
          prev.workouts ? prev : { ...prev, workouts: true }
        );
      },
      (err) => setCloudError(err)
    );

    const unsubTemplates = subscribeUserTemplates(
      uid,
      (cloudTemplates) => {
        setTemplates(cloudTemplates);
        setCloudLoaded((prev) =>
          prev.templates ? prev : { ...prev, templates: true }
        );
      },
      (err) => setCloudError(err)
    );

    return () => {
      unsubWorkouts();
      unsubTemplates();
    };
  }, [authReady, uid, profileReady]);

  // One-time non-destructive migration of local wd_v2 data when signing in
  useEffect(() => {
    if (!uid || !cloudLoaded.workouts || !cloudLoaded.templates) return;
    if (migratedUidRef.current === uid) return;
    migratedUidRef.current = uid;

    const local = loadStoredData();
    if (local.workouts.length === 0 && local.templates.length === 0) return;

    const unsyncedWorkouts = findUnsyncedLocalWorkouts(
      local.workouts,
      workoutsRef.current
    );
    const unsyncedTemplates = findUnsyncedLocalTemplates(
      local.templates,
      templatesRef.current
    );

    if (unsyncedWorkouts.length === 0 && unsyncedTemplates.length === 0) {
      saveStoredData({ workouts: [], templates: [] });
      return;
    }

    void migrateLocalDataToCloud(uid, unsyncedWorkouts, unsyncedTemplates)
      .then((count) => {
        saveStoredData({ workouts: [], templates: [] });
        if (count > 0) {
          showToast('Данные перенесены в аккаунт', 2400);
        }
      })
      .catch((error) => {
        setCloudError(error instanceof Error ? error : new Error(String(error)));
      });
  }, [uid, cloudLoaded.workouts, cloudLoaded.templates, showToast]);

  // Persist workouts & templates to localStorage only when signed out
  const persistLocal = useCallback(
    (nextWorkouts: Workout[], nextTemplates: WorkoutTemplate[]) => {
      const ok = saveStoredData({
        workouts: nextWorkouts,
        templates: nextTemplates,
      });
      if (!ok) {
        showToast('Не удалось сохранить данные');
      }
    },
    [showToast]
  );

  // Google Auth handlers
  const handleSignInGoogle = useCallback(async () => {
    setAuthError(null);
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      setAccountModalOpen(false);
      showToast('Вход через Google выполнен');
    } catch (error) {
      const message = mapGoogleAuthError(error);
      if (message) setAuthError(message);
    } finally {
      setAuthBusy(false);
    }
  }, [showToast]);

  const handleSignOut = useCallback(async () => {
    setAuthBusy(true);
    try {
      await signOut(auth);
      setAccountModalOpen(false);
      showToast('Вы вышли из аккаунта');
    } catch {
      showToast('Не удалось выйти из аккаунта');
    } finally {
      setAuthBusy(false);
    }
  }, [showToast]);

  const allExercises = useMemo(
    () => getUniqueExercises(workouts, templates),
    [workouts, templates]
  );

  const editingWorkout = useMemo(
    () =>
      editingWorkoutId !== null
        ? workouts.find((w) => w.id === editingWorkoutId) ?? null
        : null,
    [workouts, editingWorkoutId]
  );

  const openConfirm = useCallback(
    (
      title: string,
      message: string,
      onConfirm: () => void,
      options?: { destructive?: boolean; confirmLabel?: string }
    ) => {
      setConfirmDialog({
        open: true,
        title,
        message,
        destructive: options?.destructive ?? true,
        confirmLabel: options?.confirmLabel ?? 'Удалить',
        onConfirm,
      });
    },
    []
  );

  const closeConfirm = useCallback(() => {
    setConfirmDialog(INITIAL_CONFIRM);
  }, []);

  const handleConfirmOk = useCallback(() => {
    const fn = confirmDialog.onConfirm;
    setConfirmDialog(INITIAL_CONFIRM);
    if (fn) fn();
  }, [confirmDialog]);

  // Tab switch
  const handleSelectTab = useCallback((tab: ActiveTab) => {
    vibrateGentle();
    setActiveTab(tab);
    if (tab === 'history') {
      setHistoryViewDate(new Date());
    } else if (tab === 'progress') {
      setStatsPeriod('week');
      setStatsViewDate(new Date());
    }
  }, []);

  // Workout actions
  const handleAddExercise = useCallback(
    (ex: string, w: number, r: number, count: number) => {
      vibrateGentle();
      const added: WorkoutSet[] = Array.from({ length: count }, () => ({
        id: generateId(),
        ex,
        w,
        r,
      }));
      setSets((prev) => [...prev, ...added]);
      showToast('Упражнение добавлено', 1400);
    },
    [showToast]
  );

  const handleSaveExerciseEdit = useCallback(
    (
      originalName: string,
      rawNewName: string,
      updatedSets: { id: string; w: number; r: number }[]
    ): boolean => {
      const cleaned = rawNewName.trim().toUpperCase();
      if (cleaned.length < 2) {
        showToast('Название упражнения слишком короткое');
        return false;
      }
      const updatesMap = new Map(updatedSets.map((u) => [u.id, u]));
      setSets((prev) =>
        prev.map((s) => {
          if (s.ex !== originalName) return s;
          const upd = updatesMap.get(s.id);
          return {
            ...s,
            ex: cleaned,
            w: upd ? upd.w : s.w,
            r: upd ? upd.r : s.r,
          };
        })
      );
      showToast('Изменения сохранены', 1400);
      return true;
    },
    [showToast]
  );

  const handleRemoveSet = useCallback(
    (setId: string) => {
      vibrateGentle();
      setSets((prev) => prev.filter((s) => s.id !== setId));
      showToast('Подход удалён', 1200);
    },
    [showToast]
  );

  const handleRemoveExercise = useCallback(
    (exerciseName: string) => {
      openConfirm(
        'Удалить упражнение?',
        `Упражнение «${exerciseName}» и все его подходы будут удалены из текущей тренировки.`,
        () => {
          vibrateGentle();
          setSets((prev) => prev.filter((s) => s.ex !== exerciseName));
          showToast('Упражнение удалено', 1400);
        },
        { destructive: true, confirmLabel: 'Удалить' }
      );
    },
    [openConfirm, showToast]
  );

  const handleAddSetToExercise = useCallback((exerciseName: string) => {
    vibrateGentle();
    setSets((prev) => {
      const matching = prev.filter((s) => s.ex === exerciseName);
      const last = matching[matching.length - 1];
      return [
        ...prev,
        {
          id: generateId(),
          ex: exerciseName,
          w: last ? last.w : 20,
          r: last ? last.r : 10,
        },
      ];
    });
  }, []);

  const handleSaveWorkout = useCallback(() => {
    if (sets.length === 0) {
      showToast('Добавьте хотя бы один подход');
      return;
    }
    vibrateGentle();
    const { vol, max } = calcWorkoutMetrics(sets);
    const cleanedName = workoutName.trim().toUpperCase();
    const newWorkout: Workout = {
      id: Date.now(),
      date: new Date().toISOString(),
      name: cleanedName.length >= 2 ? cleanedName : 'ТРЕНИРОВКА',
      sets: sets.map((s) => ({ ...s })),
      vol,
      max,
    };
    const nextWorkouts = [...workouts, newWorkout];
    setWorkouts(nextWorkouts);
    if (uid && profileReady) {
      runCloudMutation(() => createCloudWorkout(uid, newWorkout));
    } else {
      persistLocal(nextWorkouts, templates);
    }
    setSets([]);
    setWorkoutName('');
    showToast('Тренировка сохранена');
  }, [
    sets,
    workoutName,
    workouts,
    templates,
    uid,
    profileReady,
    runCloudMutation,
    persistLocal,
    showToast,
  ]);

  // Templates actions
  const handleApplyTemplate = useCallback(
    (templateId: string) => {
      const tmpl = templates.find((t) => t.id === templateId);
      if (!tmpl) return;
      vibrateGentle();
      setWorkoutName(tmpl.name);
      const loadedSets: WorkoutSet[] = [];
      for (const ex of tmpl.exercises) {
        for (const s of ex.sets) {
          loadedSets.push({ id: generateId(), ex: ex.ex, w: s.w, r: s.r });
        }
      }
      setSets(loadedSets);
      setTemplatesModalOpen(false);
      showToast('Шаблон загружен', 1400);
    },
    [templates, showToast]
  );

  const handleOpenTemplateEditor = useCallback(
    (templateId?: string) => {
      setTemplatesModalOpen(false);
      if (templateId) {
        const found = templates.find((t) => t.id === templateId) ?? null;
        setEditingTemplate(found);
      } else {
        setEditingTemplate(null);
      }
      setEditorModalOpen(true);
    },
    [templates]
  );

  const handleCloseTemplateEditor = useCallback(() => {
    setEditorModalOpen(false);
    setEditingTemplate(null);
    setTemplatesModalOpen(true);
  }, []);

  const handleSaveTemplate = useCallback(
    (draft: WorkoutTemplate) => {
      const existingIdx = templates.findIndex((t) => t.id === draft.id);
      let nextTemplates: WorkoutTemplate[];
      let savedTemplate: WorkoutTemplate;
      const isUpdate = existingIdx !== -1;

      if (isUpdate) {
        savedTemplate = draft;
        nextTemplates = templates.map((t, i) => (i === existingIdx ? draft : t));
      } else {
        const finalName = templates.some((t) => t.name === draft.name)
          ? `${draft.name} (КОПИЯ)`
          : draft.name;
        savedTemplate = { ...draft, name: finalName };
        nextTemplates = [...templates, savedTemplate];
      }

      setTemplates(nextTemplates);
      if (uid && profileReady) {
        runCloudMutation(() =>
          isUpdate
            ? updateCloudTemplate(uid, savedTemplate)
            : createCloudTemplate(uid, savedTemplate)
        );
      } else {
        persistLocal(workouts, nextTemplates);
      }
      setEditorModalOpen(false);
      setEditingTemplate(null);
      setTemplatesModalOpen(true);
      showToast('Шаблон сохранён');
    },
    [
      templates,
      workouts,
      uid,
      profileReady,
      runCloudMutation,
      persistLocal,
      showToast,
    ]
  );

  const handleDeleteTemplate = useCallback(
    (templateId: string) => {
      openConfirm(
        'Удалить шаблон?',
        'Это действие нельзя отменить.',
        () => {
          const nextTemplates = templates.filter((t) => t.id !== templateId);
          setTemplates(nextTemplates);
          if (uid && profileReady) {
            runCloudMutation(() => deleteCloudTemplate(uid, templateId));
          } else {
            persistLocal(workouts, nextTemplates);
          }
          showToast('Шаблон удалён');
        },
        { destructive: true, confirmLabel: 'Удалить' }
      );
    },
    [
      openConfirm,
      templates,
      workouts,
      uid,
      profileReady,
      runCloudMutation,
      persistLocal,
      showToast,
    ]
  );

  const handleCreateTemplateFromWorkout = useCallback(
    (workout: Workout) => {
      vibrateGentle();
      const created = buildTemplateFromWorkout(workout, templates);
      const nextTemplates = [...templates, created];
      setTemplates(nextTemplates);
      if (uid && profileReady) {
        runCloudMutation(() => createCloudTemplate(uid, created));
      } else {
        persistLocal(workouts, nextTemplates);
      }
      showToast('Шаблон сохранён');
    },
    [
      templates,
      workouts,
      uid,
      profileReady,
      runCloudMutation,
      persistLocal,
      showToast,
    ]
  );

  // History actions
  const handlePrevHistoryMonth = useCallback(() => {
    setHistoryViewDate((prev) => {
      const next = new Date(prev);
      next.setMonth(next.getMonth() - 1);
      return next;
    });
  }, []);

  const handleNextHistoryMonth = useCallback(() => {
    setHistoryViewDate((prev) => {
      const next = new Date(prev);
      next.setMonth(next.getMonth() + 1);
      return next;
    });
  }, []);

  const handleSaveWorkoutEdit = useCallback(
    (
      workoutId: number,
      newName: string,
      updatedSet?: { id: string; w: number; r: number }
    ) => {
      let updatedWorkout: Workout | null = null;
      const nextWorkouts = workouts.map((w) => {
        if (w.id !== workoutId) return w;
        const nextSets = updatedSet
          ? w.sets.map((s) =>
              s.id === updatedSet.id
                ? { ...s, w: updatedSet.w, r: updatedSet.r }
                : s
            )
          : w.sets;
        const { vol, max } = calcWorkoutMetrics(nextSets);
        updatedWorkout = { ...w, name: newName, sets: nextSets, vol, max };
        return updatedWorkout;
      });
      setWorkouts(nextWorkouts);
      if (uid && profileReady && updatedWorkout) {
        const target = updatedWorkout;
        runCloudMutation(() => updateCloudWorkout(uid, target));
      } else {
        persistLocal(nextWorkouts, templates);
      }
      setEditingWorkoutId(null);
      showToast('Изменения сохранены');
    },
    [
      workouts,
      templates,
      uid,
      profileReady,
      runCloudMutation,
      persistLocal,
      showToast,
    ]
  );

  const handleRequestDeleteSetFromWorkout = useCallback(
    (workoutId: number, setId: string) => {
      openConfirm(
        'Удалить подход?',
        'Подход будет удалён из этой тренировки.',
        () => {
          let updatedWorkout: Workout | null = null;
          const nextWorkouts = workouts.map((w) => {
            if (w.id !== workoutId) return w;
            const nextSets = w.sets.filter((s) => s.id !== setId);
            const { vol, max } = calcWorkoutMetrics(nextSets);
            updatedWorkout = { ...w, sets: nextSets, vol, max };
            return updatedWorkout;
          });
          setWorkouts(nextWorkouts);
          if (uid && profileReady && updatedWorkout) {
            const target = updatedWorkout;
            runCloudMutation(() => updateCloudWorkout(uid, target));
          } else {
            persistLocal(nextWorkouts, templates);
          }
          showToast('Подход удалён', 1200);
        },
        { destructive: true, confirmLabel: 'Удалить' }
      );
    },
    [
      openConfirm,
      workouts,
      templates,
      uid,
      profileReady,
      runCloudMutation,
      persistLocal,
      showToast,
    ]
  );

  const handleDeleteWorkout = useCallback(
    (workoutId: number) => {
      openConfirm(
        'Удалить тренировку?',
        'Это действие нельзя отменить. Продолжить?',
        () => {
          const nextWorkouts = workouts.filter((w) => w.id !== workoutId);
          setWorkouts(nextWorkouts);
          if (uid && profileReady) {
            runCloudMutation(() => deleteCloudWorkout(uid, workoutId));
          } else {
            persistLocal(nextWorkouts, templates);
          }
          showToast('Тренировка удалена');
        },
        { destructive: true, confirmLabel: 'Удалить' }
      );
    },
    [
      openConfirm,
      workouts,
      templates,
      uid,
      profileReady,
      runCloudMutation,
      persistLocal,
      showToast,
    ]
  );

  const handleClearAllHistory = useCallback(() => {
    if (workouts.length === 0) return;
    const idsToDelete = workouts.map((w) => w.id);
    openConfirm(
      'Очистить историю?',
      'Все сохранённые тренировки будут безвозвратно удалены. Продолжить?',
      () => {
        setWorkouts([]);
        if (uid && profileReady) {
          runCloudMutation(() => clearAllCloudWorkouts(uid, idsToDelete));
        } else {
          persistLocal([], templates);
        }
        showToast('История очищена');
      },
      { destructive: true, confirmLabel: 'Очистить' }
    );
  }, [
    workouts,
    openConfirm,
    templates,
    uid,
    profileReady,
    runCloudMutation,
    persistLocal,
    showToast,
  ]);

  return (
    <div className="min-h-dvh bg-[#090A0C] text-[#F4F5F7]">
      <Header
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        user={user}
        authReady={authReady}
        onOpenAccount={() => {
          setAuthError(null);
          setAccountModalOpen(true);
        }}
      />

      <main className="mx-auto w-full max-w-5xl px-4 pt-5 sm:px-6 lg:px-8 lg:pt-8">
        {pwaInstall.showBanner && (
          <InstallAppBanner
            canPromptInstall={pwaInstall.canPromptInstall}
            isIosSafari={pwaInstall.isIosSafari}
            onInstall={() => {
              void pwaInstall.promptInstall();
            }}
            onDismiss={pwaInstall.dismissBanner}
          />
        )}

        {activeTab === 'workout' && (
          <WorkoutView
            workoutName={workoutName}
            sets={sets}
            keyboardOpen={keyboardOpen}
            onWorkoutNameChange={setWorkoutName}
            onOpenTemplates={() => setTemplatesModalOpen(true)}
            onOpenAddModal={() => {
              if (workoutName.trim().length < 2) {
                showToast('Введите название тренировки');
                return;
              }
              setAddModalOpen(true);
            }}
            onSaveWorkout={handleSaveWorkout}
            onSaveExerciseEdit={handleSaveExerciseEdit}
            onRemoveExercise={handleRemoveExercise}
            onRemoveSet={handleRemoveSet}
            onAddSetToExercise={handleAddSetToExercise}
          />
        )}

        {activeTab === 'history' && (
          <HistoryView
            workouts={workouts}
            viewDate={historyViewDate}
            onPrevMonth={handlePrevHistoryMonth}
            onNextMonth={handleNextHistoryMonth}
            onEditWorkout={(id) => setEditingWorkoutId(id)}
            onCreateTemplateFromWorkout={handleCreateTemplateFromWorkout}
            onDeleteWorkout={handleDeleteWorkout}
            onClearAllHistory={handleClearAllHistory}
          />
        )}

        {activeTab === 'progress' && (
          <ProgressView
            workouts={workouts}
            period={statsPeriod}
            viewDate={statsViewDate}
            onChangePeriod={setStatsPeriod}
            onChangeViewDate={setStatsViewDate}
          />
        )}
      </main>

      <BottomNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        keyboardOpen={keyboardOpen}
      />

      {/* Modals */}
      <AccountModal
        open={accountModalOpen}
        user={user}
        authBusy={authBusy}
        authError={authError}
        workoutsCount={workouts.length}
        templatesCount={templates.length}
        canShowInstallUi={pwaInstall.canShowInstallUi}
        canPromptInstall={pwaInstall.canPromptInstall}
        isIosSafari={pwaInstall.isIosSafari}
        onInstallApp={() => {
          void pwaInstall.promptInstall();
        }}
        onClose={() => setAccountModalOpen(false)}
        onSignInGoogle={() => void handleSignInGoogle()}
        onSignOut={() => void handleSignOut()}
      />

      <AddExerciseModal
        open={addModalOpen}
        allExercises={allExercises}
        onClose={() => setAddModalOpen(false)}
        onAdd={handleAddExercise}
      />

      <TemplatesModal
        open={templatesModalOpen}
        templates={templates}
        onClose={() => setTemplatesModalOpen(false)}
        onApply={handleApplyTemplate}
        onEdit={(id) => handleOpenTemplateEditor(id)}
        onDelete={handleDeleteTemplate}
        onCreateNew={() => handleOpenTemplateEditor()}
      />

      <TemplateEditorModal
        open={editorModalOpen}
        template={editingTemplate}
        allExercises={allExercises}
        onClose={handleCloseTemplateEditor}
        onSave={handleSaveTemplate}
        onNotify={(msg) => showToast(msg)}
        onRequestConfirm={(title, message, onConfirm) =>
          openConfirm(title, message, onConfirm, {
            destructive: true,
            confirmLabel: 'Удалить',
          })
        }
      />

      <EditWorkoutModal
        workout={editingWorkout}
        onClose={() => setEditingWorkoutId(null)}
        onSave={handleSaveWorkoutEdit}
        onRequestDeleteSet={handleRequestDeleteSetFromWorkout}
        onNotify={(msg) => showToast(msg)}
      />

      <ConfirmModal
        dialog={confirmDialog}
        onCancel={closeConfirm}
        onConfirm={handleConfirmOk}
      />

      <Toast message={toastMessage} />
    </div>
  );
}
