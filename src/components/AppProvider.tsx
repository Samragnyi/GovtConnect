"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type { User, UserProfile } from "@/lib/types";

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

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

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
      } catch {
        // Ignore
      }
    }
    void hydrate();
    return () => {
      active = false;
    };
  }, [refreshAuth]);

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
