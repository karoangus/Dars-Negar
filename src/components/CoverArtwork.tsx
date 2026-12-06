import React from 'react';
import {
  BookOpen,
  Compass,
  Landmark,
  Layers,
  Scale,
  Sparkles,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { CoverPreset } from '../domain/models';

interface CoverArtworkProps {
  thumbnail?: string;
  preset: CoverPreset;
  subject: string;
  chapter: string;
  className?: string;
}

const PRESET_STYLES: Record<
  CoverPreset,
  { gradient: string; patternColor: string; badgeBg: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  mediterranean: {
    gradient: 'from-slate-900 via-cyan-950 to-teal-800',
    patternColor: 'rgba(251, 191, 36, 0.18)',
    badgeBg: 'bg-amber-400/20 text-amber-200 border-amber-300/30',
    Icon: Landmark,
  },
  sociology: {
    gradient: 'from-teal-900 via-emerald-900 to-cyan-800',
    patternColor: 'rgba(94, 234, 212, 0.2)',
    badgeBg: 'bg-teal-300/20 text-teal-100 border-teal-300/30',
    Icon: Users,
  },
  economics: {
    gradient: 'from-amber-950 via-stone-900 to-amber-800',
    patternColor: 'rgba(252, 211, 77, 0.2)',
    badgeBg: 'bg-amber-300/20 text-amber-100 border-amber-300/30',
    Icon: TrendingUp,
  },
  emerald: {
    gradient: 'from-emerald-950 via-teal-900 to-emerald-700',
    patternColor: 'rgba(110, 231, 183, 0.18)',
    badgeBg: 'bg-emerald-300/20 text-emerald-100 border-emerald-300/30',
    Icon: BookOpen,
  },
  amber: {
    gradient: 'from-orange-950 via-amber-900 to-yellow-800',
    patternColor: 'rgba(253, 224, 71, 0.18)',
    badgeBg: 'bg-yellow-300/20 text-yellow-100 border-yellow-300/30',
    Icon: Compass,
  },
  indigo: {
    gradient: 'from-slate-950 via-indigo-950 to-blue-900',
    patternColor: 'rgba(165, 180, 252, 0.2)',
    badgeBg: 'bg-indigo-300/20 text-indigo-100 border-indigo-300/30',
    Icon: Layers,
  },
  rose: {
    gradient: 'from-rose-950 via-pink-950 to-rose-800',
    patternColor: 'rgba(253, 164, 175, 0.2)',
    badgeBg: 'bg-rose-300/20 text-rose-100 border-rose-300/30',
    Icon: Sparkles,
  },
  slate: {
    gradient: 'from-slate-900 via-slate-800 to-zinc-800',
    patternColor: 'rgba(203, 213, 225, 0.16)',
    badgeBg: 'bg-slate-300/20 text-slate-100 border-slate-300/30',
    Icon: Scale,
  },
};

export const CoverArtwork: React.FC<CoverArtworkProps> = ({
  thumbnail,
  preset,
  subject,
  chapter,
  className = 'h-44',
}) => {
  if (thumbnail && thumbnail.trim().length > 0) {
    return (
      <div className={`relative w-full overflow-hidden bg-slate-900 ${className}`}>
        <img
          src={thumbnail}
          alt={`${subject} - ${chapter}`}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent" />
        <div className="absolute bottom-3 right-3 flex items-center gap-2">
          <span className="rounded-lg bg-slate-950/70 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm border border-white/15">
            {subject} · {chapter}
          </span>
        </div>
      </div>
    );
  }

  const config = PRESET_STYLES[preset] ?? PRESET_STYLES.emerald;
  const Icon = config.Icon;

  return (
    <div
      className={`relative w-full overflow-hidden bg-gradient-to-br ${config.gradient} ${className}`}
    >
      {/* Subtle geometric ornament */}
      <svg
        className="absolute inset-0 h-full w-full opacity-90 transition-transform duration-500 group-hover:scale-105"
        viewBox="0 0 400 180"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <circle cx="65" cy="35" r="85" stroke={config.patternColor} strokeWidth="1.5" />
        <circle cx="65" cy="35" r="52" stroke={config.patternColor} strokeWidth="1.5" />
        <path
          d="M280 -20 L420 120 M240 -20 L400 140 M320 -20 L440 100"
          stroke={config.patternColor}
          strokeWidth="1.5"
        />
        <rect
          x="290"
          y="95"
          width="74"
          height="74"
          rx="16"
          transform="rotate(18 290 95)"
          stroke={config.patternColor}
          strokeWidth="1.5"
        />
      </svg>

      <div className="relative z-10 flex h-full flex-col justify-between p-4">
        <div className="flex items-start justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold backdrop-blur-xs ${config.badgeBg}`}
          >
            {subject}
          </span>
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white backdrop-blur-xs ring-1 ring-white/20">
            <Icon className="h-5 w-5" />
          </div>
        </div>

        <div className="flex items-end justify-between gap-2">
          <div className="text-right">
            <p className="text-xs font-medium text-white/75">{chapter}</p>
            <p className="text-[11px] text-white/55">ماژول مستقل تعاملی HTML</p>
          </div>
        </div>
      </div>
    </div>
  );
};
