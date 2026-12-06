import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BarChart2,
  CheckCircle2,
  Clock,
  Play,
  Sparkles,
  Trophy,
  UserCircle2,
} from 'lucide-react';
import { usePlatform } from '../state/PlatformContext';
import { useRouter } from '../state/RouterContext';
import { formatPersianDateTime, toPersianDigits } from '../utils/formatters';

export const StudentSpacePage: React.FC = () => {
  const { guestProfile, attempts, challenges, updateGuestProfile } = usePlatform();
  const { navigate } = useRouter();

  const [displayName, setDisplayName] = useState('');
  const [grade, setGrade] = useState('');
  const [field, setField] = useState('');
  const [schoolName, setSchoolName] = useState('');

  useEffect(() => {
    if (guestProfile) {
      setDisplayName(guestProfile.displayName);
      setGrade(guestProfile.grade);
      setField(guestProfile.field);
      setSchoolName(guestProfile.schoolName ?? '');
    }
  }, [guestProfile]);

  const completedAttempts = useMemo(
    () => attempts.filter((a) => a.completedViaBridge && a.score !== undefined),
    [attempts]
  );

  const avgPercent = useMemo(() => {
    if (completedAttempts.length === 0) return null;
    const sum = completedAttempts.reduce((acc, a) => {
      const max = a.maxScore || 20;
      return acc + ((a.score ?? 0) / max) * 100;
    }, 0);
    return Math.round(sum / completedAttempts.length);
  }, [completedAttempts]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateGuestProfile({
      displayName,
      grade,
      field,
      schoolName,
    });
  };

  return (
    <div className="mx-auto max-w-7xl space-y-10 px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300">
              <UserCircle2 className="h-8 w-8" />
            </div>
            <div>
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                حالت کاربری مهمان (ذخیره‌سازی در مرورگر)
              </span>
              <h1 className="mt-1 text-2xl font-black text-slate-900 dark:text-white">
                {guestProfile?.displayName ?? 'دانش‌آموز مهمان'}
              </h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {guestProfile?.grade} · رشته {guestProfile?.field}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <div className="rounded-2xl bg-slate-50 px-4 py-3 text-center dark:bg-slate-800">
              <div className="text-xl font-black text-teal-700 dark:text-teal-400">
                {toPersianDigits(attempts.length)}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">ورود به چالش</div>
            </div>
            <div className="rounded-2xl bg-slate-50 px-4 py-3 text-center dark:bg-slate-800">
              <div className="text-xl font-black text-emerald-600 dark:text-emerald-400">
                {toPersianDigits(completedAttempts.length)}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">کارنامه ثبت‌شده</div>
            </div>
            <div className="rounded-2xl bg-slate-50 px-4 py-3 text-center dark:bg-slate-800">
              <div className="text-xl font-black text-amber-600 dark:text-amber-400">
                {avgPercent !== null ? `${toPersianDigits(avgPercent)}٪` : '—'}
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">میانگین عملکرد</div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        {/* Guest Profile Settings & Badges */}
        <div className="lg:col-span-5 space-y-6">
          <form
            onSubmit={handleSaveProfile}
            className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 dark:border-slate-800 dark:bg-slate-900"
          >
            <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
              مشخصات پروفایل مهمان
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              این مشخصات به چالش‌هایی که از پروتکل Bridge v1.0 پشتیبانی می‌کنند ارسال شده و برای
              نسخه آینده حساب‌های کاربری آنلاین آماده شده است.
            </p>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                نام نمایشی
              </label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  پایه تحصیلی
                </label>
                <input
                  type="text"
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                  رشته
                </label>
                <input
                  type="text"
                  value={field}
                  onChange={(e) => setField(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-300">
                نام مدرسه (اختیاری)
              </label>
              <input
                type="text"
                value={schoolName}
                onChange={(e) => setSchoolName(e.target.value)}
                placeholder="مثلاً دبیرستان نمونه"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-xl bg-teal-700 py-2.5 text-sm font-bold text-white hover:bg-teal-800 cursor-pointer dark:bg-teal-600"
            >
              ذخیره مشخصات مهمان
            </button>
          </form>

          {/* Badges & Future Capabilities */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5 text-amber-500" />
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                نشان‌ها و دستاوردهای کسب‌شده
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {(guestProfile?.badges ?? []).map((b) => (
                <span
                  key={b}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-200"
                >
                  <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                  {b}
                </span>
              ))}
            </div>

            <div className="rounded-xl bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-600 dark:bg-slate-800/60 dark:text-slate-400">
              <div className="mb-1 flex items-center gap-1.5 font-bold text-slate-800 dark:text-slate-200">
                <Trophy className="h-3.5 w-3.5 text-teal-600" />
                <span>آماده توسعه برای نسخه چندکاربره آنلاین:</span>
              </div>
              لایه داده پروفایل برای اتصال آینده به احراز هویت دانش‌آموزی، جدول رتبه‌بندی سراسری و
              تحلیل هوشمند پیشرفت تحصیلی طراحی شده است.
            </div>
          </div>
        </div>

        {/* Challenge & Exam History */}
        <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <BarChart2 className="h-5 w-5 text-teal-600 dark:text-teal-400" />
              <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                سوابق چالش‌ها و تاریخچه آزمون‌ها
              </h2>
            </div>
          </div>

          {attempts.length === 0 ? (
            <div className="py-14 text-center">
              <Clock className="mx-auto mb-3 h-9 w-9 text-slate-400" />
              <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                هنوز وارد هیچ چالشی نشده‌اید
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                از صفحه اصلی یک چالش را انتخاب کنید تا سوابق فعالیت شما در این بخش ثبت شود.
              </p>
              <button
                type="button"
                onClick={() => navigate('/')}
                className="mt-4 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white hover:bg-teal-800 cursor-pointer"
              >
                مشاهده بانک چالش‌ها
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {attempts.slice(0, 15).map((att) => {
                const targetChallenge = challenges.find((c) => c.id === att.challengeId);
                return (
                  <div
                    key={att.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-4 sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-800/40"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <span className="font-bold text-teal-700 dark:text-teal-400">
                          {att.subject}
                        </span>
                        <span>•</span>
                        <span>{formatPersianDateTime(att.startedAt)}</span>
                      </div>
                      <div className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                        {att.challengeTitle}
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      {att.completedViaBridge && att.score !== undefined ? (
                        <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-100 px-3 py-1.5 text-xs font-extrabold text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          نمره: {toPersianDigits(att.score)} از {toPersianDigits(att.maxScore ?? 20)}
                        </span>
                      ) : (
                        <span className="rounded-xl bg-slate-200/70 px-3 py-1 text-xs font-medium text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                          مشاهده‌شده / مستقل
                        </span>
                      )}

                      {targetChallenge && targetChallenge.published && (
                        <button
                          type="button"
                          onClick={() =>
                            navigate(`/challenge/${encodeURIComponent(targetChallenge.slug)}`)
                          }
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                        >
                          <Play className="h-3 w-3" />
                          <span>اجرا</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
