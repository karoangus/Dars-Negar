import React, { useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Database,
  FilePlus2,
  Layers,
  Lock,
  Server,
} from 'lucide-react';
import { useRouter } from '../state/RouterContext';

const BRIDGE_SAMPLE_SNIPPET = `<!-- برچسب اختیاری اعلام پشتیبانی از پروتکل در head -->
<meta name="darsnegar-bridge" content="1.0" />

<script>
  // ۱. ارسال رویداد تکمیل آزمون از داخل فایل HTML به هسته درس‌نگار
  function submitScoreToDarsNegar(score, maxScore) {
    window.parent.postMessage({
      protocol: 'darsnegar-bridge',
      version: '1.0',
      type: 'CHALLENGE_COMPLETED',
      payload: {
        score: score,
        maxScore: maxScore,
        correctCount: 18,
        wrongCount: 2,
        unansweredCount: 0,
        durationSeconds: 420
      },
      timestamp: Date.now()
    }, '*');
  }

  // ۲. دریافت تم تاریک/روشن از محیط اصلی درس‌نگار (اختیاری)
  window.addEventListener('message', (event) => {
    const msg = event.data;
    if (msg?.protocol === 'darsnegar-bridge' && msg?.version === '1.0') {
      if (msg.payload?.theme) {
        document.documentElement.dataset.theme = msg.payload.theme;
      }
    }
  });
</script>`;

