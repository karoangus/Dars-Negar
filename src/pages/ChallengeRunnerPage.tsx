import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  Info,
  Lock,
  Maximize2,
  Minimize2,
  Moon,
  Radio,
  RefreshCw,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import { usePlatform } from '../state/PlatformContext';
import { useRouter } from '../state/RouterContext';
import { useTheme } from '../state/ThemeContext';
import { SandboxedChallengeViewer } from '../components/SandboxedChallengeViewer';
import { ConfirmModal } from '../components/ConfirmModal';
import type {
  ChallengeCompletedPayload,
  ChallengeProgressPayload,
} from '../domain/bridgeProtocol';
import { getDifficultyLabel, toPersianDigits } from '../utils/formatters';

interface ChallengeRunnerPageProps {
  slug: string;
  isAdminPreview?: boolean;
}

export const ChallengeRunnerPage: React.FC<ChallengeRunnerPageProps> = ({
  slug,
  isAdminPreview = false,
}) => {
  const {
    challenges,
    guestProfile,
    startChallengeAttempt,
    completeChallengeAttempt,
  } = usePlatform();
  const { navigate, setNavigationGuard } = useRouter();
  const { theme, toggleTheme } = useTheme();

  const containerRef = useRef<HTMLDivElement | null>(null);
  const attemptIdRef = useRef<string | null>(null);

  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showInfoPanel, setShowInfoPanel] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [bridgeConnected, setBridgeConnected] = useState(false);
  const [progress, setProgress] = useState<ChallengeProgressPayload | null>(null);
  const [completedResult, setCompletedResult] = useState<ChallengeCompletedPayload | null>(null);
  const [exitGuardEnabled, setExitGuardEnabled] = useState(true);

  const [pendingExitCallback, setPendingExitCallback] = useState<(() => void) | null>(null);
  const [confirmRestartOpen, setConfirmRestartOpen] = useState(false);

  const challenge = useMemo(() => {
    const decoded = decodeURIComponent(slug);
    return (
      challenges.find((c) => c.slug === decoded) ??
      challenges.find((c) => c.id === decoded) ??
      null
    );
  }, [challenges, slug]);

  // Record attempt start when challenge mounts
  useEffect(() => {
    if (!challenge) return;
    if (!challenge.published && !isAdminPreview) return;

    let cancelled = false;
    setBridgeConnected(false);
    setProgress(null);
    setCompletedResult(null);

    startChallengeAttempt(challenge)
      .then((attempt) => {
        if (!cancelled) {
          attemptIdRef.current = attempt.id;
        }
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [challenge?.id, isAdminPreview, startChallengeAttempt]);

  // Accidental exit protection: browser beforeunload + internal router guard
  useEffect(() => {
    if (!challenge || (!challenge.published && !isAdminPreview)) {
      setNavigationGuard(null);
      return;
    }

    const shouldProtect = exitGuardEnabled && !completedResult;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (!shouldProtect) return;
      e.preventDefault();
      e.returnValue = '';
    };

    if (shouldProtect) {
      window.addEventListener('beforeunload', handleBeforeUnload);
      setNavigationGuard((_nextPath, proceed) => {
        setPendingExitCallback(() => proceed);
        return false;
      });
    } else {
      setNavigationGuard(null);
    }

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload);
      setNavigationGuard(null);
    };
  }, [challenge, isAdminPreview, exitGuardEnabled, completedResult, setNavigationGuard]);

  // Sync Escape key & native fullscreen state
  useEffect(() => {
    const onFsChange = () => {
      if (!document.fullscreenElement && isFullscreen) {
        // Keep immersive state only if triggered via CSS fallback; Escape handles exit below
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    document.addEventListener('fullscreenchange', onFsChange);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('fullscreenchange', onFsChange);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isFullscreen]);

  const toggleFullscreen = async () => {
    if (!isFullscreen) {
      setIsFullscreen(true);
      try {
        if (containerRef.current?.requestFullscreen) {
          await containerRef.current.requestFullscreen();
        }
      } catch {
        // CSS fixed fullscreen fallback is already active via `isFullscreen === true`
      }
    } else {
      setIsFullscreen(false);
      try {
        if (document.fullscreenElement) {
          await document.exitFullscreen();
        }
      } catch {
        // Ignore
      }
    }
  };

  const handleBridgeCompleted = useCallback(
    (res: ChallengeCompletedPayload) => {
      setCompletedResult(res);
      if (attemptIdRef.current) {
        completeChallengeAttempt(attemptIdRef.current, res).catch(() => {});
      }
    },
    [completeChallengeAttempt]
  );

  const handleBackClick = () => {
    navigate(isAdminPreview ? '/admin?tab=challenges' : '/');
  };

  if (!challenge) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="rounded-3xl border border-slate-200 bg-white p-10 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <h1 className="text-2xl font-black text-slate-900 dark:text-white">
            چالش موردنظر یافت نشد
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            ممکن است نشانی واردشده تغییر کرده یا چالش از سامانه حذف شده باشد.
          </p>
          <button
            type="button"
            onClick={() => navigate('/', { bypassGuard: true })}
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-800 cursor-pointer"
          >
            <ArrowRight className="h-4 w-4" />
            <span>بازگشت به صفحه اصلی</span>
          </button>
        </div>
      </div>
    );
  }

  if (!challenge.published && !isAdminPreview) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <div className="rounded-3xl border border-amber-200 bg-amber-50/70 p-10 dark:border-amber-900/60 dark:bg-amber-950/30">
          <h1 className="text-xl font-black text-amber-950 dark:text-amber-100">
            این چالش در وضعیت پیش‌نویس قرار دارد
          </h1>
          <p className="mt-2 text-sm text-amber-800 dark:text-amber-300">
            چالش «{challenge.title}» هنوز برای عموم کاربران منتشر نشده است. مدیر سامانه می‌تواند از
            طریق پنل مدیریت آن را پیش‌نمایش یا منتشر کند.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/', { bypassGuard: true })}
              className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white cursor-pointer dark:bg-teal-600"
            >
              بازگشت به صفحه اصلی
            </button>
            <button
              type="button"
              onClick={() =>
                navigate(`/challenge/${encodeURIComponent(challenge.slug)}?preview=1`, {
                  bypassGuard: true,
                })
              }
              className="rounded-xl border border-amber-400 px-4 py-2.5 text-sm font-bold text-amber-900 cursor-pointer dark:text-amber-200"
            >
              پیش‌نمایش مدیر
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={
        isFullscreen
          ? 'fixed inset-0 z-50 flex flex-col bg-slate-950'
          : 'flex min-h-[calc(100vh-69px)] flex-col bg-slate-100 dark:bg-slate-950'
      }
    >
      {/* Runner Top Control Bar */}
      <div className="border-b border-slate-200 bg-white px-3 py-2.5 shadow-2xs sm:px-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2.5">
          {/* Right side: Back button + Challenge Title & Brief Info */}
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3.5">
            <button
              type="button"
              onClick={handleBackClick}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 transition hover:bg-slate-100 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
            >
              <ArrowRight className="h-4 w-4" />
              <span>{isAdminPreview ? 'بازگشت به پنل مدیریت' : 'صفحه اصلی'}</span>
            </button>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-sm font-extrabold text-slate-900 sm:text-base dark:text-white">
                  {challenge.title}
                </h1>
                {isAdminPreview && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                    <Eye className="h-3 w-3" />
                    پیش‌نمایش مدیر
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                <span>{challenge.subject}</span>
                <span>•</span>
                <span>{challenge.grade}</span>
                <span className="hidden sm:inline">•</span>
                <span className="hidden sm:inline">رشته {challenge.field}</span>
                <span>•</span>
                <span>{challenge.chapter}</span>
                <span className="hidden md:inline">•</span>
                <span className="hidden md:inline">
                  سطح {getDifficultyLabel(challenge.difficulty)}
                </span>
              </div>
            </div>
          </div>

          {/* Left side: Status Indicators & Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2">
            {/* Live Bridge / Sandbox Status */}
            <span
              title={
                bridgeConnected
                  ? 'ارتباط دوطرفه امن از طریق پروتکل darsnegar-bridge v1.0 برقرار است'
                  : 'چالش در محیط کاملاً ایزوله Sandbox بدون نیاز به پروتکل خارجی اجرا می‌شود'
              }
              className={`hidden xl:inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1.5 text-[11px] font-semibold ${
                bridgeConnected
                  ? 'border-teal-200 bg-teal-50 text-teal-800 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-300'
                  : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              {bridgeConnected ? (
                <>
                  <Radio className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                  <span>
                    Bridge v1.0 فعال
                    {progress ? ` (${toPersianDigits(progress.percent)}٪)` : ''}
                  </span>
                </>
              ) : (
                <>
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>محیط ایزوله Sandbox</span>
                </>
              )}
            </span>

            {completedResult && (
              <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-100 px-2.5 py-1.5 text-xs font-extrabold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                <CheckCircle2 className="h-3.5 w-3.5" />
                نمره ثبت‌شده: {toPersianDigits(completedResult.score)} از{' '}
                {toPersianDigits(completedResult.maxScore)}
              </span>
            )}

            {/* Accidental Exit Guard Toggle */}
            <button
              type="button"
              onClick={() => setExitGuardEnabled((v) => !v)}
              title={
                exitGuardEnabled
                  ? 'قفل جلوگیری از خروج ناخواسته فعال است'
                  : 'قفل خروج غیرفعال است'
              }
              className={`hidden sm:inline-flex items-center gap-1 rounded-xl border px-2.5 py-2 text-xs font-semibold cursor-pointer ${
                exitGuardEnabled
                  ? 'border-teal-200 bg-teal-50/70 text-teal-800 dark:border-teal-800 dark:bg-teal-950/50 dark:text-teal-300'
                  : 'border-slate-200 bg-white text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'
              }`}
            >
              <Lock className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">محافظ خروج</span>
            </button>

            <button
              type="button"
              onClick={() => setShowInfoPanel((v) => !v)}
              aria-label="مشخصات چالش"
              title="اطلاعات چالش"
              className={`rounded-xl border p-2 transition cursor-pointer ${
                showInfoPanel
                  ? 'border-teal-500 bg-teal-50 text-teal-700 dark:bg-teal-950 dark:text-teal-300'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
              }`}
            >
              <Info className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setConfirmRestartOpen(true)}
              aria-label="شروع مجدد چالش"
              title="شروع مجدد چالش"
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-100 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            >
              <RefreshCw className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="تغییر تم"
              title="تغییر حالت نمایش"
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 transition hover:bg-slate-100 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-amber-300"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-bold text-white transition hover:bg-slate-800 cursor-pointer dark:bg-teal-600 dark:hover:bg-teal-500"
            >
              {isFullscreen ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">خروج از تمام‌صفحه</span>
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">تمام‌صفحه</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Collapsible Brief Info Drawer */}
        {showInfoPanel && (
          <div className="mx-auto mt-2.5 max-w-[1600px] animate-fade-up rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-3xl space-y-1">
                <p className="font-bold text-slate-900 dark:text-white">درباره این چالش:</p>
                <p className="leading-relaxed">{challenge.description}</p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {challenge.tags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-lg bg-white px-2.5 py-1 font-medium text-slate-700 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-300 dark:ring-slate-800"
                  >
                    #{tag}
                  </span>
                ))}
                <span className="rounded-lg bg-teal-50 px-2.5 py-1 font-bold text-teal-800 dark:bg-teal-950 dark:text-teal-300">
                  نسخه {toPersianDigits(challenge.version)}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Main Dedicated Isolated Execution Viewport */}
      <div className="flex flex-1 flex-col p-0 sm:p-3">
        <div className="mx-auto flex w-full max-w-[1600px] flex-1 overflow-hidden sm:rounded-2xl sm:border sm:border-slate-200/90 sm:shadow-sm dark:sm:border-slate-800">
          <SandboxedChallengeViewer
            challengeId={challenge.id}
            title={challenge.title}
            fileName={challenge.htmlFile.fileName}
            htmlContent={challenge.htmlFile.content}
            studentName={guestProfile?.displayName}
            reloadNonce={reloadNonce}
            className="min-h-[calc(100vh-135px)] w-full flex-1"
            onBridgeConnected={() => setBridgeConnected(true)}
            onProgress={(p) => setProgress(p)}
            onCompleted={handleBridgeCompleted}
            onRequestExit={() => {
              navigate('/', { bypassGuard: true });
            }}
          />
        </div>
      </div>

      {/* Exit Confirmation Modal */}
      <ConfirmModal
        open={Boolean(pendingExitCallback)}
        title="خروج از محیط اجرای چالش؟"
        description="چالش در حال اجرا است. در صورت خروج پیش از تکمیل یا ذخیره کارنامه، وضعیت فعلی داخل این صفحه بسته خواهد شد."
        confirmLabel="بله، خارج شو"
        cancelLabel="ادامه چالش"
        variant="primary"
        onConfirm={() => {
          const fn = pendingExitCallback;
          setPendingExitCallback(null);
          fn?.();
        }}
        onCancel={() => setPendingExitCallback(null)}
      />

      {/* Restart Confirmation Modal */}
      <ConfirmModal
        open={confirmRestartOpen}
        title="راه‌اندازی مجدد چالش؟"
        description="با بارگذاری مجدد، پاسخ‌های ثبت‌شده فعلی در محیط چالش از ابتدا بازنشانی می‌شوند."
        confirmLabel="شروع از ابتدا"
        cancelLabel="انصراف"
        variant="danger"
        onConfirm={() => {
          setConfirmRestartOpen(false);
          setProgress(null);
          setCompletedResult(null);
          setReloadNonce((n) => n + 1);
        }}
        onCancel={() => setConfirmRestartOpen(false)}
      />
    </div>
  );
};
