import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  FileCode2,
  ImagePlus,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import type {
  Category,
  Challenge,
  ChallengeCreateInput,
  ChallengeUpdateInput,
  CoverPreset,
  DifficultyLevel,
} from '../domain/models';
import { validateHtmlChallenge } from '../services/htmlValidator';
import { STARTER_TEMPLATE_HTML } from '../data/seedData';
import { CoverArtwork } from './CoverArtwork';
import { SandboxedChallengeViewer } from './SandboxedChallengeViewer';
import { createSlug, formatBytes, toPersianDigits } from '../utils/formatters';

interface ChallengeFormModalProps {
  open: boolean;
  editingChallenge: Challenge | null;
  categories: Category[];
  onClose: () => void;
  onCreate: (input: ChallengeCreateInput) => Promise<void>;
  onUpdate: (
    id: string,
    patch: ChallengeUpdateInput,
    replacementHtml?: { fileName: string; content: string }
  ) => Promise<void>;
}

const COVER_PRESETS: { id: CoverPreset; label: string }[] = [
  { id: 'mediterranean', label: 'فیروزه‌ای و سرمه‌ای' },
  { id: 'emerald', label: 'زمردی مدرن' },
  { id: 'sociology', label: 'سبزآبی اجتماعی' },
  { id: 'economics', label: 'کهربایی کلاسیک' },
  { id: 'indigo', label: 'نیلی علمی' },
  { id: 'amber', label: 'طلایی گرم' },
  { id: 'rose', label: 'یاقوتی' },
  { id: 'slate', label: 'خاکستری تیره' },
];

