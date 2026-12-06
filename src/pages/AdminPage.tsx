import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArchiveRestore,
  BarChart3,
  CheckCircle2,
  Download,
  Edit3,
  Eye,
  FileCode2,
  FileUp,
  FolderPlus,
  HardDrive,
  Layers,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { usePlatform } from '../state/PlatformContext';
import { useRouter } from '../state/RouterContext';
import { ChallengeFormModal } from '../components/ChallengeFormModal';
import { ConfirmModal } from '../components/ConfirmModal';
import { STARTER_TEMPLATE_HTML } from '../data/seedData';
import type { CategoryGroup, Challenge } from '../domain/models';
import {
  formatBytes,
  formatPersianDateTime,
  getDifficultyLabel,
  toPersianDigits,
} from '../utils/formatters';

type AdminTab = 'overview' | 'challenges' | 'categories' | 'backup';
type AdminSort = 'updated' | 'created' | 'title' | 'version';

export const AdminPage: React.FC = () => {
  const {
    challenges,
    categories,
    activityLogs,
    storageStats,
    showToast,
    createChallenge,
    updateChallenge,
    replaceChallengeHtml,
    setChallengePublished,
    deleteChallenge,
    createCategory,
    deleteCategory,
    exportBackup,
    restoreBackup,
    resetDefaultSeeds,
  } = usePlatform();
  const { route, navigate } = useRouter();

  const initialTab = (route.query.tab as AdminTab) || 'overview';
  const [activeTab, setActiveTab] = useState<AdminTab>(
    ['overview', 'challenges', 'categories', 'backup'].includes(initialTab)
      ? initialTab
      : 'overview'
  );

  // Challenge studio modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editingChallenge, setEditingChallenge] = useState<Challenge | null>(null);

  // Challenge list filters
  const [adminSearch, setAdminSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [adminSort, setAdminSort] = useState<AdminSort>('updated');

  // Delete & Reset confirmations
  const [challengeToDelete, setChallengeToDelete] = useState<Challenge | null>(null);
  const [categoryToDeleteId, setCategoryToDeleteId] = useState<string | null>(null);
  const [confirmResetSeeds, setConfirmResetSeeds] = useState(false);

  // Quick HTML replacement file input ref
  const replaceInputRef = useRef<HTMLInputElement | null>(null);
  const [replaceTargetId, setReplaceTargetId] = useState<string | null>(null);

  // Category creation state
  const [newCatName, setNewCatName] = useState('');
  const [newCatGroup, setNewCatGroup] = useState<CategoryGroup>('field');
  const [newCatDesc, setNewCatDesc] = useState('');

  // Backup restore state
  const [restoreMode, setRestoreMode] = useState<'merge' | 'replace'>('merge');
  const [restoreError, setRestoreError] = useState<string | null>(null);

  useEffect(() => {
    const qTab = route.query.tab as AdminTab | undefined;
    if (qTab && ['overview', 'challenges', 'categories', 'backup'].includes(qTab)) {
      setActiveTab(qTab);
    }
    if (route.query.action === 'new') {
      setActiveTab('challenges');
      setEditingChallenge(null);
      setFormOpen(true);
    }
  }, [route.query.tab, route.query.action]);

  const filteredAdminChallenges = useMemo(() => {
    const q = adminSearch.trim().toLowerCase();
    const list = challenges.filter((c) => {
      if (statusFilter === 'published' && !c.published) return false;
      if (statusFilter === 'draft' && c.published) return false;
      if (q) {
        const hay = `${c.title} ${c.subject} ${c.grade} ${c.field} ${c.chapter} ${c.slug} ${c.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (adminSort === 'updated') {
        return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
      }
      if (adminSort === 'created') {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (adminSort === 'version') {
        return b.version - a.version;
      }
      return a.title.localeCompare(b.title, 'fa');
    });
  }, [challenges, adminSearch, statusFilter, adminSort]);

  const handleTriggerReplaceHtml = (challengeId: string) => {
    setReplaceTargetId(challengeId);
    if (replaceInputRef.current) {
      replaceInputRef.current.value = '';
      replaceInputRef.current.click();
    }
  };

  const handleQuickReplaceFileSelected = async (file: File | undefined) => {
    if (!file || !replaceTargetId) return;
    try {
      const content = await file.text();
      await replaceChallengeHtml(replaceTargetId, file.name, content);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در جایگزینی فایل HTML', 'error');
    } finally {
      setReplaceTargetId(null);
    }
  };

  const handleDownloadSingleHtml = (ch: Challenge) => {
    const blob = new Blob([ch.htmlFile.content], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = ch.htmlFile.fileName || `${ch.slug}.html`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };

  const handleDownloadStarterTemplate = () => {
    const blob = new Blob([STARTER_TEMPLATE_HTML], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'darsnegar-starter-template.html';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    showToast('فایل قالب نمونه HTML دانلود شد.', 'info');
  };

  const handleExportBackupFile = async () => {
    try {
      const bundle = await exportBackup();
      const json = JSON.stringify(bundle, null, 2);
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const dateTag = new Date().toISOString().slice(0, 10);
      const link = document.createElement('a');
      link.href = url;
      link.download = `darsnegar-backup-${dateTag}.json`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در تهیه فایل پشتیبان', 'error');
    }
  };

  const handleRestoreFileSelected = async (file: File | undefined) => {
    if (!file) return;
    setRestoreError(null);
    try {
      const text = await file.text();
      await restoreBackup(text, restoreMode);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'بازیابی فایل پشتیبان با خطا مواجه شد.';
      setRestoreError(msg);
      showToast(msg, 'error');
    }
  };

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    try {
      await createCategory({
        name: newCatName,
        group: newCatGroup,
        description: newCatDesc,
      });
      setNewCatName('');
      setNewCatDesc('');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'خطا در ثبت دسته‌بندی', 'error');
    }
  };

  const storagePercent = storageStats.quotaBytes
    ? Math.min(100, Math.max(1, (storageStats.usedBytes / storageStats.quotaBytes) * 100))
    : 5;

  return (
    <div className="min-h-screen bg-slate-100/70 pb-16 dark:bg-slate-950">
      {/* Hidden input for quick HTML replacement */}
      <input
        ref={replaceInputRef}
        type="file"
        accept=".html,.htm,text/html"
        className="hidden"
        onChange={(e) => handleQuickReplaceFileSelected(e.target.files?.[0])}
      />

      {/* Distinct Studio Top Banner */}
      <div className="border-b border-slate-200 bg-slate-900 text-white dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-teal-500/15 px-3 py-1 text-xs font-bold text-teal-300 ring-1 ring-teal-400/30">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>کنسول مدیریت زیرساخت درس‌نگار (CMS Studio)</span>
              </div>
              <h1 className="text-2xl font-black sm:text-3xl">
                پنل مدیریت چالش‌ها، دسته‌بندی‌ها و مخزن داده
              </h1>
              <p className="text-xs text-slate-300 sm:text-sm">
                بدون تغییر در کد هسته، چالش‌های HTML مستقل را بارگذاری، ویرایش، پیش‌نمایش و منتشر
                کنید.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setEditingChallenge(null);
                setFormOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-2xl bg-teal-500 px-5 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-teal-500/20 transition hover:bg-teal-400 cursor-pointer"
            >
              <Plus className="h-5 w-5" />
              <span>افزودن چالش جدید</span>
            </button>
          </div>

          {/* Studio Tabs */}
          <div className="mt-7 flex flex-wrap gap-2">
            {[
              { id: 'overview', label: 'پیشخوان و آمار', icon: BarChart3 },
              {
                id: 'challenges',
                label: `مدیریت چالش‌ها (${toPersianDigits(challenges.length)})`,
                icon: FileCode2,
              },
              {
                id: 'categories',
                label: `دسته‌بندی‌ها (${toPersianDigits(categories.length)})`,
                icon: Layers,
              },
              { id: 'backup', label: 'پشتیبان‌گیری و بازیابی', icon: ArchiveRestore },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as AdminTab)}
                  className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition sm:text-sm cursor-pointer ${
                    active
                      ? 'bg-white text-slate-950 shadow-xs'
                      : 'bg-white/10 text-slate-200 hover:bg-white/15'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto mt-8 max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* TAB 1: OVERVIEW & ANALYTICS */}
        {activeTab === 'overview' && (
          <div className="space-y-8 animate-fade-up">
            {/* Stat Cards */}
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  تعداد کل چالش‌ها
                </span>
                <div className="mt-2 text-3xl font-black text-slate-900 dark:text-white">
                  {toPersianDigits(storageStats.totalChallenges)}
                </div>
                <span className="mt-1 block text-xs text-slate-400">ثبت‌شده در پایگاه داده</span>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  چالش‌های منتشرشده
                </span>
                <div className="mt-2 text-3xl font-black text-emerald-600 dark:text-emerald-400">
                  {toPersianDigits(storageStats.publishedChallenges)}
                </div>
                <span className="mt-1 block text-xs text-slate-400">فعال در صفحه اصلی کاربران</span>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  چالش‌های پیش‌نویس
                </span>
                <div className="mt-2 text-3xl font-black text-amber-600 dark:text-amber-400">
                  {toPersianDigits(storageStats.draftChallenges)}
                </div>
                <span className="mt-1 block text-xs text-slate-400">مخفی از دید کاربران عادی</span>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <span className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                  تعداد درس‌ها
                </span>
                <div className="mt-2 text-3xl font-black text-teal-700 dark:text-teal-400">
                  {toPersianDigits(storageStats.distinctSubjects)}
                </div>
                <span className="mt-1 block text-xs text-slate-400">عنوان درسی متمایز</span>
              </div>
            </div>

            {/* Storage Status + Local DB Architectural Note */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <HardDrive className="h-5 w-5 text-teal-600 dark:text-teal-400" />
                    <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                      وضعیت فضای ذخیره‌سازی (IndexedDB)
                    </h2>
                  </div>
                  <span className="rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-bold text-teal-800 dark:bg-teal-950 dark:text-teal-300">
                    حجم ماژول‌های HTML: {formatBytes(storageStats.challengesBytes)}
                  </span>
                </div>

                <div className="mt-4 h-3 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-l from-teal-500 to-emerald-500 transition-all"
                    style={{ width: `${storagePercent}%` }}
                  />
                </div>

                <div className="mt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span>مصرف تخمینی کل: {formatBytes(storageStats.usedBytes)}</span>
                  <span>
                    {storageStats.quotaBytes
                      ? `سقف در دسترس مرورگر: ${formatBytes(storageStats.quotaBytes)}`
                      : 'ظرفیت پویا (مرورگر)'}
                  </span>
                </div>

                <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-xs leading-relaxed text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/30 dark:text-amber-200">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                  <p>
                    <strong>توجه معماری نسخه فعلی:</strong> ذخیره‌سازی IndexedDB در مرورگر فعلی شما
                    انجام می‌شود و به‌صورت خودکار بین دستگاه‌های دیگر به اشتراک گذاشته نمی‌شود. برای
                    انتقال یا نگهداری دائمی، از تب «پشتیبان‌گیری و بازیابی» خروجی بگیرید.
                  </p>
                </div>
              </div>

              {/* Latest Added Challenges in Admin */}
              <div className="lg:col-span-6 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
                <div className="mb-4 flex items-center justify-between">
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                    آخرین چالش‌های اضافه‌شده
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('challenges')}
                    className="text-xs font-bold text-teal-700 hover:underline cursor-pointer dark:text-teal-400"
                  >
                    مشاهده همه ←
                  </button>
                </div>

                <div className="space-y-3">
                  {challenges.slice(0, 4).map((ch) => (
                    <div
                      key={ch.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/40"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold text-slate-900 dark:text-white">
                          {ch.title}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                          {ch.subject} · {ch.grade} · نسخه {toPersianDigits(ch.version)}
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          ch.published
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                        }`}
                      >
                        {ch.published ? 'منتشرشده' : 'پیش‌نویس'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Audit / Recent Changes Log */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-4 flex items-center gap-2">
                <Activity className="h-5 w-5 text-teal-600 dark:text-teal-400" />
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                  گزارش آخرین تغییرات سامانه
                </h2>
              </div>

              {activityLogs.length === 0 ? (
                <p className="text-sm text-slate-500">هنوز رویدادی ثبت نشده است.</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {activityLogs.slice(0, 10).map((log) => (
                    <div
                      key={log.id}
                      className="flex flex-col justify-between gap-1 py-3 text-xs sm:flex-row sm:items-center"
                    >
                      <div>
                        <span className="font-bold text-slate-900 dark:text-white">
                          {log.targetTitle}:{' '}
                        </span>
                        <span className="text-slate-600 dark:text-slate-400">{log.details}</span>
                      </div>
                      <span className="shrink-0 text-slate-400">
                        {formatPersianDateTime(log.timestamp)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: CHALLENGE MANAGEMENT */}
        {activeTab === 'challenges' && (
          <div className="space-y-6 animate-fade-up">
            {/* Search, Filter & Sort Toolbar */}
            <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-12 dark:border-slate-800 dark:bg-slate-900">
              <div className="relative sm:col-span-6">
                <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={adminSearch}
                  onChange={(e) => setAdminSearch(e.target.value)}
                  placeholder="جست‌وجو در چالش‌های ثبت‌شده (عنوان، درس، پایه، نامک)..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pr-10 pl-3 text-sm focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="sm:col-span-3">
                <select
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as 'all' | 'published' | 'draft')
                  }
                  aria-label="فیلتر وضعیت انتشار"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="all">همه وضعیت‌ها</option>
                  <option value="published">فقط منتشرشده‌ها</option>
                  <option value="draft">فقط پیش‌نویس‌ها</option>
                </select>
              </div>

              <div className="sm:col-span-3">
                <select
                  value={adminSort}
                  onChange={(e) => setAdminSort(e.target.value as AdminSort)}
                  aria-label="مرتب‌سازی فهرست مدیریت"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                >
                  <option value="updated">مرتب‌سازی: آخرین ویرایش</option>
                  <option value="created">مرتب‌سازی: تاریخ افزودن</option>
                  <option value="title">مرتب‌سازی: حروف الفبا</option>
                  <option value="version">مرتب‌سازی: شماره نسخه</option>
                </select>
              </div>
            </div>

            {/* Challenge Rows */}
            <div className="space-y-4">
              {filteredAdminChallenges.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center dark:border-slate-800 dark:bg-slate-900">
                  <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                    هیچ چالشی با شرایط فعلی یافت نشد.
                  </p>
                </div>
              ) : (
                filteredAdminChallenges.map((ch) => (
                  <div
                    key={ch.id}
                    data-testid={`admin-challenge-row-${ch.slug}`}
                    className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs transition hover:border-teal-500/40 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                      <div className="space-y-1.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                              ch.published
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                            }`}
                          >
                            <CheckCircle2 className="h-3 w-3" />
                            {ch.published ? 'منتشرشده' : 'پیش‌نویس'}
                          </span>
                          <span className="rounded-lg bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                            {ch.subject} · {ch.chapter}
                          </span>
                          <span className="text-xs text-slate-500 dark:text-slate-400">
                            {ch.grade} · رشته {ch.field} · سطح {getDifficultyLabel(ch.difficulty)}
                          </span>
                        </div>

                        <h3 className="text-base font-extrabold text-slate-900 dark:text-white">
                          {ch.title}
                        </h3>

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                          <span>فایل: {ch.htmlFile.fileName}</span>
                          <span>حجم: {formatBytes(ch.htmlFile.sizeBytes)}</span>
                          <span>نسخه: {toPersianDigits(ch.version)}</span>
                          <span>آخرین ویرایش: {formatPersianDateTime(ch.updatedAt)}</span>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            navigate(`/challenge/${encodeURIComponent(ch.slug)}?preview=1`)
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>پیش‌نمایش</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setChallengePublished(ch.id, !ch.published)}
                          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold cursor-pointer ${
                            ch.published
                              ? 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-300'
                              : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-300'
                          }`}
                        >
                          <span>{ch.published ? 'خارج از انتشار' : 'انتشار در سایت'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setEditingChallenge(ch);
                            setFormOpen(true);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                          <span>ویرایش</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleTriggerReplaceHtml(ch.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 px-3 py-2 text-xs font-bold text-teal-800 hover:bg-teal-100 cursor-pointer dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-200"
                        >
                          <FileUp className="h-3.5 w-3.5" />
                          <span>جایگزینی HTML</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDownloadSingleHtml(ch)}
                          title="دانلود فایل HTML این چالش"
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-2 text-xs text-slate-600 hover:bg-slate-100 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                        >
                          <Download className="h-3.5 w-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setChallengeToDelete(ch)}
                          aria-label={`حذف ${ch.title}`}
                          className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 cursor-pointer dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-300"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>حذف</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 3: EXTENSIBLE CATEGORIES */}
        {activeTab === 'categories' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 animate-fade-up">
            {/* Add New Category Form */}
            <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 h-fit dark:border-slate-800 dark:bg-slate-900">
              <div className="mb-4 flex items-center gap-2">
                <FolderPlus className="h-5 w-5 text-teal-600 dark:text-teal-400" />
                <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                  افزودن دسته‌بندی جدید
                </h2>
              </div>
              <p className="mb-4 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                ساختار دسته‌بندی درس‌نگار پویا است؛ هر مقطع، رشته یا محور موضوعی جدیدی که اضافه کنید
                بلافاصله در صفحه اصلی و فرم ثبت چالش فعال می‌شود.
              </p>

              <form onSubmit={handleAddCategory} className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                    عنوان دسته‌بندی *
                  </label>
                  <input
                    type="text"
                    required
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                    placeholder="مثلاً هنرستان و فنی‌وحرفه‌ای یا المپیاد"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                    نوع گروه
                  </label>
                  <select
                    value={newCatGroup}
                    onChange={(e) => setNewCatGroup(e.target.value as CategoryGroup)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="level">مقطع تحصیلی</option>
                    <option value="field">رشته تحصیلی</option>
                    <option value="subject">درس یا محور علمی</option>
                    <option value="custom">سفارشی</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-bold text-slate-700 dark:text-slate-200">
                    توضیح کوتاه
                  </label>
                  <input
                    type="text"
                    value={newCatDesc}
                    onChange={(e) => setNewCatDesc(e.target.value)}
                    placeholder="توضیح مختصر درباره این دسته‌بندی..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full rounded-xl bg-teal-700 py-2.5 text-sm font-bold text-white hover:bg-teal-800 cursor-pointer dark:bg-teal-600"
                >
                  ثبت دسته‌بندی جدید
                </button>
              </form>
            </div>

            {/* Categories List */}
            <div className="lg:col-span-7 space-y-3">
              {categories.map((cat) => {
                const linkedCount = challenges.filter((c) =>
                  c.categoryIds.includes(cat.id)
                ).length;
                return (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                          {cat.name}
                        </h3>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {toPersianDigits(linkedCount)} چالش
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {cat.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setCategoryToDeleteId(cat.id)}
                      aria-label={`حذف دسته‌بندی ${cat.name}`}
                      className="rounded-xl border border-rose-200 p-2 text-rose-600 hover:bg-rose-50 cursor-pointer dark:border-rose-900/60 dark:text-rose-400 dark:hover:bg-rose-950/40"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 4: BACKUP, RESTORE & STARTER TEMPLATE */}
        {activeTab === 'backup' && (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2 animate-fade-up">
            {/* Export Backup */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-100 text-teal-700 dark:bg-teal-950 dark:text-teal-300">
                  <Download className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                    خروجی گرفتن از کل اطلاعات (Export)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    شامل تمام شناسنامه‌ها، فایل‌های HTML، دسته‌بندی‌ها و سوابق
                  </p>
                </div>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                با دریافت فایل پشتیبان استاندارد درس‌نگار (<code>.json</code>)، هیچ‌یک از چالش‌ها و
                تنظیمات شما در اثر پاک‌شدن حافظه مرورگر یا تغییر دستگاه از بین نخواهد رفت.
              </p>

              <div className="mt-6 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleExportBackupFile}
                  className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-800 cursor-pointer dark:bg-teal-600"
                >
                  <Download className="h-4 w-4" />
                  <span>دانلود فایل پشتیبان کامل</span>
                </button>

                <button
                  type="button"
                  onClick={handleDownloadStarterTemplate}
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <FileCode2 className="h-4 w-4 text-teal-600" />
                  <span>دانلود قالب نمونه HTML</span>
                </button>
              </div>
            </div>

            {/* Restore Backup */}
            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300">
                  <Upload className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-white">
                    بازیابی اطلاعات از فایل پشتیبان (Import)
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    اعتبارسنجی خودکار ساختار فایل و کدهای HTML پیش از بازیابی
                  </p>
                </div>
              </div>

              <div className="mt-4 space-y-3">
                <div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-700 dark:text-slate-300">
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="restoreMode"
                      checked={restoreMode === 'merge'}
                      onChange={() => setRestoreMode('merge')}
                      className="accent-teal-600"
                    />
                    <span>ادغام هوشمند با چالش‌های فعلی</span>
                  </label>
                  <label className="inline-flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      name="restoreMode"
                      checked={restoreMode === 'replace'}
                      onChange={() => setRestoreMode('replace')}
                      className="accent-rose-600"
                    />
                    <span>جایگزینی کامل با اطلاعات فایل پشتیبان</span>
                  </label>
                </div>

                {restoreError && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700 dark:border-rose-900 dark:bg-rose-950/50 dark:text-rose-300">
                    {restoreError}
                  </div>
                )}

                <div className="pt-2 flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800 cursor-pointer dark:bg-teal-600">
                    <Upload className="h-4 w-4" />
                    <span>انتخاب فایل پشتیبان (.json)</span>
                    <input
                      type="file"
                      accept=".json,application/json"
                      className="hidden"
                      onChange={(e) => handleRestoreFileSelected(e.target.files?.[0])}
                    />
                  </label>

                  <button
                    type="button"
                    onClick={() => setConfirmResetSeeds(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>بازگردانی داده‌های پیش‌فرض اولیه</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Add / Edit Challenge Studio Modal */}
      <ChallengeFormModal
        open={formOpen}
        editingChallenge={editingChallenge}
        categories={categories}
        onClose={() => {
          setFormOpen(false);
          setEditingChallenge(null);
        }}
        onCreate={async (input) => {
          await createChallenge(input);
        }}
        onUpdate={async (id, patch, replacementHtml) => {
          await updateChallenge(id, patch);
          if (replacementHtml) {
            await replaceChallengeHtml(id, replacementHtml.fileName, replacementHtml.content);
          }
        }}
      />

      {/* Delete Challenge Final Confirmation */}
      <ConfirmModal
        open={Boolean(challengeToDelete)}
        title="حذف دائمی چالش؟"
        description={
          challengeToDelete
            ? `آیا از حذف دائمی چالش «${challengeToDelete.title}» و فایل HTML مرتبط با آن مطمئن هستید؟ این عملیات غیرقابل بازگشت است.`
            : ''
        }
        confirmLabel="بله، حذف شود"
        cancelLabel="انصراف"
        variant="danger"
        onConfirm={async () => {
          if (challengeToDelete) {
            await deleteChallenge(challengeToDelete.id);
            setChallengeToDelete(null);
          }
        }}
        onCancel={() => setChallengeToDelete(null)}
      />

      {/* Delete Category Confirmation */}
      <ConfirmModal
        open={Boolean(categoryToDeleteId)}
        title="حذف دسته‌بندی؟"
        description="با حذف این دسته‌بندی، خود چالش‌ها حذف نمی‌شوند و تنها برچسب این دسته‌بندی از آن‌ها برداشته خواهد شد."
        confirmLabel="حذف دسته‌بندی"
        cancelLabel="انصراف"
        variant="danger"
        onConfirm={async () => {
          if (categoryToDeleteId) {
            await deleteCategory(categoryToDeleteId);
            setCategoryToDeleteId(null);
          }
        }}
        onCancel={() => setCategoryToDeleteId(null)}
      />

      {/* Reset Default Seeds Confirmation */}
      <ConfirmModal
        open={confirmResetSeeds}
        title="بازگردانی داده‌های نمونه اولیه؟"
        description="چالش‌ها و دسته‌بندی‌های فعلی با ۳ چالش نمونه و ۶ دسته‌بندی اولیه بازنویسی خواهند شد. پیشنهاد می‌شود ابتدا خروجی پشتیبان تهیه کنید."
        confirmLabel="بازگردانی پیش‌فرض"
        cancelLabel="انصراف"
        variant="danger"
        onConfirm={async () => {
          setConfirmResetSeeds(false);
          await resetDefaultSeeds();
        }}
        onCancel={() => setConfirmResetSeeds(false)}
      />
    </div>
  );
};
