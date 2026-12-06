import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

export type RouteName = 'home' | 'runner' | 'admin' | 'student' | 'docs';

export interface ParsedRoute {
  name: RouteName;
  slug?: string;
  query: Record<string, string>;
  rawPath: string;
}

type NavigationGuardFn = (nextPath: string, proceed: () => void) => boolean;

interface RouterContextValue {
  route: ParsedRoute;
  navigate: (path: string, options?: { bypassGuard?: boolean }) => void;
  setNavigationGuard: (guard: NavigationGuardFn | null) => void;
}

const RouterContext = createContext<RouterContextValue | null>(null);

export function parseHashUrl(hashString: string): ParsedRoute {
  const cleaned = (hashString || '').replace(/^#/, '') || '/';
  const [pathnamePart, searchPart = ''] = cleaned.split('?');
  const path = pathnamePart.startsWith('/') ? pathnamePart : `/${pathnamePart}`;

  const query: Record<string, string> = {};
  if (searchPart) {
    const params = new URLSearchParams(searchPart);
    params.forEach((v, k) => {
      query[k] = v;
    });
  }

  if (path.startsWith('/challenge/')) {
    const slug = decodeURIComponent(path.slice('/challenge/'.length).replace(/\/+$/, ''));
    return { name: 'runner', slug, query, rawPath: cleaned };
  }
  if (path === '/admin' || path.startsWith('/admin/')) {
    return { name: 'admin', query, rawPath: cleaned };
  }
  if (path === '/student') {
    return { name: 'student', query, rawPath: cleaned };
  }
  if (path === '/docs') {
    return { name: 'docs', query, rawPath: cleaned };
  }
  return { name: 'home', query, rawPath: cleaned };
}

export const RouterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<ParsedRoute>(() =>
    parseHashUrl(typeof window !== 'undefined' ? window.location.hash : '#/')
  );
  const guardRef = useRef<NavigationGuardFn | null>(null);
  const currentHashRef = useRef<string>(
    typeof window !== 'undefined' ? window.location.hash || '#/' : '#/'
  );
  const ignoreNextHashChangeRef = useRef(false);

  const performNavigation = useCallback((path: string) => {
    const normalized = path.startsWith('/') ? path : `/${path}`;
    const targetHash = `#${normalized}`;
    currentHashRef.current = targetHash;
    ignoreNextHashChangeRef.current = true;
    if (typeof window !== 'undefined') {
      window.location.hash = targetHash;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    setRoute(parseHashUrl(targetHash));
  }, []);

  const navigate = useCallback(
    (path: string, options?: { bypassGuard?: boolean }) => {
      const normalized = path.startsWith('/') ? path : `/${path}`;
      if (!options?.bypassGuard && guardRef.current) {
        const shouldProceedImmediately = guardRef.current(normalized, () => {
          performNavigation(normalized);
        });
        if (!shouldProceedImmediately) return;
      }
      performNavigation(normalized);
    },
    [performNavigation]
  );

  useEffect(() => {
    const onHashChange = () => {
      if (ignoreNextHashChangeRef.current) {
        ignoreNextHashChangeRef.current = false;
        return;
      }
      const nextHash = window.location.hash || '#/';
      const nextPath = nextHash.replace(/^#/, '') || '/';
      if (guardRef.current && nextHash !== currentHashRef.current) {
        // Restore hash temporarily and ask guard
        const prevHash = currentHashRef.current;
        ignoreNextHashChangeRef.current = true;
        window.location.hash = prevHash;
        const ok = guardRef.current(nextPath, () => {
          performNavigation(nextPath);
        });
        if (ok) {
          performNavigation(nextPath);
        }
        return;
      }
      currentHashRef.current = nextHash;
      setRoute(parseHashUrl(nextHash));
    };

    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [performNavigation]);

  const setNavigationGuard = useCallback((guard: NavigationGuardFn | null) => {
    guardRef.current = guard;
  }, []);

  return (
    <RouterContext.Provider value={{ route, navigate, setNavigationGuard }}>
      {children}
    </RouterContext.Provider>
  );
};

export function useRouter(): RouterContextValue {
  const ctx = useContext(RouterContext);
  if (!ctx) throw new Error('useRouter must be used inside RouterProvider');
  return ctx;
}
