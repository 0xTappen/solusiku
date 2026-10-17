"use client";

import React, { createContext, useContext, useEffect, useRef, useState, useTransition, useCallback } from "react";
import { usePathname, useSearchParams, useRouter } from "next/navigation";
import Image from "next/image";

interface NavigationLoadingContextValue {
  isLoading: boolean;
  startTransitionLoading: (targetUrl?: string) => void;
  stopLoading: () => void;
  durationMs: number;
}

const NavigationLoadingContext = createContext<NavigationLoadingContextValue>({
  isLoading: false,
  startTransitionLoading: () => {},
  stopLoading: () => {},
  durationMs: 3000,
});

export function useNavigationLoading() {
  return useContext(NavigationLoadingContext);
}

export function useAppRouter() {
  const router = useRouter();
  const { startTransitionLoading } = useNavigationLoading();

  return {
    ...router,
    push: (href: string, options?: any) => {
      startTransitionLoading(href);
      return router.push(href, options);
    },
    replace: (href: string, options?: any) => {
      startTransitionLoading(href);
      return router.replace(href, options);
    },
  };
}

// Configurable duration via env, defaults to 3000ms in dev/demo, 0 in production unless set
const DEFAULT_DURATION = 3000;

export function getConfiguredDuration(): number {
  if (typeof window === "undefined") return DEFAULT_DURATION;
  const envVal = process.env.NEXT_PUBLIC_PAGE_LOADING_DURATION;
  if (envVal !== undefined && envVal !== "") {
    const parsed = parseInt(envVal, 10);
    if (!Number.isNaN(parsed) && parsed >= 0) return parsed;
  }
  // If explicitly production build without explicit env override, default to 0
  if (process.env.NODE_ENV === "production") {
    return 0;
  }
  return DEFAULT_DURATION;
}

export function LoadingProgress({
  durationMs = DEFAULT_DURATION,
  active = true,
}: {
  durationMs?: number;
  active?: boolean;
}) {
  return (
    <div
      role="progressbar"
      aria-label="Progres memuat halaman"
      aria-valuemin={0}
      aria-valuemax={100}
      className="solusiku-progress-track"
    >
      <div
        className="solusiku-progress-bar"
        style={{
          animationDuration: `${Math.max(durationMs, 500)}ms`,
          animationPlayState: active ? "running" : "paused",
        }}
      />
    </div>
  );
}

export function GlobalLoadingScreen({
  active,
  durationMs = DEFAULT_DURATION,
}: {
  active: boolean;
  durationMs?: number;
}) {
  const [mounted, setMounted] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (active) {
      setMounted(true);
      // Small tick for fade-in
      const raf = requestAnimationFrame(() => setVisible(true));
      return () => cancelAnimationFrame(raf);
    } else {
      setVisible(false);
      const timer = setTimeout(() => {
        setMounted(false);
      }, 250); // Matches transition duration
      return () => clearTimeout(timer);
    }
  }, [active]);

  if (!mounted) return null;

  return (
    <div
      id="global-loading-screen"
      role="status"
      aria-live="polite"
      aria-atomic="true"
      aria-label="Menyiapkan halaman Solusiku"
      className={`solusiku-loading-overlay ${visible ? "visible" : ""}`}
    >
      <div className="solusiku-loading-card">
        <div className="solusiku-loading-brand">
          <Image
            src="/brand/solusiku-logo.png"
            alt="Solusiku"
            width={180}
            height={56}
            className="solusiku-loading-logo"
            priority
          />
        </div>

        <div className="solusiku-loading-spinner-wrap">
          <div className="solusiku-loading-spinner" aria-hidden="true" />
        </div>

        <div className="solusiku-loading-texts">
          <p className="solusiku-loading-title">Menyiapkan halaman...</p>
          <p className="solusiku-loading-subtitle">Mohon tunggu sebentar.</p>
        </div>

        <div className="solusiku-loading-bar-wrap">
          <LoadingProgress durationMs={durationMs} active={active} />
        </div>
      </div>
    </div>
  );
}

