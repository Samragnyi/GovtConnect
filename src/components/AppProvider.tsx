"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { usePathname } from "next/navigation";
import type { User, UserProfile } from "@/lib/types";
import {
  TRANSLATIONS,
  type HomeTranslations,
  type SupportedLanguage,
} from "@/lib/i18n";

interface ToastMessage {
  id: string;
  text: string;
  tone: "info" | "success" | "error";
}

interface AppContextValue {
  user: User | null;
  profile: UserProfile | null;
  authLoading: boolean;
  savedIds: string[];
  compareIds: string[];
  language: SupportedLanguage;
  t: HomeTranslations;
  canGoBackInternal: boolean;
  previousInternalUrl: string | null;
  popNavTrail: () => string | null;
  replaceCurrentTrailUrl: (url: string) => void;
  markBackNavigation: () => void;
  setLanguage: (lang: SupportedLanguage) => void;
  refreshAuth: () => Promise<void>;
  toggleSave: (schemeId: string) => Promise<void>;
  toggleCompare: (schemeId: string) => void;
  clearCompare: () => void;
  notify: (text: string, tone?: ToastMessage["tone"]) => void;
  logout: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

const LOCAL_SAVED_KEY = "gc_guest_saved_schemes";
const LOCAL_COMPARE_KEY = "gc_compare_schemes";
const LOCAL_LANG_KEY = "gc_language";
const SESSION_TRAIL_KEY = "gc_nav_trail";
const SESSION_SCROLL_KEY = "gc_scroll_positions";

function normalizeInternalUrl(raw: string): string {
  if (!raw || !raw.startsWith("/")) return "/";
  return raw;
}

function dedupeTrail(items: string[]): string[] {
  const out: string[] = [];
  for (const item of items) {
    const clean = normalizeInternalUrl(item);
    if (out.length === 0 || out[out.length - 1] !== clean) {
      out.push(clean);
    }
  }
  return out.slice(-25);
}

function readStoredScrollPositions(): Record<string, number> {
  try {
    const raw = sessionStorage.getItem(SESSION_SCROLL_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return {};
    const result: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (k.startsWith("/") && typeof v === "number" && Number.isFinite(v) && v >= 0) {
        result[k] = v;
      }
    }
    return result;
  } catch {
    return {};
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [language, setLanguageState] = useState<SupportedLanguage>("en");
  const [previousInternalUrl, setPreviousInternalUrl] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const navTrailRef = useRef<string[]>([]);
  const hasInitializedTrailRef = useRef(false);
  const prevPathnameRef = useRef<string | null>(null);
  const activeScrollUrlRef = useRef<string>("");
  const scrollPositionsRef = useRef<Record<string, number>>({});
  const pendingBackScrollRef = useRef(false);
  const isRestoringScrollRef = useRef(false);
  const scrollCleanupRef = useRef<(() => void) | null>(null);
  const canGoBackInternal = previousInternalUrl !== null;

  const notify = useCallback(
    (text: string, tone: ToastMessage["tone"] = "info") => {
      const id = `${Date.now()}-${Math.random()}`;
      setToasts((prev) => [...prev, { id, text, tone }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/auth/me", { cache: "no-store" });
      if (res.ok) {
        const data = (await res.json()) as {
          user: User | null;
          profile: UserProfile | null;
        };
        setUser(data.user);
        setProfile(data.profile);
        if (data.user) {
          const savedRes = await fetch("/api/saved", { cache: "no-store" });
          if (savedRes.ok) {
            const savedData = (await savedRes.json()) as {
              items: Array<{ scheme_id: string }>;
            };
            setSavedIds(savedData.items.map((i) => i.scheme_id));
          }
        } else {
          try {
            const raw = localStorage.getItem(LOCAL_SAVED_KEY);
            setSavedIds(raw ? (JSON.parse(raw) as string[]) : []);
          } catch {
            setSavedIds([]);
          }
        }
      }
    } catch {
      // Ignore network error during hydration
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function hydrate() {
      await refreshAuth();
      if (!active) return;
      try {
        const rawCompare = localStorage.getItem(LOCAL_COMPARE_KEY);
        if (rawCompare) {
          setCompareIds(JSON.parse(rawCompare) as string[]);
        }
        const rawLang = localStorage.getItem(LOCAL_LANG_KEY) as SupportedLanguage | null;
        if (rawLang && (rawLang === "en" || rawLang === "hi" || rawLang === "bn")) {
          setLanguageState(rawLang);
          document.documentElement.lang = rawLang;
        }
      } catch {
        // Ignore
      }
    }
    void hydrate();
    return () => {
      active = false;
    };
  }, [refreshAuth]);

  const commitTrail = useCallback((nextTrail: string[]) => {
    const normalized = dedupeTrail(nextTrail);
    navTrailRef.current = normalized;
    try {
      sessionStorage.setItem(SESSION_TRAIL_KEY, JSON.stringify(normalized));
    } catch {
      // Ignore storage errors
    }
    const nextPrev =
      normalized.length > 1 ? normalized[normalized.length - 2] : null;
    queueMicrotask(() => {
      setPreviousInternalUrl(nextPrev);
    });
  }, []);

  const syncTrailForUrl = useCallback(
    (currentUrl: string, isInitialMount: boolean) => {
      let trail = navTrailRef.current;

      if (isInitialMount) {
        const origin = window.location.origin;
        const referrer = document.referrer;
        const isExternalReferrer =
          Boolean(referrer) && !referrer.startsWith(origin);

        if (isExternalReferrer) {
          commitTrail([currentUrl]);
          return;
        }

        let storedTrail: string[] = [];
        try {
          const saved = sessionStorage.getItem(SESSION_TRAIL_KEY);
          const parsed = saved ? (JSON.parse(saved) as unknown) : null;
          if (Array.isArray(parsed)) {
            storedTrail = parsed.filter(
              (x): x is string => typeof x === "string" && x.startsWith("/")
            );
          }
        } catch {
          storedTrail = [];
        }

        if (storedTrail.length > 0) {
          trail = dedupeTrail(storedTrail);
          if (trail[trail.length - 1] !== currentUrl) {
            if (trail.length >= 2 && trail[trail.length - 2] === currentUrl) {
              trail = trail.slice(0, -1);
            } else {
              trail = [...trail, currentUrl];
            }
          }
          commitTrail(trail);
          return;
        }

        if (referrer && referrer.startsWith(origin)) {
          try {
            const refParsed = new URL(referrer);
            const refPath = `${refParsed.pathname}${refParsed.search}`;
            trail = refPath !== currentUrl ? [refPath, currentUrl] : [currentUrl];
            commitTrail(trail);
            return;
          } catch {
            // Fall through to direct entry
          }
        }

        commitTrail([currentUrl]);
        return;
      }

      if (trail.length >= 2 && trail[trail.length - 2] === currentUrl) {
        trail = trail.slice(0, -1);
      } else if (trail[trail.length - 1] !== currentUrl) {
        trail = [...trail, currentUrl];
      }
      commitTrail(trail);
    },
    [commitTrail]
  );

  const saveScrollPosition = useCallback((url: string, y: number) => {
    if (!url || !url.startsWith("/")) return;
    const clamped = Math.max(0, Math.round(y));
    const nextMap = { ...scrollPositionsRef.current, [url]: clamped };
    const keys = Object.keys(nextMap);
    if (keys.length > 30) {
      for (const oldKey of keys.slice(0, keys.length - 30)) {
        delete nextMap[oldKey];
      }
    }
    scrollPositionsRef.current = nextMap;
    try {
      sessionStorage.setItem(SESSION_SCROLL_KEY, JSON.stringify(nextMap));
    } catch {
      // Ignore storage errors
    }
  }, []);

  const markBackNavigation = useCallback(() => {
    pendingBackScrollRef.current = true;
    isRestoringScrollRef.current = true;
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    scrollPositionsRef.current = readStoredScrollPositions();

    const prevScrollRestoration =
      "scrollRestoration" in window.history
        ? window.history.scrollRestoration
        : null;
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }

    function onScroll() {
      if (isRestoringScrollRef.current || !activeScrollUrlRef.current) return;
      saveScrollPosition(activeScrollUrlRef.current, window.scrollY);
    }

    function onDocumentClickCapture(e: MouseEvent) {
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor || anchor.target === "_blank") return;
      try {
        const parsed = new URL(anchor.href, window.location.origin);
        if (parsed.origin !== window.location.origin) return;
        const nextUrl = `${parsed.pathname}${parsed.search}`;
        if (activeScrollUrlRef.current && nextUrl !== activeScrollUrlRef.current) {
          saveScrollPosition(activeScrollUrlRef.current, window.scrollY);
          // Pause scroll recording during transition so Next.js scroll-reset does not overwrite outgoing scrollY
          activeScrollUrlRef.current = "";
          pendingBackScrollRef.current = false;
          const timeoutMs = parsed.pathname === window.location.pathname ? 250 : 4000;
          window.setTimeout(() => {
            if (!activeScrollUrlRef.current) {
              activeScrollUrlRef.current = `${window.location.pathname}${window.location.search}`;
            }
          }, timeoutMs);
        }
      } catch {
        // Ignore invalid href
      }
    }

    function onPopState() {
      pendingBackScrollRef.current = true;
      isRestoringScrollRef.current = true;
      const currentUrl = `${window.location.pathname}${window.location.search}`;
      syncTrailForUrl(currentUrl, false);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("click", onDocumentClickCapture, true);
    window.addEventListener("popstate", onPopState);
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("click", onDocumentClickCapture, true);
      window.removeEventListener("popstate", onPopState);
      if (prevScrollRestoration && "scrollRestoration" in window.history) {
        window.history.scrollRestoration = prevScrollRestoration;
      }
    };
  }, [saveScrollPosition, syncTrailForUrl]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const currentUrl = `${pathname}${window.location.search}`;
    const isInitialMount = !hasInitializedTrailRef.current;
    hasInitializedTrailRef.current = true;
    syncTrailForUrl(currentUrl, isInitialMount);

    if (scrollCleanupRef.current) {
      scrollCleanupRef.current();
      scrollCleanupRef.current = null;
    }

    if (prevPathnameRef.current === null) {
      prevPathnameRef.current = pathname;
      activeScrollUrlRef.current = currentUrl;
      return;
    }

    const previousPath = prevPathnameRef.current;
    prevPathnameRef.current = pathname;
    if (previousPath === pathname) {
      activeScrollUrlRef.current = currentUrl;
      pendingBackScrollRef.current = false;
      isRestoringScrollRef.current = false;
      return;
    }

    const isBackNav = pendingBackScrollRef.current;
    pendingBackScrollRef.current = false;
    activeScrollUrlRef.current = currentUrl;

    const hash = window.location.hash;
    if (hash && hash.length > 1) {
      const targetId = decodeURIComponent(hash.slice(1));
      const rafId = window.requestAnimationFrame(() => {
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: "auto", block: "start" });
        }
        isRestoringScrollRef.current = false;
      });
      scrollCleanupRef.current = () => {
        window.cancelAnimationFrame(rafId);
        isRestoringScrollRef.current = false;
      };
      return;
    }

