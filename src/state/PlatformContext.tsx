import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type {
  ActivityLogEntry,
  Category,
  CategoryGroup,
  Challenge,
  ChallengeAttemptRecord,
  ChallengeCreateInput,
  ChallengeUpdateInput,
  CoverPreset,
  DarsNegarBackupBundle,
  GuestStudentProfile,
  StorageStats,
} from '../domain/models';
import type { ChallengeCompletedPayload } from '../domain/bridgeProtocol';
import { IndexedDBStorageRepository, type IStorageRepository } from '../storage/storageRepository';
import { PlatformService } from '../services/platformService';

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

interface PlatformContextValue {
  loading: boolean;
  error: string | null;
  challenges: Challenge[];
  publishedChallenges: Challenge[];
  categories: Category[];
  activityLogs: ActivityLogEntry[];
  guestProfile: GuestStudentProfile | null;
  attempts: ChallengeAttemptRecord[];
  storageStats: StorageStats;
  toasts: ToastMessage[];
  showToast: (text: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;
  refreshAll: () => Promise<void>;

  // Challenge operations
  createChallenge: (input: ChallengeCreateInput) => Promise<Challenge>;
  updateChallenge: (id: string, patch: ChallengeUpdateInput) => Promise<Challenge>;
  replaceChallengeHtml: (id: string, fileName: string, content: string) => Promise<Challenge>;
  setChallengePublished: (id: string, published: boolean) => Promise<Challenge>;
  deleteChallenge: (id: string) => Promise<void>;

  // Category operations
  createCategory: (input: {
    name: string;
    group: CategoryGroup;
    description?: string;
    color?: CoverPreset;
  }) => Promise<Category>;
  deleteCategory: (id: string) => Promise<void>;

  // Guest student & history
  updateGuestProfile: (patch: Partial<GuestStudentProfile>) => Promise<void>;
  startChallengeAttempt: (challenge: Challenge) => Promise<ChallengeAttemptRecord>;
  completeChallengeAttempt: (attemptId: string, payload: ChallengeCompletedPayload) => Promise<void>;

  // Backup & Restore
  exportBackup: () => Promise<DarsNegarBackupBundle>;
  restoreBackup: (
    jsonString: string,
    mode: 'merge' | 'replace'
  ) => Promise<{ restoredChallenges: number; restoredCategories: number }>;
  resetDefaultSeeds: () => Promise<void>;
}

const PlatformContext = createContext<PlatformContextValue | null>(null);

const EMPTY_STATS: StorageStats = {
  usedBytes: 0,
  quotaBytes: null,
  challengesBytes: 0,
  totalChallenges: 0,
  publishedChallenges: 0,
  draftChallenges: 0,
  distinctSubjects: 0,
  totalCategories: 0,
};

export const PlatformProvider: React.FC<{
  children: React.ReactNode;
  repository?: IStorageRepository;
}> = ({ children, repository }) => {
  const service = useMemo(
    () => new PlatformService(repository ?? new IndexedDBStorageRepository()),
    [repository]
  );

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLogEntry[]>([]);
  const [guestProfile, setGuestProfile] = useState<GuestStudentProfile | null>(null);
  const [attempts, setAttempts] = useState<ChallengeAttemptRecord[]>([]);
  const [storageStats, setStorageStats] = useState<StorageStats>(EMPTY_STATS);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (text: string, type: ToastMessage['type'] = 'success') => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-3), { id, text, type }]);
      setTimeout(() => {
        dismissToast(id);
      }, 4500);
    },
    [dismissToast]
  );

  const refreshAll = useCallback(async () => {
    const [allChallenges, allCategories, logs, profile, allAttempts, stats] = await Promise.all([
      service.listChallenges(),
      service.listCategories(),
      service.listActivityLogs(40),
      service.getGuestProfile(),
      service.listAttempts(),
      service.computeStorageStats(),
    ]);
    setChallenges(allChallenges);
    setCategories(allCategories);
    setActivityLogs(logs);
    setGuestProfile(profile);
    setAttempts(allAttempts);
    setStorageStats(stats);
  }, [service]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        await service.initialize();
        if (!mounted) return;
        await refreshAll();
        setError(null);
      } catch (err) {
        if (!mounted) return;
        setError(err instanceof Error ? err.message : 'خطا در بارگذاری زیرساخت ذخیره‌سازی');
      } finally {
        if (mounted) setLoading(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [service, refreshAll]);

  const publishedChallenges = useMemo(
    () => challenges.filter((c) => c.published),
    [challenges]
  );

  const createChallenge = useCallback(
    async (input: ChallengeCreateInput) => {
      const created = await service.createChallenge(input);
      await refreshAll();
      showToast(`چالش «${created.title}» با موفقیت ذخیره شد.`);
      return created;
    },
    [service, refreshAll, showToast]
  );

  const updateChallenge = useCallback(
    async (id: string, patch: ChallengeUpdateInput) => {
      const updated = await service.updateChallenge(id, patch);
      await refreshAll();
      showToast(`تغییرات چالش «${updated.title}» ثبت شد.`);
      return updated;
    },
    [service, refreshAll, showToast]
  );

  const replaceChallengeHtml = useCallback(
    async (id: string, fileName: string, content: string) => {
      const updated = await service.replaceChallengeHtml(id, fileName, content);
      await refreshAll();
      showToast(`فایل HTML چالش جایگزین شد (نسخه ${updated.version}).`);
      return updated;
    },
    [service, refreshAll, showToast]
  );

  const setChallengePublished = useCallback(
    async (id: string, published: boolean) => {
      const updated = await service.setChallengePublished(id, published);
      await refreshAll();
      showToast(
        published
          ? `چالش «${updated.title}» منتشر شد و در صفحه اصلی قابل مشاهده است.`
          : `چالش «${updated.title}» به وضعیت پیش‌نویس منتقل شد.`,
        'info'
      );
      return updated;
    },
    [service, refreshAll, showToast]
  );

  const deleteChallenge = useCallback(
    async (id: string) => {
      await service.deleteChallenge(id);
      await refreshAll();
      showToast('چالش انتخاب‌شده به‌صورت کامل حذف شد.', 'info');
    },
    [service, refreshAll, showToast]
  );

  const createCategory = useCallback(
    async (input: {
      name: string;
      group: CategoryGroup;
      description?: string;
      color?: CoverPreset;
    }) => {
      const created = await service.createCategory(input);
      await refreshAll();
      showToast(`دسته‌بندی «${created.name}» اضافه شد.`);
      return created;
    },
    [service, refreshAll, showToast]
  );

  const deleteCategory = useCallback(
    async (id: string) => {
      await service.deleteCategory(id);
      await refreshAll();
      showToast('دسته‌بندی موردنظر حذف شد.', 'info');
    },
    [service, refreshAll, showToast]
  );

  const updateGuestProfile = useCallback(
    async (patch: Partial<GuestStudentProfile>) => {
      await service.updateGuestProfile(patch);
      await refreshAll();
      showToast('اطلاعات پروفایل مهمان به‌روزرسانی شد.');
    },
    [service, refreshAll, showToast]
  );

  const startChallengeAttempt = useCallback(
    async (challenge: Challenge) => {
      const attempt = await service.recordAttemptStart(challenge);
      await refreshAll();
      return attempt;
    },
    [service, refreshAll]
  );

  const completeChallengeAttempt = useCallback(
    async (attemptId: string, payload: ChallengeCompletedPayload) => {
      await service.recordAttemptCompletion(attemptId, payload);
      await refreshAll();
      showToast('نتیجه آزمون در کارنامه مهمان شما ثبت شد!');
    },
    [service, refreshAll, showToast]
  );

  const exportBackup = useCallback(async () => {
    const bundle = await service.exportBackupBundle();
    await refreshAll();
    showToast('فایل پشتیبان آماده دانلود شد.');
    return bundle;
  }, [service, refreshAll, showToast]);

  const restoreBackup = useCallback(
    async (jsonString: string, mode: 'merge' | 'replace') => {
      const res = await service.restoreBackupBundle(jsonString, mode);
      await refreshAll();
      showToast('بازیابی اطلاعات از فایل پشتیبان با موفقیت انجام شد.');
      return res;
    },
    [service, refreshAll, showToast]
  );

  const resetDefaultSeeds = useCallback(async () => {
    await service.resetToDefaultSeeds();
    await refreshAll();
    showToast('داده‌های نمونه اولیه بازیابی شدند.', 'info');
  }, [service, refreshAll, showToast]);

  return (
    <PlatformContext.Provider
      value={{
        loading,
        error,
        challenges,
        publishedChallenges,
        categories,
        activityLogs,
        guestProfile,
        attempts,
        storageStats,
        toasts,
        showToast,
        dismissToast,
        refreshAll,
        createChallenge,
        updateChallenge,
        replaceChallengeHtml,
        setChallengePublished,
        deleteChallenge,
        createCategory,
        deleteCategory,
        updateGuestProfile,
        startChallengeAttempt,
        completeChallengeAttempt,
        exportBackup,
        restoreBackup,
        resetDefaultSeeds,
      }}
    >
      {children}
    </PlatformContext.Provider>
  );
};

export function usePlatform(): PlatformContextValue {
  const ctx = useContext(PlatformContext);
  if (!ctx) throw new Error('usePlatform must be used inside PlatformProvider');
  return ctx;
}
