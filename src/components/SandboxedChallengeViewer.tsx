import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertOctagon, RefreshCw, ShieldAlert } from 'lucide-react';
import {
  CHALLENGE_IFRAME_SANDBOX,
  createHostMessage,
  parseCompletedPayload,
  validateInboundBridgeEvent,
  type ChallengeCompletedPayload,
  type ChallengeProgressPayload,
} from '../domain/bridgeProtocol';
import { validateHtmlChallenge } from '../services/htmlValidator';
import { useTheme } from '../state/ThemeContext';

interface SandboxedChallengeViewerProps {
  challengeId: string;
  title: string;
  fileName: string;
  htmlContent: string;
  studentName?: string;
  reloadNonce?: number;
  className?: string;
  onBridgeConnected?: () => void;
  onProgress?: (progress: ChallengeProgressPayload) => void;
  onCompleted?: (result: ChallengeCompletedPayload) => void;
  onRequestExit?: () => void;
}

export const SandboxedChallengeViewer: React.FC<SandboxedChallengeViewerProps> = ({
  challengeId,
  title,
  fileName,
  htmlContent,
  studentName,
  reloadNonce = 0,
  className = 'h-full w-full',
  onBridgeConnected,
  onProgress,
  onCompleted,
  onRequestExit,
}) => {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const { theme } = useTheme();
  const [loaded, setLoaded] = useState(false);
  const [runtimeError, setRuntimeError] = useState<string | null>(null);
  const [internalReload, setInternalReload] = useState(0);

  const validation = useMemo(
    () => validateHtmlChallenge(fileName, htmlContent),
    [fileName, htmlContent]
  );

  const postToIframe = useCallback(
    (type: 'HOST_INIT' | 'HOST_THEME_CHANGE') => {
      const win = iframeRef.current?.contentWindow;
      if (!win) return;
      try {
        const msg = createHostMessage(type, {
          challengeId,
          theme,
          studentName,
        });
        win.postMessage(msg, '*');
      } catch {
        // Ignore postMessage failure if frame is detached
      }
    },
    [challengeId, theme, studentName]
  );

  useEffect(() => {
    setLoaded(false);
    setRuntimeError(null);
  }, [challengeId, reloadNonce, internalReload]);

  useEffect(() => {
    if (loaded) {
      postToIframe('HOST_THEME_CHANGE');
    }
  }, [theme, loaded, postToIframe]);

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const validated = validateInboundBridgeEvent(event, iframeRef.current?.contentWindow);
      if (!validated) return;

      switch (validated.type) {
        case 'CHALLENGE_READY':
          onBridgeConnected?.();
          postToIframe('HOST_INIT');
          break;
        case 'CHALLENGE_PROGRESS': {
          const answered = Number(validated.payload.answered ?? 0);
          const total = Number(validated.payload.total ?? 0);
          const percent = Number(validated.payload.percent ?? 0);
          if (Number.isFinite(percent)) {
            onProgress?.({
              answered: Number.isFinite(answered) ? answered : 0,
              total: Number.isFinite(total) ? total : 0,
              percent: Math.max(0, Math.min(100, percent)),
            });
          }
          break;
        }
        case 'CHALLENGE_COMPLETED': {
          const parsed = parseCompletedPayload(validated.payload);
          if (parsed) {
            onCompleted?.(parsed);
          }
          break;
        }
        case 'CHALLENGE_ERROR': {
          const message =
            typeof validated.payload.message === 'string'
              ? validated.payload.message
              : 'خطای داخلی از سوی چالش گزارش شد.';
          setRuntimeError(message);
          break;
        }
        case 'REQUEST_EXIT':
          onRequestExit?.();
          break;
      }
    };

    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, [onBridgeConnected, onProgress, onCompleted, onRequestExit, postToIframe]);

  if (!validation.isValid) {
    return (
      <div
        data-testid="corrupted-html-fallback"
        className="flex h-full min-h-[420px] w-full flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50/70 p-8 text-center dark:border-rose-900/60 dark:bg-rose-950/30"
      >
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-100 text-rose-600 dark:bg-rose-900/60 dark:text-rose-300">
          <AlertOctagon className="h-7 w-7" />
        </div>
        <h3 className="text-lg font-extrabold text-rose-950 dark:text-rose-100">
          خطا در ساختار فایل HTML چالش
        </h3>
        <p className="mt-2 max-w-md text-sm text-rose-800 dark:text-rose-300">
          سیستم اعتبارسنجی درس‌نگار تشخیص داد که این فایل HTML آسیب‌دیده یا نامعتبر است و برای حفظ
          پایداری محیط اصلی از اجرای آن جلوگیری شد:
        </p>
        <ul className="mt-4 space-y-1.5 rounded-xl bg-white/80 px-5 py-3 text-right text-xs font-medium text-rose-700 dark:bg-slate-900/80 dark:text-rose-300">
          {validation.errors.map((err, i) => (
            <li key={i}>• {err}</li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div className={`relative flex flex-col overflow-hidden bg-white ${className}`}>
      {runtimeError && (
        <div className="flex items-center justify-between gap-3 border-b border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-900 dark:border-amber-800 dark:bg-amber-950 dark:text-amber-200">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 shrink-0" />
            <span>گزارش خطا در اجرای چالش: {runtimeError}</span>
          </div>
          <button
            type="button"
            onClick={() => setInternalReload((n) => n + 1)}
            className="inline-flex items-center gap-1 rounded-lg bg-amber-200/70 px-2.5 py-1 hover:bg-amber-300 cursor-pointer dark:bg-amber-900"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            راه‌اندازی مجدد
          </button>
        </div>
      )}

      {!loaded && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-slate-50/90 dark:bg-slate-950/90">
          <div className="h-9 w-9 animate-spin rounded-full border-3 border-slate-300 border-t-teal-600 dark:border-slate-700 dark:border-t-teal-400" />
          <span className="text-xs font-semibold text-slate-600 dark:text-slate-400">
            در حال آماده‌سازی محیط ایزوله چالش...
          </span>
        </div>
      )}

      <iframe
        key={`${challengeId}-${reloadNonce}-${internalReload}`}
        ref={iframeRef}
        title={title}
        srcDoc={htmlContent}
        sandbox={CHALLENGE_IFRAME_SANDBOX}
        referrerPolicy="no-referrer"
        onLoad={() => {
          setLoaded(true);
          postToIframe('HOST_INIT');
        }}
        className="h-full w-full flex-1 border-0 bg-white"
      />
    </div>
  );
};
