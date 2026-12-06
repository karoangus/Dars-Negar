import React from 'react';
import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  FileText,
  FlaskConical,
  GraduationCap,
  HelpCircle,
  Sparkles,
} from 'lucide-react';
import type { Challenge } from '../domain/models';
import { CoverArtwork } from './CoverArtwork';
import {
  formatPersianDate,
  getDifficultyLabel,
  toPersianDigits,
} from '../utils/formatters';

interface ChallengeCardProps {
  challenge: Challenge;
  onStart: (challenge: Challenge) => void;
}

const DIFFICULTY_STYLES = {
  easy: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60',
  medium:
    'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/60',
  hard: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60',
};

export const ChallengeCard: React.FC<ChallengeCardProps> = ({ challenge, onStart }) => {
  return (
    <article
      data-testid={`challenge-card-${challenge.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-xs transition-all duration-300 hover:-translate-y-1 hover:border-teal-500/50 hover:shadow-xl hover:shadow-slate-900/5 dark:border-slate-800 dark:bg-slate-900/90 dark:hover:border-teal-500/40"
    >
      <div className="relative">
        <CoverArtwork
          thumbnail={challenge.thumbnail}
          preset={challenge.coverPreset}
          subject={challenge.subject}
          chapter={challenge.chapter}
          className="h-44"
        />

        {/* Top floating status badges */}
        <div className="absolute top-3 left-3 z-20 flex flex-wrap items-center gap-1.5">
          {challenge.featured && (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/95 px-2.5 py-0.5 text-[11px] font-bold text-slate-950 shadow-xs">
              <Sparkles className="h-3 w-3" />
              پیشنهادی
            </span>
          )}
          {challenge.isDemoInfrastructure && (
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/80 px-2.5 py-0.5 text-[11px] font-medium text-amber-300 backdrop-blur-xs border border-amber-400/30">
              <FlaskConical className="h-3 w-3" />
              آزمایشی زیرساخت
            </span>
          )}
        </div>
      </div>

      <div className="flex flex-1 flex-col p-5">
        {/* Academic hierarchy pills */}
        <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs">
          <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
            <GraduationCap className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
            {challenge.grade}
          </span>
          <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            رشته {challenge.field}
          </span>
          <span
            className={`rounded-lg border px-2.5 py-0.5 font-semibold ${DIFFICULTY_STYLES[challenge.difficulty]}`}
          >
            سطح {getDifficultyLabel(challenge.difficulty)}
          </span>
        </div>

        {/* Title & Subject/Chapter */}
        <div className="mb-1.5 text-xs font-bold text-teal-700 dark:text-teal-400">
          {challenge.subject} · {challenge.chapter}
        </div>
        <h3 className="mb-2 text-lg font-extrabold leading-snug text-slate-900 transition-colors group-hover:text-teal-700 dark:text-slate-50 dark:group-hover:text-teal-400">
          {challenge.title}
        </h3>

        <p className="mb-4 line-clamp-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
          {challenge.description}
        </p>

        {/* Metadata row: Question count, Publish status, Date added */}
        <div className="mt-auto space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800/80">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-3">
              {challenge.questionCount !== undefined && challenge.questionCount > 0 ? (
                <span className="inline-flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-300">
                  <HelpCircle className="h-3.5 w-3.5 text-teal-600 dark:text-teal-400" />
                  {toPersianDigits(challenge.questionCount)} سؤال
                </span>
              ) : (
                <span className="inline-flex items-center gap-1">
                  <FileText className="h-3.5 w-3.5 text-slate-400" />
                  ماژول تعاملی
                </span>
              )}

              <span
                className={`inline-flex items-center gap-1 font-medium ${
                  challenge.published
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {challenge.published ? 'منتشرشده' : 'پیش‌نویس'}
              </span>
            </div>

            <span className="inline-flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              {formatPersianDate(challenge.createdAt)}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onStart(challenge)}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-bold text-white shadow-sm shadow-teal-900/10 transition-all hover:bg-teal-800 active:scale-[0.99] cursor-pointer dark:bg-teal-600 dark:hover:bg-teal-500"
          >
            <span>شروع چالش</span>
            <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
          </button>
        </div>
      </div>
    </article>
  );
};