    if (isBackNav) {
      const storedMap =
        Object.keys(scrollPositionsRef.current).length > 0
          ? scrollPositionsRef.current
          : readStoredScrollPositions();
      const targetY = storedMap[currentUrl] ?? 0;

      if (targetY > 0) {
        isRestoringScrollRef.current = true;
        const applySavedScroll = () => {
          window.scrollTo({ top: targetY, left: 0, behavior: "instant" });
        };
        applySavedScroll();
        const raf1 = window.requestAnimationFrame(() => {
          applySavedScroll();
        });
        const timerId = window.setTimeout(() => {
          applySavedScroll();
          isRestoringScrollRef.current = false;
        }, 80);
        scrollCleanupRef.current = () => {
          window.cancelAnimationFrame(raf1);
          window.clearTimeout(timerId);
          isRestoringScrollRef.current = false;
        };
        return;
      }
    }

    // Forward navigation (or back navigation with no prior scroll offset): scroll immediately to top
    isRestoringScrollRef.current = true;
    const scrollToTop = () => {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      document.documentElement.scrollTop = 0;
    };
    scrollToTop();
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      scrollToTop();
      raf2 = window.requestAnimationFrame(() => {
        scrollToTop();
      });
    });
    const timerId = window.setTimeout(() => {
      scrollToTop();
      isRestoringScrollRef.current = false;
      saveScrollPosition(currentUrl, 0);
    }, 60);

    scrollCleanupRef.current = () => {
      window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
      window.clearTimeout(timerId);
      isRestoringScrollRef.current = false;
    };
  }, [pathname, saveScrollPosition, syncTrailForUrl]);

  const replaceCurrentTrailUrl = useCallback(
    (url: string) => {
      const clean = normalizeInternalUrl(url);
      const prevUrl = activeScrollUrlRef.current;
      if (prevUrl && prevUrl !== clean && typeof window !== "undefined") {
        const currentY =
          scrollPositionsRef.current[prevUrl] ?? window.scrollY ?? 0;
        activeScrollUrlRef.current = clean;
        saveScrollPosition(clean, currentY);
      } else {
        activeScrollUrlRef.current = clean;
      }

      const trail = navTrailRef.current;
      if (trail.length === 0) {
        commitTrail([clean]);
        return;
      }
      if (trail[trail.length - 1] === clean) return;
      commitTrail([...trail.slice(0, -1), clean]);
    },
    [commitTrail, saveScrollPosition]
  );

  const popNavTrail = useCallback((): string | null => {
    const trail = navTrailRef.current;
    if (trail.length <= 1) return null;
    const target = trail[trail.length - 2];
    commitTrail(trail.slice(0, -1));
    return target;
  }, [commitTrail]);

  const setLanguage = useCallback((lang: SupportedLanguage) => {
    setLanguageState(lang);
    if (typeof document !== "undefined") {
      document.documentElement.lang = lang;
    }
    try {
      localStorage.setItem(LOCAL_LANG_KEY, lang);
    } catch {
      // Ignore
    }
  }, []);

  const toggleSave = useCallback(
    async (schemeId: string) => {
      if (user) {
        const res = await fetch("/api/saved", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ scheme_id: schemeId }),
        });
        if (res.ok) {
          const data = (await res.json()) as { saved: boolean };
          setSavedIds((prev) =>
            data.saved
              ? Array.from(new Set([...prev, schemeId]))
              : prev.filter((id) => id !== schemeId)
          );
          notify(
            data.saved ? "Scheme saved to your account." : "Removed from saved schemes.",
            "success"
          );
        }
      } else {
        setSavedIds((prev) => {
          const exists = prev.includes(schemeId);
          const next = exists
            ? prev.filter((id) => id !== schemeId)
            : [...prev, schemeId];
          try {
            localStorage.setItem(LOCAL_SAVED_KEY, JSON.stringify(next));
          } catch {
            // Ignore
          }
          notify(
            exists
              ? "Removed from saved schemes."
              : "Saved in browser. Sign in to sync across devices.",
            "success"
          );
          return next;
        });
      }
    },
    [user, notify]
  );

  const toggleCompare = useCallback(
    (schemeId: string) => {
      setCompareIds((prev) => {
        const exists = prev.includes(schemeId);
        if (!exists && prev.length >= 4) {
          notify("You can compare up to 4 schemes side by side.", "error");
          return prev;
        }
        const next = exists
          ? prev.filter((id) => id !== schemeId)
          : [...prev, schemeId];
        try {
          localStorage.setItem(LOCAL_COMPARE_KEY, JSON.stringify(next));
        } catch {
          // Ignore
        }
        notify(
          exists ? "Removed from comparison." : "Added to Scheme Comparison.",
          "info"
        );
        return next;
      });
    },
    [notify]
  );

  const clearCompare = useCallback(() => {
    setCompareIds([]);
    try {
      localStorage.removeItem(LOCAL_COMPARE_KEY);
    } catch {
      // Ignore
    }
  }, []);

  const logout = useCallback(async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setProfile(null);
    setSavedIds([]);
    notify("Signed out safely.", "info");
  }, [notify]);

  return (
    <AppContext.Provider
      value={{
        user,
        profile,
        authLoading,
        savedIds,
        compareIds,
        language,
        t: TRANSLATIONS[language],
        canGoBackInternal,
        previousInternalUrl,
        popNavTrail,
        replaceCurrentTrailUrl,
        markBackNavigation,
        setLanguage,
        refreshAuth,
        toggleSave,
        toggleCompare,
        clearCompare,
        notify,
        logout,
      }}
    >
      {children}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-4 left-4 z-50 flex flex-col gap-2 max-w-sm"
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              className={`rounded-lg px-4 py-2.5 text-sm font-medium shadow-md border ${
                t.tone === "error"
                  ? "bg-red-50 text-red-900 border-red-200"
                  : t.tone === "success"
                  ? "bg-emerald-50 text-emerald-900 border-emerald-200"
                  : "bg-white text-[#0F2744] border-blue-200"
              }`}
            >
              {t.text}
            </div>
          ))}
        </div>
      )}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used inside AppProvider");
  }
  return ctx;
}
