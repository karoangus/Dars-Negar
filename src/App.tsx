import React from 'react';
import { ThemeProvider } from './state/ThemeContext';
import { RouterProvider, useRouter } from './state/RouterContext';
import { PlatformProvider, usePlatform } from './state/PlatformContext';
import type { IStorageRepository } from './storage/storageRepository';
import { Header } from './components/Header';
import { Footer } from './components/Footer';
import { ToastContainer } from './components/ToastContainer';
import { HomePage } from './pages/HomePage';
import { ChallengeRunnerPage } from './pages/ChallengeRunnerPage';
import { AdminPage } from './pages/AdminPage';
import { StudentSpacePage } from './pages/StudentSpacePage';
import { DocsPage } from './pages/DocsPage';

const AppShell: React.FC = () => {
  const { route } = useRouter();
  const { loading, error, refreshAll } = usePlatform();

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 dark:bg-slate-950">
        <div className="h-11 w-11 animate-spin rounded-full border-4 border-slate-200 border-t-teal-600 dark:border-slate-800 dark:border-t-teal-400" />
        <p className="text-sm font-bold text-slate-600 dark:text-slate-300">
          در حال راه‌اندازی هسته درس‌نگار (DarsNegar)...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center p-6 text-center bg-slate-50 dark:bg-slate-950">
        <div className="max-w-md rounded-3xl border border-rose-200 bg-white p-8 shadow-sm dark:border-rose-900 dark:bg-slate-900">
          <h1 className="text-lg font-extrabold text-rose-700 dark:text-rose-400">
            خطا در بارگذاری زیرساخت
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{error}</p>
          <button
            type="button"
            onClick={() => refreshAll()}
            className="mt-5 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white cursor-pointer"
          >
            تلاش مجدد
          </button>
        </div>
      </div>
    );
  }

  // Dedicated full-screen capable runner view without global header/footer clutter
  if (route.name === 'runner' && route.slug) {
    return (
      <>
        <ChallengeRunnerPage
          slug={route.slug}
          isAdminPreview={route.query.preview === '1'}
        />
        <ToastContainer />
      </>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Header />
      <main className="flex-1">
        {route.name === 'home' && <HomePage />}
        {route.name === 'admin' && <AdminPage />}
        {route.name === 'student' && <StudentSpacePage />}
        {route.name === 'docs' && <DocsPage />}
      </main>
      <Footer />
      <ToastContainer />
    </div>
  );
};

export const App: React.FC<{ repository?: IStorageRepository }> = ({ repository }) => {
  return (
    <ThemeProvider>
      <RouterProvider>
        <PlatformProvider repository={repository}>
          <AppShell />
        </PlatformProvider>
      </RouterProvider>
    </ThemeProvider>
  );
};

export default App;
