import React, { useState } from 'react';
import {
  BookOpenCheck,
  Compass,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  UserCircle2,
  X,
} from 'lucide-react';
import { BrandLogo } from './BrandLogo';
import { useRouter } from '../state/RouterContext';
import { useTheme } from '../state/ThemeContext';
import { usePlatform } from '../state/PlatformContext';
import { toPersianDigits } from '../utils/formatters';

export const Header: React.FC = () => {
  const { route, navigate } = useRouter();
  const { theme, toggleTheme } = useTheme();
  const { publishedChallenges } = usePlatform();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navItems = [
    { label: 'صفحه اصلی', path: '/', active: route.name === 'home', icon: Compass },
    {
      label: 'فضای یادگیری',
      path: '/student',
      active: route.name === 'student',
      icon: UserCircle2,
    },
    {
      label: 'مستندات و راهنما',
      path: '/docs',
      active: route.name === 'docs',
      icon: BookOpenCheck,
    },
  ];

  const handleNav = (path: string) => {
    setMobileMenuOpen(false);
    navigate(path);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/85 backdrop-blur-md dark:border-slate-800/80 dark:bg-slate-950/85">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <button
          type="button"
          onClick={() => handleNav('/')}
          className="cursor-pointer rounded-xl text-right focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
        >
          <BrandLogo />
        </button>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1.5" aria-label="منوی اصلی">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.path}
                type="button"
                onClick={() => handleNav(item.path)}
                className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold transition-colors cursor-pointer ${
                  item.active
                    ? 'bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-900 dark:hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <span className="hidden lg:inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-semibold text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            {toPersianDigits(publishedChallenges.length)} چالش فعال
          </span>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? 'تغییر به حالت روشن' : 'تغییر به حالت تاریک'}
            title={theme === 'dark' ? 'حالت روشن' : 'حالت تاریک'}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition-colors hover:bg-slate-100 cursor-pointer dark:border-slate-800 dark:bg-slate-900 dark:text-amber-300 dark:hover:bg-slate-800"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => handleNav('/admin')}
            className={`hidden sm:inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition-all cursor-pointer ${
              route.name === 'admin'
                ? 'bg-slate-900 text-white shadow-sm dark:bg-teal-500 dark:text-slate-950'
                : 'border border-slate-300 bg-slate-900 text-white hover:bg-slate-800 dark:border-teal-500/40 dark:bg-teal-950/60 dark:text-teal-200 dark:hover:bg-teal-900/70'
            }`}
          >
            <ShieldCheck className="h-4 w-4" />
            <span>پنل مدیریت</span>
          </button>

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="باز کردن منو"
            className="flex md:hidden h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 cursor-pointer dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden dark:border-slate-800 dark:bg-slate-950">
          <div className="flex flex-col gap-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => handleNav(item.path)}
                  className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-right cursor-pointer ${
                    item.active
                      ? 'bg-teal-50 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-900'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => handleNav('/admin')}
              className="mt-1 flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white cursor-pointer dark:bg-teal-600"
            >
              <ShieldCheck className="h-4 w-4" />
              <span>ورود به پنل مدیریت چالش‌ها</span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
