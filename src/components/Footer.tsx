import React from 'react';
import { Database, Lock, Layers, ArrowUpLeft } from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useRouter } from '../state/RouterContext';
import { usePlatform } from '../state/PlatformContext';
import { toPersianDigits } from '../utils/formatters';

export const Footer: React.FC = () => {
  const { navigate } = useRouter();
  const { storageStats } = usePlatform();

  return (
    <footer className="mt-20 border-t border-slate-200/90 bg-white dark:border-slate-800/90 dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-4">
            <BrandLogo />
            <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 max-w-md">
              درس‌نگار یک زیرساخت ماژولار برای میزبانی، مدیریت و اجرای ایزوله چالش‌های آموزشی مستقل
              است. هر مبحث آموزشی به‌صورت یک ماژول HTML مستقل بارگذاری شده و بدون نیاز به دانلود
              جداگانه در محیط امن اجرا می‌شود.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-slate-500 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 dark:bg-slate-900">
                <Lock className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                ایزوله‌سازی Sandbox فعال
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-2.5 py-1 dark:bg-slate-900">
                <Layers className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                قرارداد Bridge v1.0
              </span>
            </div>
          </div>

          {/* Quick Navigation */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              بخش‌های پلتفرم
            </h3>
            <ul className="space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/')}
                  className="inline-flex items-center gap-1 hover:text-teal-700 dark:hover:text-teal-400 cursor-pointer"
                >
                  <span>داشبورد و بانک چالش‌ها</span>
                  <ArrowUpLeft className="h-3.5 w-3.5" />
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/admin')}
                  className="inline-flex items-center gap-1 hover:text-teal-700 dark:hover:text-teal-400 cursor-pointer"
                >
                  <span>پنل مدیریت و بارگذاری HTML</span>
                  <ArrowUpLeft className="h-3.5 w-3.5" />
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/student')}
                  className="inline-flex items-center gap-1 hover:text-teal-700 dark:hover:text-teal-400 cursor-pointer"
                >
                  <span>فضای دانش‌آموز و کارنامه‌ها</span>
                  <ArrowUpLeft className="h-3.5 w-3.5" />
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/docs')}
                  className="inline-flex items-center gap-1 hover:text-teal-700 dark:hover:text-teal-400 cursor-pointer"
                >
                  <span>مستندات معماری و افزودن درس</span>
                  <ArrowUpLeft className="h-3.5 w-3.5" />
                </button>
              </li>
            </ul>
          </div>

          {/* Storage Architecture Transparency */}
          <div className="md:col-span-4 space-y-3">
            <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
              وضعیت زیرساخت و ذخیره‌سازی
            </h3>
            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 text-xs leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900/70 dark:text-slate-400">
              <div className="mb-2 flex items-center gap-2 font-bold text-slate-800 dark:text-slate-200">
                <Database className="h-4 w-4 text-teal-600 dark:text-teal-400" />
                <span>موتور IndexedDB مرورگر (نسخه محلی قابل توسعه)</span>
              </div>
              <p>
                در نسخه فعلی، چالش‌های بارگذاری‌شده در پایگاه داده مرورگر شما ذخیره می‌شوند و برای
                انتقال بین دستگاه‌ها قابلیت خروجی و بازیابی کامل در پنل مدیریت تعبیه شده است.
              </p>
              <div className="mt-3 flex items-center justify-between border-t border-slate-200/80 pt-2.5 text-[11px] font-semibold dark:border-slate-800">
                <span>چالش‌های منتشرشده: {toPersianDigits(storageStats.publishedChallenges)}</span>
                <span>دسته‌بندی‌ها: {toPersianDigits(storageStats.totalCategories)}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-100 pt-6 text-xs text-slate-500 sm:flex-row dark:border-slate-900 dark:text-slate-500">
          <span>درس‌نگار (DarsNegar) — زیرساخت ماژولار آموزش و ارزشیابی تعاملی</span>
          <span>نسخه هسته ۱٫۰٫۰ · معماری آماده اتصال به سرویس ابری</span>
        </div>
      </div>
    </footer>
  );
};
