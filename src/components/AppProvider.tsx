"use client";

import React, {
  Suspense,
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import type { User, UserProfile } from "@/lib/types";
import {
  TRANSLATIONS,
  getUi,
  type FullUiDictionary,
  type HomeTranslations,
  type SupportedLanguage,
} from "@/lib/i18n";
import {
  type NavEntry,
  type NavSessionState,
  buildFullUrl,
  normalizeInternalUrl,
  readEntryUiStateMap,
  readNavSession,
  writeEntryUiStateMap,
  writeNavSession,
} from "@/lib/navigation";

interface ToastMessage {
  id: string;
  text: string;
  tone: "info" | "success" | "error";
}

interface AuthRefreshResult {
  user: User | null;
  profile: UserProfile | null;
  ok: boolean;
}

interface AppContextValue {
  user: User | null;
  profile: UserProfile | null;
  authLoading: boolean;
  authError: string | null;
  savedIds: string[];
  compareIds: string[];
  language: SupportedLanguage;
  simplifiedMode: boolean;
  t: HomeTranslations;
  ui: FullUiDictionary;
  canGoBackInternal: boolean;
  previousInternalUrl: string | null;
  currentNavId: string | null;
  isClientHydrated: boolean;
  popNavTrail: () => string | null;
  replaceCurrentTrailUrl: (url: string) => void;
  markBackNavigation: () => void;
  navigateBack: (fallbackHref: string) => void;
  getEntryPageState: <T>(namespace: string) => T | null;
  setEntryPageState: <T>(namespace: string, value: T) => void;
  setLanguage: (lang: SupportedLanguage) => void;
  setSimplifiedMode: (enabled: boolean) => void;
  toggleSimplifiedMode: () => void;
  refreshAuth: () => Promise<AuthRefreshResult>;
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
const LOCAL_SIMPLIFIED_KEY = "gc_simplified_mode";

function readHistoryNavId(): string | null {
  if (typeof window === "undefined") return null;
  const st = window.history.state as { __gcNavId?: unknown } | null;
  return st && typeof st.__gcNavId === "string" && st.__gcNavId.length > 0
    ? st.__gcNavId
    : null;
}

function getNavigationType(): string {
  if (typeof window === "undefined" || typeof performance === "undefined") {
    return "navigate";
  }
  const entries = performance.getEntriesByType("navigation");
  const first = entries[0] as PerformanceNavigationTiming | undefined;
  return first?.type || "navigate";
}

function RouteCommitWatcher({
  onRouteCommit,
}: {
  onRouteCommit: (fullUrl: string) => void;
}) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const query = searchParams.toString();
  const fullUrl = buildFullUrl(pathname || "/", query);

  useLayoutEffect(() => {
    onRouteCommit(fullUrl);
  }, [fullUrl, onRouteCommit]);

  return null;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [language, setLanguageState] = useState<SupportedLanguage>("en");
  const [simplifiedMode, setSimplifiedModeState] = useState<boolean>(false);
  const [previousInternalUrl, setPreviousInternalUrl] = useState<string | null>(
    null
  );
  const [currentNavId, setCurrentNavId] = useState<string | null>(null);
  const [isClientHydrated, setIsClientHydrated] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const authSeqRef = useRef(0);
  const languageRef = useRef<SupportedLanguage>("en");
  const sessionRef = useRef<NavSessionState | null>(null);
  const entryUiStateRef = useRef<Record<string, Record<string, unknown>>>({});
  const isTransitioningRef = useRef(false);
  const isRestoringScrollRef = useRef(false);
  const pendingPopStateRef = useRef(false);
  const popTargetIdRef = useRef<string | null>(null);
  const manualRestoreTargetIdRef = useRef<string | null>(null);
  const lastCommittedUrlRef = useRef<string | null>(null);
  const scrollCleanupRef = useRef<(() => void) | null>(null);
  const transitionSafetyTimerRef = useRef<number | null>(null);
  const rawPushStateRef = useRef<History["pushState"] | null>(null);
  const rawReplaceStateRef = useRef<History["replaceState"] | null>(null);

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

  const refreshAuth = useCallback(async (): Promise<AuthRefreshResult> => {
    const seq = ++authSeqRef.current;
    try {
      const res = await fetch("/api/auth/me", {
        cache: "no-store",
        credentials: "same-origin",
      });
      if (!res.ok) {
        if (seq === authSeqRef.current) {
          const lang = languageRef.current;
          setAuthError(
            lang === "hi"
              ? "अभी आपका सत्र सत्यापित नहीं हो सका। कृपया पुनः प्रयास करें।"
              : lang === "bn"
              ? "এই মুহূর্তে আপনার সেশন যাচাই করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।"
              : "Unable to verify your session right now. Please retry."
          );
        }
        return { user: null, profile: null, ok: false };
      }

      const data = (await res.json()) as {
        user: User | null;
        profile: UserProfile | null;
      };

      if (seq !== authSeqRef.current) {
        return { user: data.user, profile: data.profile, ok: true };
      }

      setAuthError(null);
      setUser(data.user);
      setProfile(data.profile);

      if (data.user) {
        let hasStoredLang = false;
        try {
          const existing = localStorage.getItem(LOCAL_LANG_KEY);
          hasStoredLang = existing === "en" || existing === "hi" || existing === "bn";
        } catch {
          hasStoredLang = false;
        }
        if (
          !hasStoredLang &&
          (data.user.preferred_language === "en" ||
            data.user.preferred_language === "hi" ||
            data.user.preferred_language === "bn")
        ) {
          languageRef.current = data.user.preferred_language;
          setLanguageState(data.user.preferred_language);
          if (typeof document !== "undefined") {
            document.documentElement.lang = data.user.preferred_language;
          }
          try {
            localStorage.setItem(LOCAL_LANG_KEY, data.user.preferred_language);
          } catch {
            // Ignore
          }
        }
        const savedRes = await fetch("/api/saved", {
          cache: "no-store",
          credentials: "same-origin",
        });
        if (savedRes.ok && seq === authSeqRef.current) {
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

      return { user: data.user, profile: data.profile, ok: true };
    } catch {
      if (seq === authSeqRef.current) {
        setAuthError(getUi(languageRef.current).common.networkError);
      }
      return { user: null, profile: null, ok: false };
    } finally {
      if (seq === authSeqRef.current) {
        setAuthLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function hydrate() {
      await Promise.resolve();
      if (!active) return;
      try {
        const rawCompare = localStorage.getItem(LOCAL_COMPARE_KEY);
        if (rawCompare) {
          setCompareIds(JSON.parse(rawCompare) as string[]);
        }
        const rawLang = localStorage.getItem(
          LOCAL_LANG_KEY
        ) as SupportedLanguage | null;
        if (
          rawLang &&
          (rawLang === "en" || rawLang === "hi" || rawLang === "bn")
        ) {
          languageRef.current = rawLang;
          setLanguageState(rawLang);
          document.documentElement.lang = rawLang;
        }
        const rawSimplified = localStorage.getItem(LOCAL_SIMPLIFIED_KEY);
        if (rawSimplified === "true") {
          setSimplifiedModeState(true);
          document.documentElement.classList.add("gc-simplified");
        }
      } catch {
        // Ignore
      }
      await refreshAuth();
    }
    void hydrate();
    return () => {
      active = false;
    };
  }, [refreshAuth]);

  const stampHistoryNavId = useCallback((navId: string) => {
    if (typeof window === "undefined") return;
    const currentState =
      window.history.state && typeof window.history.state === "object"
        ? (window.history.state as Record<string, unknown>)
        : {};
    if (currentState.__gcNavId === navId) return;
    const replaceFn =
      rawReplaceStateRef.current ||
      window.history.replaceState.bind(window.history);
    try {
      replaceFn(
        { ...currentState, __gcNavId: navId },
        "",
        window.location.href
      );
    } catch {
      // Ignore History API exceptions
    }
  }, []);

  const syncDerivedNavState = useCallback((session: NavSessionState) => {
    const prev =
      session.currentIndex > 0
        ? session.entries[session.currentIndex - 1]?.url ?? null
        : null;
    const activeId = session.entries[session.currentIndex]?.id ?? null;
    queueMicrotask(() => {
      setPreviousInternalUrl(prev);
      setCurrentNavId(activeId);
    });
  }, []);

  const persistSession = useCallback(
    (session: NavSessionState) => {
      sessionRef.current = session;
      writeNavSession(session);
      syncDerivedNavState(session);
    },
    [syncDerivedNavState]
  );

  const snapshotCurrentScroll = useCallback((y: number) => {
    const session = sessionRef.current;
    if (!session) return;
    const activeEntry = session.entries[session.currentIndex];
    if (!activeEntry) return;
    const clamped = Math.max(0, Math.round(y));
    if (activeEntry.scrollY === clamped) return;
    activeEntry.scrollY = clamped;
    writeNavSession(session);
  }, []);

  const cancelScrollObservers = useCallback(() => {
    if (scrollCleanupRef.current) {
      scrollCleanupRef.current();
      scrollCleanupRef.current = null;
    }
  }, []);

  const applyPrePaintScrollTop = useCallback(() => {
    cancelScrollObservers();
    isRestoringScrollRef.current = true;
    const snapTop = () => {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" });
      document.documentElement.scrollTop = 0;
    };
    snapTop();

    const rafId = window.requestAnimationFrame(() => {
      if (window.scrollY > 0) {
        snapTop();
      }
      isRestoringScrollRef.current = false;
    });

    scrollCleanupRef.current = () => {
      window.cancelAnimationFrame(rafId);
      isRestoringScrollRef.current = false;
    };
  }, [cancelScrollObservers]);

  const applyPrePaintScrollRestore = useCallback(
    (targetY: number) => {
      cancelScrollObservers();
      const clampedTarget = Math.max(0, Math.round(targetY));
      if (clampedTarget === 0) {
        applyPrePaintScrollTop();
        return;
      }

      isRestoringScrollRef.current = true;

      const getMaxScroll = () =>
        Math.max(
          0,
          document.documentElement.scrollHeight - window.innerHeight
        );

      const applyNow = (): boolean => {
        const maxY = getMaxScroll();
        const nextY = Math.min(clampedTarget, maxY);
        window.scrollTo({ top: nextY, left: 0, behavior: "instant" });
        return maxY >= clampedTarget;
      };

      // Synchronous pre-paint placement
      const reachedImmediately = applyNow();

      if (reachedImmediately) {
        // Verify on first animation frame that Next.js did not reset scroll
        const rafId = window.requestAnimationFrame(() => {
          if (Math.abs(window.scrollY - clampedTarget) > 2) {
            applyNow();
          }
          isRestoringScrollRef.current = false;
        });
        scrollCleanupRef.current = () => {
          window.cancelAnimationFrame(rafId);
          isRestoringScrollRef.current = false;
        };
        return;
      }

      // Async / dynamically expanding content: follow layout height growth cleanly without timer delays
      let cleaned = false;
      let resizeObserver: ResizeObserver | null = null;
      let mutationObserver: MutationObserver | null = null;
      let safetyTimer: number | null = null;

      const cleanup = () => {
        if (cleaned) return;
        cleaned = true;
        resizeObserver?.disconnect();
        mutationObserver?.disconnect();
        if (safetyTimer !== null) {
          window.clearTimeout(safetyTimer);
        }
        window.removeEventListener("wheel", onUserInput);
        window.removeEventListener("touchstart", onUserInput);
        window.removeEventListener("pointerdown", onUserInput);
        window.removeEventListener("keydown", onUserKey);
        isRestoringScrollRef.current = false;
      };

      const onUserInput = () => cleanup();
      const onUserKey = (e: KeyboardEvent) => {
        if (
          [
            "ArrowDown",
            "ArrowUp",
            "PageDown",
            "PageUp",
            "Space",
            "Home",
            "End",
          ].includes(e.code)
        ) {
          cleanup();
        }
      };

      const checkAndApply = () => {
        if (cleaned) return;
        const done = applyNow();
        if (done) {
          cleanup();
        }
      };

      window.addEventListener("wheel", onUserInput, { passive: true });
      window.addEventListener("touchstart", onUserInput, { passive: true });
      window.addEventListener("pointerdown", onUserInput, { passive: true });
      window.addEventListener("keydown", onUserKey, { passive: true });

      if (typeof ResizeObserver !== "undefined") {
        resizeObserver = new ResizeObserver(checkAndApply);
        resizeObserver.observe(document.documentElement);
        if (document.body) {
          resizeObserver.observe(document.body);
        }
      }
      if (typeof MutationObserver !== "undefined") {
        mutationObserver = new MutationObserver(checkAndApply);
        const mainEl = document.getElementById("main-content") || document.body;
        if (mainEl) {
          mutationObserver.observe(mainEl, {
            childList: true,
            subtree: true,
          });
        }
      }

      safetyTimer = window.setTimeout(cleanup, 2000);

      scrollCleanupRef.current = cleanup;
    },
    [applyPrePaintScrollTop, cancelScrollObservers]
  );

  // Install global History / Scroll / Popstate / Click listeners once
  useLayoutEffect(() => {
    if (typeof window === "undefined") return;

    entryUiStateRef.current = readEntryUiStateMap();

    const prevScrollRestoration =
      "scrollRestoration" in window.history
        ? window.history.scrollRestoration
        : null;
    if ("scrollRestoration" in window.history) {
      window.history.scrollRestoration = "manual";
    }

    const origPush = window.history.pushState.bind(window.history);
    const origReplace = window.history.replaceState.bind(window.history);
    rawPushStateRef.current = origPush;
    rawReplaceStateRef.current = origReplace;

    // Initialize session stack synchronously before first paint
    const currentUrl = buildFullUrl(
      window.location.pathname,
      window.location.search
    );
    const historyNavId = readHistoryNavId();
    const navType = getNavigationType();
    const origin = window.location.origin;
    const referrer = document.referrer;
    const isExternalReferrer =
      Boolean(referrer) && !referrer.startsWith(origin);
    const isSameOriginReferrer =
      Boolean(referrer) && referrer.startsWith(origin);
    const stored = readNavSession();

    let initialSession: NavSessionState;
    let initialRestoreScrollY: number | null = null;

    if (historyNavId && stored) {
      const matchedIdx = stored.entries.findIndex((e) => e.id === historyNavId);
      if (matchedIdx !== -1) {
        const nextEntries = [...stored.entries];
        nextEntries[matchedIdx] = {
          ...nextEntries[matchedIdx],
          url: currentUrl,
        };
        initialSession = {
          entries: nextEntries,
          currentIndex: matchedIdx,
          nextSeq: stored.nextSeq,
        };
        if (navType === "reload" || navType === "back_forward") {
          initialRestoreScrollY = nextEntries[matchedIdx].scrollY;
        }
      } else {
        const newId = `gc_${stored.nextSeq}`;
        const nextEntries: NavEntry[] = [
          ...stored.entries.slice(0, stored.currentIndex + 1),
          { id: newId, url: currentUrl, scrollY: 0 },
        ];
        initialSession = {
          entries: nextEntries,
          currentIndex: nextEntries.length - 1,
          nextSeq: stored.nextSeq + 1,
        };
      }
    } else if (isExternalReferrer) {
      initialSession = {
        entries: [{ id: "gc_1", url: currentUrl, scrollY: 0 }],
        currentIndex: 0,
        nextSeq: 2,
      };
    } else if (
      (navType === "reload" || navType === "back_forward") &&
      stored
    ) {
      let matchedIdx = -1;
      for (let i = stored.entries.length - 1; i >= 0; i--) {
        if (stored.entries[i].url === currentUrl) {
          matchedIdx = i;
          break;
        }
      }
      if (matchedIdx !== -1) {
        initialSession = {
          ...stored,
          currentIndex: matchedIdx,
        };
        initialRestoreScrollY = stored.entries[matchedIdx].scrollY;
      } else {
        const newId = `gc_${stored.nextSeq}`;
        const nextEntries = [
          ...stored.entries,
          { id: newId, url: currentUrl, scrollY: 0 },
        ];
        initialSession = {
          entries: nextEntries,
          currentIndex: nextEntries.length - 1,
          nextSeq: stored.nextSeq + 1,
        };
      }
    } else if (isSameOriginReferrer && stored) {
      const active = stored.entries[stored.currentIndex];
      if (active && active.url === currentUrl) {
        initialSession = stored;
      } else {
        const newId = `gc_${stored.nextSeq}`;
        const nextEntries = [
          ...stored.entries.slice(0, stored.currentIndex + 1),
          { id: newId, url: currentUrl, scrollY: 0 },
        ];
        initialSession = {
          entries: nextEntries,
          currentIndex: nextEntries.length - 1,
          nextSeq: stored.nextSeq + 1,
        };
      }
    } else if (isSameOriginReferrer && !stored) {
      let refUrl = "/";
      try {
        const parsedRef = new URL(referrer);
        refUrl = buildFullUrl(parsedRef.pathname, parsedRef.search);
      } catch {
        refUrl = "/";
      }
      if (refUrl !== currentUrl) {
        initialSession = {
          entries: [
            { id: "gc_1", url: refUrl, scrollY: 0 },
            { id: "gc_2", url: currentUrl, scrollY: 0 },
          ],
          currentIndex: 1,
          nextSeq: 3,
        };
      } else {
        initialSession = {
          entries: [{ id: "gc_1", url: currentUrl, scrollY: 0 }],
          currentIndex: 0,
          nextSeq: 2,
        };
      }
    } else {
      // Direct URL visit / bookmark / new tab without referrer
      initialSession = {
        entries: [{ id: "gc_1", url: currentUrl, scrollY: 0 }],
        currentIndex: 0,
        nextSeq: 2,
      };
    }

    lastCommittedUrlRef.current = currentUrl;
    persistSession(initialSession);
    const activeEntry = initialSession.entries[initialSession.currentIndex];
    if (activeEntry) {
      stampHistoryNavId(activeEntry.id);
    }

    if (initialRestoreScrollY !== null && initialRestoreScrollY > 0) {
      applyPrePaintScrollRestore(initialRestoreScrollY);
    }

    queueMicrotask(() => {
      setIsClientHydrated(true);
    });

    // Patch pushState to snapshot outgoing scroll before any programmatic router.push or Link push
    window.history.pushState = function patchedPushState(
      data: unknown,
      unused: string,
      url?: string | URL | null
    ) {
      if (!isTransitioningRef.current && !isRestoringScrollRef.current) {
        snapshotCurrentScroll(window.scrollY);
      }
      pendingPopStateRef.current = false;
      popTargetIdRef.current = null;
      isTransitioningRef.current = true;
      isRestoringScrollRef.current = false;

      if (transitionSafetyTimerRef.current !== null) {
        window.clearTimeout(transitionSafetyTimerRef.current);
      }
      transitionSafetyTimerRef.current = window.setTimeout(() => {
        transitionSafetyTimerRef.current = null;
        isTransitioningRef.current = false;
      }, 2500);

      return origPush(data, unused, url);
    };

    function onScroll() {
      if (isTransitioningRef.current || isRestoringScrollRef.current) return;
      snapshotCurrentScroll(window.scrollY);
    }

    function onDocumentClickCapture(e: MouseEvent) {
      if (
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      ) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (
        !anchor ||
        anchor.target === "_blank" ||
        anchor.hasAttribute("download")
      ) {
        return;
      }
      try {
        const parsed = new URL(anchor.href, window.location.origin);
        if (parsed.origin !== window.location.origin) return;
        const nextUrl = buildFullUrl(parsed.pathname, parsed.search);
        const currentPathSearch = buildFullUrl(
          window.location.pathname,
          window.location.search
        );
        if (nextUrl !== currentPathSearch) {
          snapshotCurrentScroll(window.scrollY);
          isTransitioningRef.current = true;
          pendingPopStateRef.current = false;
          if (transitionSafetyTimerRef.current !== null) {
            window.clearTimeout(transitionSafetyTimerRef.current);
          }
          transitionSafetyTimerRef.current = window.setTimeout(() => {
            transitionSafetyTimerRef.current = null;
            isTransitioningRef.current = false;
          }, 2500);
        }
      } catch {
        // Ignore invalid href
      }
    }

    function onPopState() {
      const session = sessionRef.current;
      const targetUrl = buildFullUrl(
        window.location.pathname,
        window.location.search
      );
      const stateNavId = readHistoryNavId();

      // Same pathname+search hash popstate does not trigger RouteCommitWatcher
      if (lastCommittedUrlRef.current === targetUrl) {
        pendingPopStateRef.current = false;
        isTransitioningRef.current = false;
        isRestoringScrollRef.current = false;
        return;
      }

      pendingPopStateRef.current = true;
      popTargetIdRef.current = stateNavId;
      isTransitioningRef.current = true;
      isRestoringScrollRef.current = true;

      if (session) {
        let targetIdx = stateNavId
          ? session.entries.findIndex((e) => e.id === stateNavId)
          : -1;

        if (targetIdx === -1) {
          if (
            session.currentIndex > 0 &&
            session.entries[session.currentIndex - 1]?.url === targetUrl
          ) {
            targetIdx = session.currentIndex - 1;
          } else if (
            session.currentIndex + 1 < session.entries.length &&
            session.entries[session.currentIndex + 1]?.url === targetUrl
          ) {
            targetIdx = session.currentIndex + 1;
          }
        }

        if (targetIdx !== -1) {
          const nextSession: NavSessionState = {
            ...session,
            currentIndex: targetIdx,
          };
          persistSession(nextSession);
          popTargetIdRef.current = nextSession.entries[targetIdx].id;
        }
      }
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("click", onDocumentClickCapture, true);
    window.addEventListener("popstate", onPopState);

    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("click", onDocumentClickCapture, true);
      window.removeEventListener("popstate", onPopState);
      window.history.pushState = origPush;
      rawPushStateRef.current = null;
      rawReplaceStateRef.current = null;
      if (transitionSafetyTimerRef.current !== null) {
        window.clearTimeout(transitionSafetyTimerRef.current);
      }
      cancelScrollObservers();
      if (prevScrollRestoration && "scrollRestoration" in window.history) {
        window.history.scrollRestoration = prevScrollRestoration;
      }
    };
  }, [
    applyPrePaintScrollRestore,
    cancelScrollObservers,
    persistSession,
    snapshotCurrentScroll,
    stampHistoryNavId,
  ]);

  const handleRouteCommit = useCallback(
    (fullUrl: string) => {
      if (typeof window === "undefined") return;
      const session = sessionRef.current;
      if (!session) return;

      if (transitionSafetyTimerRef.current !== null) {
        window.clearTimeout(transitionSafetyTimerRef.current);
        transitionSafetyTimerRef.current = null;
      }

      // Skip initial mount commit (handled synchronously in mount useLayoutEffect)
      if (
        lastCommittedUrlRef.current === fullUrl &&
        !pendingPopStateRef.current &&
        !manualRestoreTargetIdRef.current
      ) {
        isTransitioningRef.current = false;
        return;
      }

      lastCommittedUrlRef.current = fullUrl;
      const stateNavId = readHistoryNavId();
      const activeEntry = session.entries[session.currentIndex];

      // Case 1: Popstate (Browser Back/Forward or Website BackButton -> router.back)
      if (pendingPopStateRef.current) {
        const targetId = popTargetIdRef.current || stateNavId;
        let targetIdx = targetId
          ? session.entries.findIndex((e) => e.id === targetId)
          : session.currentIndex;
        if (targetIdx === -1) {
          targetIdx = session.currentIndex;
        }

        const updatedEntries = [...session.entries];
        updatedEntries[targetIdx] = {
          ...updatedEntries[targetIdx],
          url: fullUrl,
        };
        const nextSession: NavSessionState = {
          ...session,
          entries: updatedEntries,
          currentIndex: targetIdx,
        };
        persistSession(nextSession);
        stampHistoryNavId(updatedEntries[targetIdx].id);

        pendingPopStateRef.current = false;
        popTargetIdRef.current = null;
        isTransitioningRef.current = false;

        const targetScrollY = updatedEntries[targetIdx].scrollY ?? 0;
        applyPrePaintScrollRestore(targetScrollY);
        return;
      }

      // Case 2: Manual fallback back restoration (when router.back fallback triggered router.push)
      if (manualRestoreTargetIdRef.current) {
        const targetId = manualRestoreTargetIdRef.current;
        manualRestoreTargetIdRef.current = null;
        const targetIdx = session.entries.findIndex((e) => e.id === targetId);
        if (targetIdx !== -1) {
          const updatedEntries = [...session.entries];
          updatedEntries[targetIdx] = {
            ...updatedEntries[targetIdx],
            url: fullUrl,
          };
          const nextSession: NavSessionState = {
            ...session,
            entries: updatedEntries,
            currentIndex: targetIdx,
          };
          persistSession(nextSession);
          stampHistoryNavId(targetId);
          isTransitioningRef.current = false;
          applyPrePaintScrollRestore(updatedEntries[targetIdx].scrollY ?? 0);
          return;
        }
      }

      // Case 3: In-place replaceState (e.g., query filter update on same history entry)
      if (stateNavId && activeEntry && stateNavId === activeEntry.id) {
        if (activeEntry.url !== fullUrl) {
          const updatedEntries = [...session.entries];
          updatedEntries[session.currentIndex] = {
            ...activeEntry,
            url: fullUrl,
          };
          persistSession({ ...session, entries: updatedEntries });
        }
        isTransitioningRef.current = false;
        return;
      }

      // Case 4: Browser Back/Forward triggered via non-popstate or missed popstate where stateNavId already belongs to another entry
      if (stateNavId) {
        const existingIdx = session.entries.findIndex(
          (e) => e.id === stateNavId
        );
        if (existingIdx !== -1 && existingIdx !== session.currentIndex) {
          const updatedEntries = [...session.entries];
          updatedEntries[existingIdx] = {
            ...updatedEntries[existingIdx],
            url: fullUrl,
          };
          persistSession({
            ...session,
            entries: updatedEntries,
            currentIndex: existingIdx,
          });
          isTransitioningRef.current = false;
          applyPrePaintScrollRestore(updatedEntries[existingIdx].scrollY ?? 0);
          return;
        }
      }

      // Case 5: Brand-new Forward Navigation
      const newId = `gc_${session.nextSeq}`;
      const baseEntries = session.entries.slice(0, session.currentIndex + 1);
      const nextEntries: NavEntry[] = [
        ...baseEntries,
        { id: newId, url: fullUrl, scrollY: 0 },
      ];
      const nextSession: NavSessionState = {
        entries: nextEntries,
        currentIndex: nextEntries.length - 1,
        nextSeq: session.nextSeq + 1,
      };
      persistSession(nextSession);
      stampHistoryNavId(newId);
      isTransitioningRef.current = false;

      const hash = window.location.hash;
      if (hash && hash.length > 1) {
        const targetId = decodeURIComponent(hash.slice(1));
        const el = document.getElementById(targetId);
        if (el) {
          el.scrollIntoView({ behavior: "auto", block: "start" });
          isRestoringScrollRef.current = false;
          return;
        }
      }

      applyPrePaintScrollTop();
    },
    [
      applyPrePaintScrollRestore,
      applyPrePaintScrollTop,
      persistSession,
      stampHistoryNavId,
    ]
  );

  const replaceCurrentTrailUrl = useCallback(
    (url: string) => {
      const clean = normalizeInternalUrl(url);
      lastCommittedUrlRef.current = clean;
      const session = sessionRef.current;
      if (!session) return;
      const activeEntry = session.entries[session.currentIndex];
      if (!activeEntry || activeEntry.url === clean) return;
      const updatedEntries = [...session.entries];
      updatedEntries[session.currentIndex] = {
        ...activeEntry,
        url: clean,
      };
      persistSession({ ...session, entries: updatedEntries });
    },
    [persistSession]
  );

  const markBackNavigation = useCallback(() => {
    pendingPopStateRef.current = true;
    isTransitioningRef.current = true;
    isRestoringScrollRef.current = true;
  }, []);

  const popNavTrail = useCallback((): string | null => {
    const session = sessionRef.current;
    if (!session || session.currentIndex <= 0) return null;
    return session.entries[session.currentIndex - 1]?.url ?? null;
  }, []);

  const navigateBack = useCallback(
    (fallbackHref: string) => {
      if (typeof window === "undefined") {
        router.push(fallbackHref);
        return;
      }

      const session = sessionRef.current;
      if (session && session.currentIndex > 0) {
        const prevEntry = session.entries[session.currentIndex - 1];
        if (!prevEntry) {
          router.push(fallbackHref);
          return;
        }

        if (window.history.length > 1) {
          const startHref = window.location.href;
          pendingPopStateRef.current = true;
          popTargetIdRef.current = prevEntry.id;
          isTransitioningRef.current = true;
          isRestoringScrollRef.current = true;
          router.back();

          window.setTimeout(() => {
            if (window.location.href === startHref) {
              manualRestoreTargetIdRef.current = prevEntry.id;
              pendingPopStateRef.current = false;
              router.push(prevEntry.url);
            }
          }, 300);
          return;
        }

        manualRestoreTargetIdRef.current = prevEntry.id;
        isTransitioningRef.current = true;
        isRestoringScrollRef.current = true;
        router.push(prevEntry.url);
        return;
      }

      isTransitioningRef.current = true;
      router.push(fallbackHref);
    },
    [router]
  );

  const getEntryPageState = useCallback(<T,>(namespace: string): T | null => {
    const session = sessionRef.current;
    const navId = session?.entries[session.currentIndex]?.id;
    if (!navId) return null;
    const entryMap = entryUiStateRef.current[navId];
    if (!entryMap || !(namespace in entryMap)) return null;
    return entryMap[namespace] as T;
  }, []);

  const setEntryPageState = useCallback(<T,>(namespace: string, value: T) => {
    const session = sessionRef.current;
    const navId = session?.entries[session.currentIndex]?.id;
    if (!navId) return;
    const nextMap = { ...entryUiStateRef.current };
    nextMap[navId] = {
      ...(nextMap[navId] || {}),
      [namespace]: value,
    };
    entryUiStateRef.current = nextMap;
    writeEntryUiStateMap(nextMap);
  }, []);

  const setLanguage = useCallback(
    (lang: SupportedLanguage) => {
      languageRef.current = lang;
      setLanguageState(lang);
      if (typeof document !== "undefined") {
        document.documentElement.lang = lang;
      }
      try {
        localStorage.setItem(LOCAL_LANG_KEY, lang);
      } catch {
        // Ignore
      }
      if (user) {
        void fetch("/api/account", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ preferred_language: lang }),
        }).catch(() => {});
      }
    },
    [user]
  );

  const setSimplifiedMode = useCallback((enabled: boolean) => {
    setSimplifiedModeState(enabled);
    if (typeof document !== "undefined") {
      document.documentElement.classList.toggle("gc-simplified", enabled);
    }
    try {
      localStorage.setItem(LOCAL_SIMPLIFIED_KEY, enabled ? "true" : "false");
    } catch {
      // Ignore
    }
  }, []);

  const toggleSimplifiedMode = useCallback(() => {
    setSimplifiedModeState((prev) => {
      const next = !prev;
      if (typeof document !== "undefined") {
        document.documentElement.classList.toggle("gc-simplified", next);
      }
      try {
        localStorage.setItem(LOCAL_SIMPLIFIED_KEY, next ? "true" : "false");
      } catch {
        // Ignore
      }
      return next;
    });
  }, []);

  const toggleSave = useCallback(
    async (schemeId: string) => {
      const lang = languageRef.current;
      const curUi = getUi(lang);
      if (user) {
        try {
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
              data.saved ? curUi.common.savedToAccount : curUi.common.removedFromSaved,
              "success"
            );
          } else {
            notify(curUi.common.failedSaveUpdate, "error");
          }
        } catch {
          notify(curUi.common.failedSaveNetwork, "error");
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
              ? curUi.common.removedFromSaved
              : lang === "hi"
              ? "ब्राउज़र में सहेजा गया। सभी डिवाइस पर सिंक करने के लिए साइन इन करें।"
              : lang === "bn"
              ? "ব্রাউজারে সংরক্ষিত হয়েছে। সিঙ্ক করতে সাইন ইন করুন।"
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
      const lang = languageRef.current;
      const curUi = getUi(lang);
      setCompareIds((prev) => {
        const exists = prev.includes(schemeId);
        if (!exists && prev.length >= 4) {
          notify(
            lang === "hi"
              ? "आप एक साथ अधिकतम 4 योजनाओं की तुलना कर सकते हैं।"
              : lang === "bn"
              ? "একসাথে সর্বোচ্চ ৪টি প্রকল্প তুলনা করা যাবে।"
              : "You can compare up to 4 schemes side by side.",
            "error"
          );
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
          exists ? curUi.common.removedFromCompare : curUi.common.addedToCompare,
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
    authSeqRef.current++;
    try {
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
      });
    } finally {
      setUser(null);
      setProfile(null);
      setAuthError(null);
      try {
        const raw = localStorage.getItem(LOCAL_SAVED_KEY);
        setSavedIds(raw ? (JSON.parse(raw) as string[]) : []);
      } catch {
        setSavedIds([]);
      }
      const lang = languageRef.current;
      notify(
        lang === "hi"
          ? "सफलतापूर्वक साइन आउट हो गए।"
          : lang === "bn"
          ? "নিরাপদে সাইন আউট সম্পন্ন হয়েছে।"
          : "Signed out safely.",
        "info"
      );
      router.refresh();
    }
  }, [notify, router]);

  return (
    <AppContext.Provider
      value={{
        user,
        profile,
        authLoading,
        authError,
        savedIds,
        compareIds,
        language,
        simplifiedMode,
        t: TRANSLATIONS[language],
        ui: getUi(language),
        canGoBackInternal,
        previousInternalUrl,
        currentNavId,
        isClientHydrated,
        popNavTrail,
        replaceCurrentTrailUrl,
        markBackNavigation,
        navigateBack,
        getEntryPageState,
        setEntryPageState,
        setLanguage,
        setSimplifiedMode,
        toggleSimplifiedMode,
        refreshAuth,
        toggleSave,
        toggleCompare,
        clearCompare,
        notify,
        logout,
      }}
    >
      <Suspense fallback={null}>
        <RouteCommitWatcher onRouteCommit={handleRouteCommit} />
      </Suspense>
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
