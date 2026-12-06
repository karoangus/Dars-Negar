import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  Clock,
  Filter,
  FolderKanban,
  Layers,
  Play,
  PlusCircle,
  RotateCcw,
  Search,
  Sparkles,
  UserCheck,
} from 'lucide-react';
import { usePlatform } from '../state/PlatformContext';
import { useRouter } from '../state/RouterContext';
import { ChallengeCard } from '../components/ChallengeCard';
import type { Challenge, DifficultyLevel } from '../domain/models';
import { formatPersianDate, toPersianDigits } from '../utils/formatters';

type SortOption = 'newest' | 'oldest' | 'questions' | 'alphabetical';

export const HomePage: React.FC = () => {
  const { publishedChallenges, categories } = usePlatform();
  const { navigate } = useRouter();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>('all');
  const [selectedGrade, setSelectedGrade] = useState<string>('all');
  const [selectedField, setSelectedField] = useState<string>('all');
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [chapterQuery, setChapterQuery] = useState<string>('');
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyLevel | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  // Dynamic filter options extracted from existing challenges
  const filterOptions = useMemo(() => {
    const grades = Array.from(
      new Set(publishedChallenges.map((c) => c.grade.trim()).filter(Boolean))
    );
    const fields = Array.from(
      new Set(publishedChallenges.map((c) => c.field.trim()).filter(Boolean))
    );
    const subjects = Array.from(
      new Set(publishedChallenges.map((c) => c.subject.trim()).filter(Boolean))
    );
    return { grades, fields, subjects };
  }, [publishedChallenges]);

  const totalQuestionsCount = useMemo(
    () => publishedChallenges.reduce((acc, c) => acc + (c.questionCount ?? 0), 0),
    [publishedChallenges]
  );

  // Category challenge counts
  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const cat of categories) {
      map[cat.id] = publishedChallenges.filter((c) => c.categoryIds.includes(cat.id)).length;
    }
    return map;
  }, [categories, publishedChallenges]);

  // Filtered & sorted challenges
  const filteredChallenges = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const chQ = chapterQuery.trim().toLowerCase();

    const list = publishedChallenges.filter((ch) => {
      if (selectedCategoryId !== 'all' && !ch.categoryIds.includes(selectedCategoryId)) {
        return false;
      }
      if (selectedGrade !== 'all' && ch.grade !== selectedGrade) {
        return false;
      }
      if (selectedField !== 'all' && ch.field !== selectedField) {
        return false;
      }
      if (selectedSubject !== 'all' && ch.subject !== selectedSubject) {
        return false;
      }
      if (selectedDifficulty !== 'all' && ch.difficulty !== selectedDifficulty) {
        return false;
      }
      if (chQ && !ch.chapter.toLowerCase().includes(chQ)) {
        return false;
      }
      if (q) {
        const haystack = [
          ch.title,
          ch.subject,
          ch.grade,
          ch.field,
          ch.chapter,
          ch.description,
          ...ch.tags,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'newest') {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (sortBy === 'oldest') {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      if (sortBy === 'questions') {
        return (b.questionCount ?? 0) - (a.questionCount ?? 0);
      }
      return a.title.localeCompare(b.title, 'fa');
    });
  }, [
    publishedChallenges,
    searchQuery,
    selectedCategoryId,
    selectedGrade,
    selectedField,
    selectedSubject,
    chapterQuery,
    selectedDifficulty,
    sortBy,
  ]);

  const latestChallenges = useMemo(
    () =>
      [...publishedChallenges]
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        .slice(0, 3),
    [publishedChallenges]
  );

  const recommendedChallenges = useMemo(() => {
    const featured = publishedChallenges.filter((c) => c.featured);
    return (featured.length > 0 ? featured : publishedChallenges).slice(0, 3);
  }, [publishedChallenges]);

  const hasActiveFilter =
    searchQuery.trim() !== '' ||
    selectedCategoryId !== 'all' ||
    selectedGrade !== 'all' ||
    selectedField !== 'all' ||
    selectedSubject !== 'all' ||
    chapterQuery.trim() !== '' ||
    selectedDifficulty !== 'all' ||
    sortBy !== 'newest';

  const resetFilters = () => {
    setSearchQuery('');
    setSelectedCategoryId('all');
    setSelectedGrade('all');
    setSelectedField('all');
    setSelectedSubject('all');
    setChapterQuery('');
    setSelectedDifficulty('all');
    setSortBy('newest');
  };

  const handleStartChallenge = (challenge: Challenge) => {
    navigate(`/challenge/${encodeURIComponent(challenge.slug)}`);
  };

  return (
    <div className="space-y-14 pb-8">
      {/* 1. Hero & Platform Introduction + Live Counters (#2, #8, #9) */}
      <section className="relative overflow-hidden border-b border-slate-200/80 bg-gradient-to-b from-teal-950 via-slate-900 to-slate-950 text-white dark:border-slate-800">
        {/* Decorative subtle grid */}
        <div
          className="pointer-events-none absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'radial-gradient(circle at 80% 20%, rgba(45, 212, 191, 0.35), transparent 45%), radial-gradient(circle at 15% 80%, rgba(245, 158, 11, 0.22), transparent 40%)',
          }}
        />

        <div className="relative mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 lg:py-20">
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-teal-400/30 bg-teal-400/10 px-3.5 py-1.5 text-xs font-bold text-teal-200">
                <Layers className="h-3.5 w-3.5 text-amber-400" />
                <span>نسل نوین میزبانی ماژولار درس‌ها و چالش‌های تعاملی</span>
              </div>

              <h1 className="text-3xl font-black leading-tight sm:text-4xl lg:text-5xl">
                مرکز یکپارچه اجرای چالش‌های آموزشی{' '}
                <span className="bg-gradient-to-l from-teal-300 to-amber-300 bg-clip-text text-transparent">
                  درس‌نگار
                </span>
              </h1>

              <p className="max-w-2xl text-base leading-loose text-slate-300 sm:text-lg">
                در درس‌نگار (DarsNegar)، هر مبحث درسی یا آزمون تعاملی در قالب یک ماژول مستقل بدون
                نیاز به دانلود یا نصب جانبی، مستقیماً درون محیط امن و ایزوله مرورگر اجرا می‌شود.
                چالش دلخواه خود را انتخاب کنید و بلافاصله وارد فرآیند یادگیری و سنجش شوید.
              </p>

              {/* Quick Hero Search (#3) */}
              <div className="max-w-xl pt-1">
                <div className="relative flex items-center">
                  <Search className="pointer-events-none absolute right-4 h-5 w-5 text-slate-400" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="جست‌وجوی سریع عنوان چالش، نام درس، پایه یا برچسب..."
                    aria-label="جست‌وجوی چالش‌ها"
                    className="w-full rounded-2xl border border-white/15 bg-white/10 py-3.5 pr-12 pl-28 text-sm text-white placeholder-slate-400 backdrop-blur-md transition focus:border-teal-400 focus:bg-white/15 focus:outline-none"
                  />
                  <a
                    href="#challenges-catalog"
                    className="absolute left-2 rounded-xl bg-teal-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-teal-400"
                  >
                    مشاهده نتایج
                  </a>
                </div>
              </div>
            </div>

            {/* Platform Live Metrics (#8 & #9) */}
            <div className="lg:col-span-5">
              <div className="grid grid-cols-2 gap-3.5 sm:gap-4">
                <div className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm">
                  <span className="text-xs font-medium text-slate-400">تعداد کل چالش‌های موجود</span>
                  <div
                    data-testid="stat-total-challenges"
                    className="mt-2 text-3xl font-black text-teal-300 sm:text-4xl"
                  >
                    {toPersianDigits(publishedChallenges.length)}
                  </div>
                  <span className="mt-1 block text-xs text-slate-400">آماده اجرای مستقیم</span>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm">
                  <span className="text-xs font-medium text-slate-400">تعداد دسته‌بندی‌ها</span>
                  <div
                    data-testid="stat-total-categories"
                    className="mt-2 text-3xl font-black text-amber-300 sm:text-4xl"
                  >
                    {toPersianDigits(categories.length)}
                  </div>
                  <span className="mt-1 block text-xs text-slate-400">ساختار کاملاً توسعه‌پذیر</span>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm">
                  <span className="text-xs font-medium text-slate-400">دروس پوشش‌داده‌شده</span>
                  <div className="mt-2 text-3xl font-black text-white sm:text-4xl">
                    {toPersianDigits(filterOptions.subjects.length)}
                  </div>
                  <span className="mt-1 block text-xs text-slate-400">در پایه‌ها و رشته‌های مختلف</span>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm">
                  <span className="text-xs font-medium text-slate-400">پرسش‌های ثبت‌شده</span>
                  <div className="mt-2 text-3xl font-black text-emerald-300 sm:text-4xl">
                    {toPersianDigits(totalQuestionsCount)}+
                  </div>
                  <span className="mt-1 block text-xs text-slate-400">در بانک آزمون چالش‌ها</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-7xl space-y-16 px-4 sm:px-6 lg:px-8">
        {/* 2. Quick Access Bar (#10 بخش دسترسی سریع) */}
        <section aria-labelledby="quick-access-heading">
          <div className="mb-4 flex items-center justify-between">
            <h2
              id="quick-access-heading"
              className="text-base font-extrabold text-slate-900 dark:text-white"
            >
              دسترسی سریع
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
            <button
              type="button"
              onClick={() => {
                if (latestChallenges[0]) {
                  handleStartChallenge(latestChallenges[0]);
                }
              }}
              disabled={latestChallenges.length === 0}
              className="group flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 text-right transition hover:border-teal-500 hover:shadow-md cursor-pointer disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 group-hover:bg-teal-600 group-hover:text-white transition-colors dark:bg-teal-950/70 dark:text-teal-300">
                <Play className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  اجرای آخرین چالش
                </div>
                <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                  {latestChallenges[0]?.title ?? 'چالشی موجود نیست'}
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigate('/admin?tab=challenges&action=new')}
              className="group flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 text-right transition hover:border-teal-500 hover:shadow-md cursor-pointer dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 group-hover:bg-amber-500 group-hover:text-slate-950 transition-colors dark:bg-amber-950/60 dark:text-amber-300">
                <PlusCircle className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  افزودن چالش HTML جدید
                </div>
                <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                  بارگذاری بدون دست‌زدن به کد
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigate('/student')}
              className="group flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 text-right transition hover:border-teal-500 hover:shadow-md cursor-pointer dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 group-hover:bg-indigo-600 group-hover:text-white transition-colors dark:bg-indigo-950/60 dark:text-indigo-300">
                <UserCheck className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  پروفایل مهمان و سوابق
                </div>
                <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                  مشاهده تاریخچه آزمون‌ها و نشان‌ها
                </div>
              </div>
            </button>

            <button
              type="button"
              onClick={() => navigate('/docs')}
              className="group flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 text-right transition hover:border-teal-500 hover:shadow-md cursor-pointer dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 group-hover:bg-emerald-600 group-hover:text-white transition-colors dark:bg-emerald-950/60 dark:text-emerald-300">
                <BookOpen className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-slate-900 dark:text-white">
                  راهنمای معماری و توسعه
                </div>
                <div className="truncate text-xs text-slate-500 dark:text-slate-400">
                  استاندارد ساخت فایل‌های HTML
                </div>
              </div>
            </button>
          </div>
        </section>

        {/* 3. Extensible Course Categories (#4 دسته‌بندی دروس) */}
        <section aria-labelledby="categories-heading">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2
                id="categories-heading"
                className="flex items-center gap-2 text-xl font-extrabold text-slate-900 dark:text-white"
              >
                <FolderKanban className="h-5 w-5 text-teal-600 dark:text-teal-400" />
                <span>دسته‌بندی مقاطع و رشته‌ها</span>
              </h2>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                انتخاب هر دسته‌بندی فهرست چالش‌ها را فیلتر می‌کند. دسته‌بندی‌های جدید از پنل مدیریت
                قابل افزودن هستند.
              </p>
            </div>

            <button
              type="button"
              onClick={() => navigate('/admin?tab=categories')}
              className="text-xs font-bold text-teal-700 hover:underline cursor-pointer dark:text-teal-400"
            >
              مدیریت دسته‌بندی‌ها ←
            </button>
          </div>

          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={() => setSelectedCategoryId('all')}
              className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-bold transition cursor-pointer ${
                selectedCategoryId === 'all'
                  ? 'border-teal-600 bg-teal-700 text-white shadow-xs dark:bg-teal-600'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-teal-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
              }`}
            >
              <span>همه دسته‌بندی‌ها</span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs ${
                  selectedCategoryId === 'all'
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                }`}
              >
                {toPersianDigits(publishedChallenges.length)}
              </span>
            </button>

            {categories.map((cat) => {
              const active = selectedCategoryId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategoryId(active ? 'all' : cat.id)}
                  className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition cursor-pointer ${
                    active
                      ? 'border-teal-600 bg-teal-700 text-white shadow-xs dark:bg-teal-600'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-teal-400 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200'
                  }`}
                >
                  <span>{cat.name}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-xs ${
                      active
                        ? 'bg-white/20 text-white'
                        : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {toPersianDigits(categoryCounts[cat.id] ?? 0)}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* 4. Filter Bar & Main Challenges Grid (#3, #4, #5) */}
        <section id="challenges-catalog" aria-labelledby="catalog-heading" className="space-y-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2
                id="catalog-heading"
                className="text-xl font-extrabold text-slate-900 dark:text-white"
              >
                بانک چالش‌های آموزشی
              </h2>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                نمایش {toPersianDigits(filteredChallenges.length)} چالش از مجموع{' '}
                {toPersianDigits(publishedChallenges.length)} چالش منتشرشده
              </p>
            </div>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>پاک‌سازی فیلترها</span>
              </button>
            )}
          </div>

          {/* Multi-dimensional filter panel */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs sm:p-5 dark:border-slate-800 dark:bg-slate-900/80">
            <div className="mb-3 flex items-center gap-2 text-xs font-bold text-slate-500 dark:text-slate-400">
              <Filter className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
              <span>فیلتر دقیق بر اساس مشخصات آموزشی</span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  پایه تحصیلی
                </label>
                <select
                  value={selectedGrade}
                  onChange={(e) => setSelectedGrade(e.target.value)}
                  aria-label="فیلتر پایه تحصیلی"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="all">همه پایه‌ها</option>
                  {filterOptions.grades.map((g) => (
                    <option key={g} value={g}>
                      {g}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  رشته تحصیلی
                </label>
                <select
                  value={selectedField}
                  onChange={(e) => setSelectedField(e.target.value)}
                  aria-label="فیلتر رشته"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="all">همه رشته‌ها</option>
                  {filterOptions.fields.map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  نام درس
                </label>
                <select
                  value={selectedSubject}
                  onChange={(e) => setSelectedSubject(e.target.value)}
                  aria-label="فیلتر نام درس"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="all">همه دروس</option>
                  {filterOptions.subjects.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  فصل یا شماره درس
                </label>
                <input
                  type="text"
                  value={chapterQuery}
                  onChange={(e) => setChapterQuery(e.target.value)}
                  placeholder="مثلاً درس ششم..."
                  aria-label="فیلتر فصل یا مبحث"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 placeholder-slate-400 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  سطح دشواری
                </label>
                <select
                  value={selectedDifficulty}
                  onChange={(e) =>
                    setSelectedDifficulty(e.target.value as DifficultyLevel | 'all')
                  }
                  aria-label="فیلتر سطح دشواری"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="all">همه سطوح</option>
                  <option value="easy">آسان</option>
                  <option value="medium">متوسط</option>
                  <option value="hard">چالش‌برانگیز</option>
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  مرتب‌سازی
                </label>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  aria-label="مرتب‌سازی چالش‌ها"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                >
                  <option value="newest">جدیدترین چالش‌ها</option>
                  <option value="oldest">قدیمی‌ترین چالش‌ها</option>
                  <option value="questions">بیشترین تعداد سؤال</option>
                  <option value="alphabetical">مرتب‌سازی الفبایی</option>
                </select>
              </div>
            </div>
          </div>

          {/* Challenge Cards Grid */}
          {filteredChallenges.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center dark:border-slate-800 dark:bg-slate-900/50">
              <Search className="mb-3 h-10 w-10 text-slate-400" />
              <h3 className="text-base font-extrabold text-slate-800 dark:text-slate-100">
                چالشی مطابق با فیلترهای انتخابی یافت نشد
              </h3>
              <p className="mt-1 max-w-md text-sm text-slate-500 dark:text-slate-400">
                عبارت جست‌وجو یا فیلترهای پایه و درس را تغییر دهید و یا از طریق پنل مدیریت، چالش
                HTML جدیدی بارگذاری کنید.
              </p>
              <div className="mt-5 flex items-center gap-3">
                <button
                  type="button"
                  onClick={resetFilters}
                  className="rounded-xl bg-teal-700 px-4 py-2 text-sm font-bold text-white hover:bg-teal-800 cursor-pointer"
                >
                  نمایش همه چالش‌ها
                </button>
                <button
                  type="button"
                  onClick={() => navigate('/admin?tab=challenges&action=new')}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  افزودن چالش جدید
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {filteredChallenges.map((challenge) => (
                <ChallengeCard
                  key={challenge.id}
                  challenge={challenge}
                  onStart={handleStartChallenge}
                />
              ))}
            </div>
          )}
        </section>

        {/* 5. Recommended Challenges Section (#7 بخش چالش‌های پیشنهادی) */}
        {recommendedChallenges.length > 0 && (
          <section
            aria-labelledby="recommended-heading"
            className="rounded-3xl border border-teal-200/70 bg-gradient-to-br from-teal-50/80 via-white to-amber-50/50 p-6 sm:p-8 dark:border-teal-900/50 dark:from-slate-900 dark:via-slate-900 dark:to-teal-950/30"
          >
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 dark:text-teal-400">
                  <Sparkles className="h-4 w-4 text-amber-500" />
                  انتخاب سردبیر آموزشی
                </span>
                <h2
                  id="recommended-heading"
                  className="mt-1 text-xl font-extrabold text-slate-900 dark:text-white"
                >
                  چالش‌های پیشنهادی برای شروع
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              {recommendedChallenges.map((ch) => (
                <div
                  key={ch.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-950/80"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-bold text-teal-700 dark:text-teal-400">
                        {ch.subject} · {ch.chapter}
                      </span>
                      <span>{ch.grade}</span>
                    </div>
                    <h3 className="mt-2 text-base font-extrabold text-slate-900 dark:text-white">
                      {ch.title}
                    </h3>
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                      {ch.description}
                    </p>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 dark:border-slate-800/80">
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {ch.questionCount
                        ? `${toPersianDigits(ch.questionCount)} پرسش`
                        : 'تعاملی'}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleStartChallenge(ch)}
                      className="inline-flex items-center gap-1.5 text-xs font-extrabold text-teal-700 hover:text-teal-800 cursor-pointer dark:text-teal-400"
                    >
                      <span>شروع چالش</span>
                      <ArrowLeft className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* 6. Latest Added Challenges (#6 نمایش آخرین چالش‌های اضافه‌شده) */}
        {latestChallenges.length > 0 && (
          <section aria-labelledby="latest-heading">
            <div className="mb-5 flex items-center gap-2">
              <Clock className="h-5 w-5 text-teal-600 dark:text-teal-400" />
              <h2
                id="latest-heading"
                className="text-xl font-extrabold text-slate-900 dark:text-white"
              >
                آخرین چالش‌های اضافه‌شده
              </h2>
            </div>

            <div className="divide-y divide-slate-200/80 overflow-hidden rounded-2xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
              {latestChallenges.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col justify-between gap-4 p-4 transition hover:bg-slate-50 sm:flex-row sm:items-center sm:px-6 dark:hover:bg-slate-800/50"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded-md bg-teal-50 px-2 py-0.5 font-bold text-teal-700 dark:bg-teal-950 dark:text-teal-300">
                        {item.subject}
                      </span>
                      <span className="text-slate-500 dark:text-slate-400">
                        {item.grade} · رشته {item.field} · {item.chapter}
                      </span>
                      <span className="text-slate-400">•</span>
                      <span className="text-slate-500 dark:text-slate-400">
                        افزوده‌شده در {formatPersianDate(item.createdAt)}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 sm:text-base dark:text-white">
                      {item.title}
                    </h3>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleStartChallenge(item)}
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-teal-600/30 bg-teal-50/70 px-4 py-2 text-xs font-extrabold text-teal-800 transition hover:bg-teal-700 hover:text-white cursor-pointer dark:border-teal-500/40 dark:bg-teal-950/60 dark:text-teal-200 dark:hover:bg-teal-600"
                  >
                    <span>شروع چالش</span>
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