export function NavigationLoadingProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [durationMs, setDurationMs] = useState(DEFAULT_DURATION);
  const [isLoading, setIsLoading] = useState(false);
  const [, startTransition] = useTransition();

  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const routeReadyRef = useRef<boolean>(false);
  const minTimePassedRef = useRef<boolean>(false);
  const currentKeyRef = useRef<string>("");

  useEffect(() => {
    setDurationMs(getConfiguredDuration());
  }, []);

  const clearTimers = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const finishLoading = useCallback(() => {
    clearTimers();
    setIsLoading(false);
    routeReadyRef.current = false;
    minTimePassedRef.current = false;
  }, [clearTimers]);

  const startTransitionLoading = useCallback(
    (targetUrl?: string) => {
      // Check if target is same route without query changes
      if (typeof window !== "undefined" && targetUrl) {
        try {
          const currentUrl = new URL(window.location.href);
          const nextUrl = new URL(targetUrl, window.location.origin);
          if (
            nextUrl.pathname === currentUrl.pathname &&
            nextUrl.search === currentUrl.search &&
            nextUrl.hash !== currentUrl.hash
          ) {
            // Hash navigation on same page - don't trigger full loading
            return;
          }
          if (
            nextUrl.pathname === currentUrl.pathname &&
            nextUrl.search === currentUrl.search
          ) {
            // Exact same page - do not trigger
            return;
          }
        } catch {
          // If parse fails, proceed
        }
      }

      clearTimers();
      routeReadyRef.current = false;
      minTimePassedRef.current = false;
      setIsLoading(true);

      const duration = getConfiguredDuration();

      if (duration <= 0) {
        minTimePassedRef.current = true;
        return;
      }

      timerRef.current = setTimeout(() => {
        minTimePassedRef.current = true;
        if (routeReadyRef.current) {
          finishLoading();
        }
      }, duration);
    },
    [clearTimers, finishLoading]
  );

  const stopLoading = useCallback(() => {
    finishLoading();
  }, [finishLoading]);

  // Intercept anchor clicks gracefully without monkeypatching
  useEffect(() => {
    function handleGlobalClick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) {
        return;
      }

      // Find closest anchor
      let target = e.target as HTMLElement | null;
      while (target && target.tagName !== "A") {
        target = target.parentElement;
      }

      if (!target || target.tagName !== "A") return;

      const anchor = target as HTMLAnchorElement;
      const href = anchor.getAttribute("href");

      if (!href) return;
      if (href.startsWith("http://") || href.startsWith("https://") || href.startsWith("//")) {
        // External link
        try {
          const url = new URL(href, window.location.origin);
          if (url.origin !== window.location.origin) return;
        } catch {
          return;
        }
      }
      if (href.startsWith("mailto:") || href.startsWith("tel:") || href.startsWith("javascript:")) {
        return;
      }
      if (anchor.target && anchor.target !== "_self") {
        return;
      }
      if (anchor.hasAttribute("download")) {
        return;
      }

      // If it's a hash link on the current page e.g. #how-it-works or /#how-it-works
      const currentPath = window.location.pathname;
      if (href.startsWith("#")) {
        return;
      }
      if (href.startsWith("/#") && currentPath === "/") {
        return;
      }

      // Compare target url to current
      try {
        const dest = new URL(href, window.location.origin);
        if (dest.pathname === window.location.pathname && dest.search === window.location.search) {
          return;
        }
      } catch {
        // Ignore parse error
      }

      startTransition(() => {
        startTransitionLoading(href);
      });
    }

    function handlePopState() {
      // Browser Back / Forward
      startTransitionLoading();
    }

    document.addEventListener("click", handleGlobalClick, { capture: true });
    window.addEventListener("popstate", handlePopState);

    return () => {
      document.removeEventListener("click", handleGlobalClick, { capture: true });
      window.removeEventListener("popstate", handlePopState);
      clearTimers();
    };
  }, [clearTimers, startTransitionLoading]);

  // Detect route change completion
  const currentKey = `${pathname}?${searchParams?.toString() ?? ""}`;
  useEffect(() => {
    if (currentKeyRef.current === "") {
      currentKeyRef.current = currentKey;
      return;
    }

    if (currentKeyRef.current !== currentKey) {
      currentKeyRef.current = currentKey;
      routeReadyRef.current = true;

      // If min duration has elapsed, or duration is 0, finish immediately
      if (minTimePassedRef.current || getConfiguredDuration() <= 0) {
        finishLoading();
      }
    }
  }, [currentKey, finishLoading]);

  return (
    <NavigationLoadingContext.Provider
      value={{
        isLoading,
        startTransitionLoading,
        stopLoading,
        durationMs,
      }}
    >
      <GlobalLoadingScreen active={isLoading} durationMs={durationMs} />
      {children}
    </NavigationLoadingContext.Provider>
  );
}