export const ChallengeFormModal: React.FC<ChallengeFormModalProps> = ({
  open,
  editingChallenge,
  categories,
  onClose,
  onCreate,
  onUpdate,
}) => {
  const isEditing = Boolean(editingChallenge);

  const [activeView, setActiveView] = useState<'form' | 'preview'>('form');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // HTML File state
  const [htmlFileName, setHtmlFileName] = useState('');
  const [htmlContent, setHtmlContent] = useState('');
  const [hasNewHtmlInEdit, setHasNewHtmlInEdit] = useState(false);

  // Metadata state
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [slugTouched, setSlugTouched] = useState(false);
  const [subject, setSubject] = useState('');
  const [grade, setGrade] = useState('پایه دهم');
  const [field, setField] = useState('علوم انسانی');
  const [chapter, setChapter] = useState('درس اول');
  const [description, setDescription] = useState('');
  const [designer, setDesigner] = useState('');
  const [thumbnail, setThumbnail] = useState('');
  const [coverPreset, setCoverPreset] = useState<CoverPreset>('emerald');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('medium');
  const [questionCountStr, setQuestionCountStr] = useState('');
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [tagsText, setTagsText] = useState('');
  const [published, setPublished] = useState(true);
  const [featured, setFeatured] = useState(false);

  useEffect(() => {
    if (!open) return;
    setActiveView('form');
    setSubmitError(null);
    setHasNewHtmlInEdit(false);

    if (editingChallenge) {
      setHtmlFileName(editingChallenge.htmlFile.fileName);
      setHtmlContent(editingChallenge.htmlFile.content);
      setTitle(editingChallenge.title);
      setSlug(editingChallenge.slug);
      setSlugTouched(true);
      setSubject(editingChallenge.subject);
      setGrade(editingChallenge.grade);
      setField(editingChallenge.field);
      setChapter(editingChallenge.chapter);
      setDescription(editingChallenge.description);
      setDesigner(editingChallenge.designer ?? '');
      setThumbnail(editingChallenge.thumbnail);
      setCoverPreset(editingChallenge.coverPreset);
      setDifficulty(editingChallenge.difficulty);
      setQuestionCountStr(
        editingChallenge.questionCount ? String(editingChallenge.questionCount) : ''
      );
      setSelectedCategoryIds(editingChallenge.categoryIds);
      setTagsText(editingChallenge.tags.join('، '));
      setPublished(editingChallenge.published);
      setFeatured(editingChallenge.featured);
    } else {
      setHtmlFileName('');
      setHtmlContent('');
      setTitle('');
      setSlug('');
      setSlugTouched(false);
      setSubject('');
      setGrade('پایه دهم');
      setField('علوم انسانی');
      setChapter('درس اول');
      setDescription('');
      setDesigner('');
      setThumbnail('');
      setCoverPreset('emerald');
      setDifficulty('medium');
      setQuestionCountStr('');
      setSelectedCategoryIds(
        categories.slice(0, 2).map((c) => c.id)
      );
      setTagsText('');
      setPublished(true);
      setFeatured(false);
    }
  }, [open, editingChallenge, categories]);

  const htmlValidation = useMemo(() => {
    if (!htmlFileName && !htmlContent) return null;
    return validateHtmlChallenge(htmlFileName || 'challenge.html', htmlContent);
  }, [htmlFileName, htmlContent]);

  if (!open) return null;

  const handleHtmlFileSelect = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      setHtmlFileName(file.name);
      setHtmlContent(text);
      if (isEditing) {
        setHasNewHtmlInEdit(true);
      }
      const check = validateHtmlChallenge(file.name, text);
      if (!title.trim() && check.detectedTitle) {
        setTitle(check.detectedTitle);
        if (!slugTouched) {
          setSlug(createSlug(check.detectedTitle));
        }
      }
      setSubmitError(null);
    } catch {
      setSubmitError('خواندن فایل انتخاب‌شده با خطا مواجه شد.');
    }
  };

  const handleLoadStarterSample = () => {
    setHtmlFileName('sample-lesson-challenge.html');
    setHtmlContent(STARTER_TEMPLATE_HTML);
    if (isEditing) setHasNewHtmlInEdit(true);
    if (!title.trim()) {
      setTitle('چالش نمونه استاندارد جدید');
      if (!slugTouched) setSlug('sample-standard-challenge');
    }
    if (!subject.trim()) setSubject('منطق');
    if (!description.trim()) {
      setDescription('چالش آموزشی مستقل بارگذاری‌شده از طریق پنل مدیریت درس‌نگار.');
    }
    setSubmitError(null);
  };

  const handleCoverImageUpload = (file: File | undefined) => {
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      setSubmitError('حجم تصویر کاور نباید بیشتر از ۳ مگابایت باشد.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setThumbnail(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleCategory = (id: string) => {
    setSelectedCategoryIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (!title.trim()) {
      setSubmitError('لطفاً عنوان چالش را وارد کنید.');
      return;
    }
    if (!subject.trim()) {
      setSubmitError('لطفاً نام درس را مشخص کنید.');
      return;
    }
    if (!htmlContent.trim()) {
      setSubmitError('لطفاً ابتدا فایل HTML چالش را انتخاب و بارگذاری کنید.');
      return;
    }
    if (htmlValidation && !htmlValidation.isValid) {
      setSubmitError(htmlValidation.errors.join(' '));
      return;
    }

    const parsedQuestions = questionCountStr.trim() ? Number(questionCountStr) : undefined;
    const parsedTags = tagsText
      .split(/[,،]+/)
      .map((t) => t.trim())
      .filter(Boolean);

    try {
      setSubmitting(true);
      if (editingChallenge) {
        await onUpdate(
          editingChallenge.id,
          {
            title,
            slug: slug || createSlug(title),
            subject,
            grade,
            field,
            chapter,
            description,
            designer,
            thumbnail,
            coverPreset,
            difficulty,
            questionCount: parsedQuestions,
            categoryIds: selectedCategoryIds,
            tags: parsedTags,
            published,
            featured,
          },
          hasNewHtmlInEdit ? { fileName: htmlFileName, content: htmlContent } : undefined
        );
      } else {
        await onCreate({
          title,
          slug: slug || createSlug(title),
          subject,
          grade,
          field,
          chapter,
          description,
          designer,
          thumbnail,
          coverPreset,
          difficulty,
          questionCount: parsedQuestions,
          categoryIds: selectedCategoryIds,
          tags: parsedTags,
          published,
          featured,
          htmlFileName,
          htmlContent,
        });
      }
      onClose();
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'خطا در ذخیره چالش');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/70 p-3 sm:p-6 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="challenge-modal-heading"
    >
      <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Modal Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/80 px-6 py-4 dark:border-slate-800 dark:bg-slate-950/70">
          <div>
            <h2
              id="challenge-modal-heading"
              className="text-lg font-extrabold text-slate-900 dark:text-white"
            >
              {isEditing ? `ویرایش چالش: ${editingChallenge?.title}` : 'افزودن چالش HTML جدید'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              فایل HTML مستقل را بارگذاری کنید، مشخصات آموزشی را ثبت نمایید و پیش از ذخیره، پیش‌نمایش
              زنده بگیرید.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* Switch between Form & Live Sandboxed Preview */}
            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-slate-900">
              <button
                type="button"
                onClick={() => setActiveView('form')}
                className={`rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer ${
                  activeView === 'form'
                    ? 'bg-teal-700 text-white dark:bg-teal-600'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                مشخصات و فایل
              </button>
              <button
                type="button"
                onClick={() => setActiveView('preview')}
                disabled={!htmlContent.trim()}
                className={`inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-bold transition cursor-pointer disabled:opacity-40 ${
                  activeView === 'preview'
                    ? 'bg-teal-700 text-white dark:bg-teal-600'
                    : 'text-slate-600 dark:text-slate-300'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                <span>پیش‌نمایش چالش</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="بستن فرم"
              className="rounded-xl p-2 text-slate-500 hover:bg-slate-200/70 cursor-pointer dark:hover:bg-slate-800"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6">
          {activeView === 'preview' ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between rounded-xl bg-teal-50 px-4 py-2.5 text-xs font-semibold text-teal-900 dark:bg-teal-950/60 dark:text-teal-200">
                <span>
                  پیش‌نمایش زنده در محیط ایزوله Sandbox ({htmlFileName || 'بدون نام'})
                </span>
                <button
                  type="button"
                  onClick={() => setActiveView('form')}
                  className="font-bold underline cursor-pointer"
                >
                  بازگشت به فرم مشخصات
                </button>
              </div>
              <div className="h-[520px] overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800">
                <SandboxedChallengeViewer
                  challengeId={editingChallenge?.id ?? 'draft-preview'}
                  title={title || 'پیش‌نمایش چالش'}
                  fileName={htmlFileName || 'preview.html'}
                  htmlContent={htmlContent}
                />
              </div>
            </div>
          ) : (
            <form id="challenge-studio-form" onSubmit={handleSubmit} className="space-y-7">
              {submitError && (
                <div className="flex items-center gap-2.5 rounded-2xl border border-rose-300 bg-rose-50 p-4 text-sm font-semibold text-rose-800 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-200">
                  <AlertCircle className="h-5 w-5 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}

              {/* Step 1: HTML Upload */}
              <div className="rounded-2xl border border-dashed border-teal-500/50 bg-teal-50/30 p-5 dark:border-teal-500/40 dark:bg-teal-950/20">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-600 text-white">
                      <FileCode2 className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-slate-900 dark:text-white">
                        ۱. فایل مستقل چالش (HTML)
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        فایل .html درس یا آزمون را انتخاب کنید. کد چالش کاملاً جدا از هسته اصلی ذخیره
                        می‌شود.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-teal-800 cursor-pointer dark:bg-teal-600">
                      <Upload className="h-4 w-4" />
                      <span>{htmlContent ? 'جایگزینی فایل HTML' : 'انتخاب فایل HTML'}</span>
                      <input
                        type="file"
                        accept=".html,.htm,text/html"
                        className="hidden"
                        data-testid="html-file-input"
                        onChange={(e) => handleHtmlFileSelect(e.target.files?.[0])}
                      />
                    </label>

                    {!isEditing && (
                      <button
                        type="button"
                        onClick={handleLoadStarterSample}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                      >
                        <Sparkles className="h-3.5 w-3.5 text-amber-500" />
                        <span>بارگذاری فایل نمونه آماده</span>
                      </button>
                    )}
                  </div>
                </div>

                {/* Validation feedback */}
                {htmlValidation && (
                  <div className="mt-4 rounded-xl border border-slate-200 bg-white p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900">
                    {htmlValidation.isValid ? (
                      <div className="flex flex-wrap items-center justify-between gap-2 text-emerald-700 dark:text-emerald-400">
                        <div className="flex items-center gap-2 font-bold">
                          <CheckCircle2 className="h-4 w-4 shrink-0" />
                          <span>
                            فایل معتبر: {htmlFileName} ({formatBytes(htmlValidation.sizeBytes)})
                          </span>
                        </div>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {htmlValidation.supportsBridgeV1
                            ? 'پشتیبانی از Bridge v1.0 شناسایی شد'
                            : 'اجرای استاندارد مستقل'}
                        </span>
                      </div>
                    ) : (
                      <div className="space-y-1 text-rose-700 dark:text-rose-400">
                        <div className="font-bold">فایل انتخاب‌شده معتبر نیست:</div>
                        {htmlValidation.errors.map((err, idx) => (
                          <div key={idx}>• {err}</div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Step 2: Educational Metadata */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-200">
                    عنوان چالش *
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      if (!slugTouched) setSlug(createSlug(e.target.value));
                    }}
                    placeholder="مثلاً چالش منطق دهم — درس سوم: مفهوم و مصداق"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-200">
                    شناسه یکتای مسیر (Slug)
                  </label>
                  <input
                    type="text"
                    dir="ltr"
                    value={slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      setSlug(e.target.value);
                    }}
                    placeholder="logic-10-lesson-3"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left text-sm focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-200">
                    نام درس *
                  </label>
                  <input
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="مثلاً تاریخ ۱، منطق، زیست‌شناسی..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-200">
                    پایه تحصیلی
                  </label>
                  <input
                    type="text"
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                    placeholder="مثلاً پایه دهم"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-200">
                    رشته تحصیلی
                  </label>
                  <input
                    type="text"
                    value={field}
                    onChange={(e) => setField(e.target.value)}
                    placeholder="مثلاً علوم انسانی، تجربی، ریاضی..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-200">
                    فصل یا شماره درس
                  </label>
                  <input
                    type="text"
                    value={chapter}
                    onChange={(e) => setChapter(e.target.value)}
                    placeholder="مثلاً درس سوم یا فصل دوم"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-200">
                    سطح دشواری
                  </label>
                  <select
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  >
                    <option value="easy">آسان</option>
                    <option value="medium">متوسط</option>
                    <option value="hard">چالش‌برانگیز</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-200">
                    تعداد سؤالات (اختیاری)
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={questionCountStr}
                    onChange={(e) => setQuestionCountStr(e.target.value)}
                    placeholder="مثلاً ۲۰"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-200">
                    برچسب‌ها (با ویرگول جدا کنید)
                  </label>
                  <input
                    type="text"
                    value={tagsText}
                    onChange={(e) => setTagsText(e.target.value)}
                    placeholder="مثلاً منطق دهم، درس سوم، آزمون تستی"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-200">
                    نام طراح یا واحد سازنده (اختیاری)
                  </label>
                  <input
                    type="text"
                    value={designer}
                    onChange={(e) => setDesigner(e.target.value)}
                    placeholder="مثلاً گروه آموزشی"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                <div className="sm:col-span-3">
                  <label className="mb-1.5 block text-xs font-bold text-slate-700 dark:text-slate-200">
                    توضیحات کوتاه چالش
                  </label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="توضیح مختصر درباره مباحث، نحوه آموزش و آزمون این چالش..."
                    className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm focus:border-teal-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>
              </div>

              {/* Step 3: Categories */}
              <div>
                <label className="mb-2 block text-xs font-bold text-slate-700 dark:text-slate-200">
                  دسته‌بندی‌های مرتبط ({toPersianDigits(selectedCategoryIds.length)} مورد انتخاب شده)
                </label>
                <div className="flex flex-wrap gap-2">
                  {categories.map((cat) => {
                    const active = selectedCategoryIds.includes(cat.id);
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => toggleCategory(cat.id)}
                        className={`rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                          active
                            ? 'border-teal-600 bg-teal-700 text-white dark:bg-teal-600'
                            : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-teal-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                        }`}
                      >
                        {cat.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 4: Cover Artwork Picker & Image Upload */}
              <div className="grid grid-cols-1 items-center gap-5 rounded-2xl border border-slate-200 p-4 lg:grid-cols-12 dark:border-slate-800">
                <div className="lg:col-span-5 overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
                  <CoverArtwork
                    thumbnail={thumbnail}
                    preset={coverPreset}
                    subject={subject || 'نام درس'}
                    chapter={chapter || 'شماره درس'}
                    className="h-36"
                  />
                </div>

                <div className="lg:col-span-7 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                      انتخاب طرح کاور یا بارگذاری تصویر اختصاصی
                    </span>
                    <div className="flex items-center gap-2">
                      <label className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                        <ImagePlus className="h-3.5 w-3.5 text-teal-600" />
                        <span>آپلود تصویر کاور</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleCoverImageUpload(e.target.files?.[0])}
                        />
                      </label>
                      {thumbnail && (
                        <button
                          type="button"
                          onClick={() => setThumbnail('')}
                          className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                        >
                          حذف تصویر سفارشی
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {COVER_PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          setThumbnail('');
                          setCoverPreset(p.id);
                        }}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                          !thumbnail && coverPreset === p.id
                            ? 'border-teal-600 bg-teal-50 text-teal-800 dark:bg-teal-950 dark:text-teal-300'
                            : 'border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {p.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Step 5: Publish & Featured Toggles */}
              <div className="flex flex-wrap items-center gap-6 rounded-2xl bg-slate-50 p-4 dark:bg-slate-800/60">
                <label className="inline-flex items-center gap-2.5 text-sm font-bold text-slate-800 cursor-pointer dark:text-slate-100">
                  <input
                    type="checkbox"
                    checked={published}
                    onChange={(e) => setPublished(e.target.checked)}
                    className="h-4 w-4 accent-teal-600"
                  />
                  <span>انتشار فوری در صفحه اصلی برای کاربران</span>
                </label>

                <label className="inline-flex items-center gap-2.5 text-sm font-semibold text-slate-700 cursor-pointer dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="h-4 w-4 accent-amber-500"
                  />
                  <span>نمایش در بخش «چالش‌های پیشنهادی»</span>
                </label>
              </div>
            </form>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/80 px-6 py-4 dark:border-slate-800 dark:bg-slate-950/70">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            انصراف
          </button>

          <div className="flex items-center gap-2.5">
            {htmlContent.trim() && (
              <button
                type="button"
                onClick={() => setActiveView(activeView === 'form' ? 'preview' : 'form')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-teal-600/40 bg-teal-50 px-4 py-2.5 text-sm font-bold text-teal-800 hover:bg-teal-100 cursor-pointer dark:bg-teal-950 dark:text-teal-200"
              >
                <Eye className="h-4 w-4" />
                <span>{activeView === 'form' ? 'پیش‌نمایش چالش' : 'بازگشت به فرم'}</span>
              </button>
            )}

            <button
              type="submit"
              form="challenge-studio-form"
              disabled={submitting}
              className="rounded-xl bg-teal-700 px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-teal-800 disabled:opacity-50 cursor-pointer dark:bg-teal-600 dark:hover:bg-teal-500"
            >
              {submitting
                ? 'در حال ذخیره...'
                : isEditing
                  ? 'ذخیره تغییرات چالش'
                  : 'ذخیره و ثبت چالش'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
