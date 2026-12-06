import React from 'react';

interface BrandLogoProps {
  compact?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ compact = false }) => {
  return (
    <div className="inline-flex items-center gap-3 select-none">
      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-600 via-teal-700 to-slate-900 text-white shadow-md shadow-teal-900/15 ring-1 ring-white/15">
        <svg
          viewBox="0 0 40 40"
          fill="none"
          className="h-6 w-6"
          aria-hidden="true"
        >
          <path
            d="M8 11C8 9.34315 9.34315 8 11 8H23C27.4183 8 31 11.5817 31 16V29C31 30.6569 29.6569 32 28 32H16C11.5817 32 8 28.4183 8 24V11Z"
            className="fill-teal-300/20 stroke-teal-200"
            strokeWidth="2.2"
          />
          <path
            d="M14 17H24M14 22H21"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          <circle cx="25.5" cy="12.5" r="2.8" className="fill-amber-400" />
        </svg>
      </div>
      {!compact && (
        <div className="flex flex-col leading-tight text-right">
          <div className="flex items-baseline gap-2">
            <span className="text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
              درس‌نگار
            </span>
            <span className="text-xs font-bold tracking-wider uppercase text-teal-700 dark:text-teal-400">
              DarsNegar
            </span>
          </div>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            پلتفرم ماژولار چالش‌های آموزشی
          </span>
        </div>
      )}
    </div>
  );
};