export const DocsPage: React.FC = () => {
  const { navigate } = useRouter();
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(BRIDGE_SAMPLE_SNIPPET);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-10 px-4 py-10 sm:px-6 lg:px-8">
      {/* Hero */}
      <div className="rounded-3xl border border-slate-200 bg-white p-7 sm:p-10 dark:border-slate-800 dark:bg-slate-900">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800 dark:bg-teal-950 dark:text-teal-300">
          <Layers className="h-3.5 w-3.5" />
          مستندات فنی و راهنمای بهره‌برداری
        </span>
        <h1 className="mt-3 text-2xl font-black text-slate-900 sm:text-3xl dark:text-white">
          معماری زیرساخت و راهنمای افزودن چالش در درس‌نگار (DarsNegar)
        </h1>
        <p className="mt-2 text-sm leading-loose text-slate-600 dark:text-slate-300">
          هسته درس‌نگار به‌گونه‌ای طراحی شده است که طراحان آموزشی و دبیران بتوانند هر درس یا آزمون
          مستقل را در قالب یک فایل <code>.html</code> مجزا طراحی کرده و بدون نیاز به تغییر در کدهای
          اصلی برنامه، مستقیماً به پلتفرم اضافه کنند.
        </p>
      </div>

      {/* Step-by-step Adding New Challenge */}
      <section className="rounded-3xl border border-slate-200 bg-white p-7 space-y-5 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5">
          <FilePlus2 className="h-5 w-5 text-teal-600 dark:text-teal-400" />
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
            راهنمای گام‌به‌گام افزودن چالش HTML جدید
          </h2>
        </div>

        <ol className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-sm">
          {[
            [
              '۱. ورود به پنل مدیریت',
              'از نوار بالای برنامه روی دکمه «پنل مدیریت» کلیک کنید و روی «افزودن چالش جدید» بزنید.',
            ],
            [
              '۲. انتخاب فایل HTML مستقل',
              'فایل .html چالش را بارگذاری کنید. سیستم به‌طور خودکار سلامت ساختار HTML، حجم و تگ‌ها را بررسی می‌کند.',
            ],
            [
              '۳. تکمیل شناسنامه آموزشی',
              'عنوان، نام درس، پایه، رشته، فصل، سطح دشواری، برچسب‌ها، دسته‌بندی و تصویر کاور را تنظیم کنید.',
            ],
            [
              '۴. پیش‌نمایش زنده و انتشار',
              'پیش از ذخیره، در تب «پیش‌نمایش چالش» عملکرد فایل را داخل Sandbox تست کنید و سپس آن را منتشر نمایید.',
            ],
          ].map(([stepTitle, stepDesc]) => (
            <li
              key={stepTitle}
              className="rounded-2xl border border-slate-100 bg-slate-50/80 p-4 dark:border-slate-800 dark:bg-slate-800/40"
            >
              <strong className="block font-extrabold text-slate-900 dark:text-white">
                {stepTitle}
              </strong>
              <span className="mt-1 block text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                {stepDesc}
              </span>
            </li>
          ))}
        </ol>

        <div>
          <button
            type="button"
            onClick={() => navigate('/admin?tab=challenges&action=new')}
            className="rounded-xl bg-teal-700 px-5 py-2.5 text-xs font-bold text-white hover:bg-teal-800 cursor-pointer dark:bg-teal-600"
          >
            رفتن به فرم افزودن چالش جدید ←
          </button>
        </div>
      </section>

      {/* Security & Sandbox Architecture */}
      <section className="rounded-3xl border border-slate-200 bg-white p-7 space-y-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2.5">
          <Lock className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
            امنیت و ایزوله‌سازی محیط اجرا (Iframe Sandbox)
          </h2>
        </div>

        <p className="text-sm leading-loose text-slate-600 dark:text-slate-300">
          تمامی فایل‌های چالش در یک <code>iframe</code> ایزوله با سیاست{' '}
          <code dir="ltr">sandbox="allow-scripts allow-forms allow-modals allow-downloads"</code>{' '}
          اجرا می‌شوند. به دلایل امنیتی، مجوز <code dir="ltr">allow-same-origin</code> به‌هیچ‌وجه
          اعطا نمی‌شود؛ در نتیجه کد جاوااسکریپت درون چالش در یک Origin یکتا و مات اجرا شده و هیچ
          دسترسی مستقیمی به DOM، کوکی‌ها یا پایگاه داده <code>IndexedDB</code> پلتفرم اصلی ندارد.
        </p>
      </section>

      {/* Bridge Protocol v1.0 */}
      <section className="rounded-3xl border border-slate-200 bg-white p-7 space-y-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <Code2 className="h-5 w-5 text-teal-600 dark:text-teal-400" />
            <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
              قرارداد ارتباطی نسخه‌بندی‌شده (darsnegar-bridge v1.0)
            </h2>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? 'کپی شد' : 'کپی نمونه کد'}</span>
          </button>
        </div>

        <p className="text-sm leading-loose text-slate-600 dark:text-slate-300">
          پشتیبانی از این قرارداد <strong>کاملاً اختیاری</strong> است: چالش‌های HTML قدیمی یا مستقل
          بدون هیچ تغییری اجرا می‌شوند؛ اما اگر طراح بخواهد نمره آزمون یا درصد پیشرفت را به هسته
          درس‌نگار ارسال کند، می‌تواند از ساختار زیر استفاده نماید:
        </p>

        <pre
          dir="ltr"
          className="overflow-x-auto rounded-2xl bg-slate-950 p-5 text-left text-xs leading-relaxed text-teal-200"
        >
          <code>{BRIDGE_SAMPLE_SNIPPET}</code>
        </pre>
      </section>

      {/* Storage & Cloud Roadmap */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <Database className="h-5 w-5 text-amber-500" />
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              ذخیره‌سازی محلی و محدودیت نسخه اولیه
            </h3>
          </div>
          <p className="text-xs leading-loose text-slate-600 dark:text-slate-400">
            در نسخه فعلی، اطلاعات چالش‌ها و فایل‌های HTML بارگذاری‌شده توسط مدیر در{' '}
            <code>IndexedDB</code> مرورگر ذخیره می‌شوند. بنابراین تغییرات هر مرورگر مختص همان دستگاه
            است تا زمانی که از طریق قابلیت «خروجی و بازیابی پشتیبان» منتقل شوند.
          </p>
        </div>

        <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-3 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center gap-2">
            <Server className="h-5 w-5 text-teal-600 dark:text-teal-400" />
            <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
              آمادگی برای نسخه آنلاین چندکاربره
            </h3>
          </div>
          <p className="text-xs leading-loose text-slate-600 dark:text-slate-400">
            لایه ذخیره‌سازی با الگوی Repository (`IStorageRepository`) پیاده‌سازی شده است. برای
            تبدیل به سامانه آنلاین سراسری، کافی است آداپتور Backend (مانند REST API / PostgreSQL +
            S3/Supabase Storage) جایگزین `IndexedDBStorageRepository` شود بدون آنکه رابط کاربری تغییر
            کند.
          </p>
        </div>
      </section>
    </div>
  );
};
