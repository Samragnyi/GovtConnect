export interface NavEntry {
  id: string;
  url: string;
  scrollY: number;
}

export interface NavSessionState {
  entries: NavEntry[];
  currentIndex: number;
  nextSeq: number;
}

export const NAV_SESSION_STORAGE_KEY = "gc_nav_session_v2";
export const ENTRY_UI_STATE_STORAGE_KEY = "gc_entry_ui_state_v1";
const MAX_NAV_ENTRIES = 35;

export function normalizeInternalUrl(raw: string): string {
  if (!raw || !raw.startsWith("/")) return "/";
  return raw;
}

export function buildFullUrl(pathname: string, search: string): string {
  const cleanPath = normalizeInternalUrl(pathname || "/");
  if (!search) return cleanPath;
  return search.startsWith("?") ? `${cleanPath}${search}` : `${cleanPath}?${search}`;
}

export function readNavSession(): NavSessionState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(NAV_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") return null;
    const obj = parsed as Partial<NavSessionState>;
    if (!Array.isArray(obj.entries) || typeof obj.currentIndex !== "number") {
      return null;
    }
    const entries: NavEntry[] = obj.entries
      .filter(
        (item): item is NavEntry =>
          Boolean(item) &&
          typeof item.id === "string" &&
          item.id.length > 0 &&
          typeof item.url === "string" &&
          item.url.startsWith("/") &&
          typeof item.scrollY === "number" &&
          Number.isFinite(item.scrollY) &&
          item.scrollY >= 0
      )
      .slice(-MAX_NAV_ENTRIES);
    if (entries.length === 0) return null;
    const clampedIndex = Math.min(
      Math.max(0, Math.floor(obj.currentIndex)),
      entries.length - 1
    );
    const nextSeq =
      typeof obj.nextSeq === "number" && Number.isFinite(obj.nextSeq)
        ? Math.max(obj.nextSeq, entries.length + 1)
        : entries.length + 1;
    return {
      entries,
      currentIndex: clampedIndex,
      nextSeq,
    };
  } catch {
    return null;
  }
}

export function writeNavSession(state: NavSessionState): void {
  if (typeof window === "undefined") return;
  try {
    let entries = state.entries;
    let currentIndex = state.currentIndex;
    if (entries.length > MAX_NAV_ENTRIES) {
      const overflow = entries.length - MAX_NAV_ENTRIES;
      entries = entries.slice(overflow);
      currentIndex = Math.max(0, currentIndex - overflow);
    }
    sessionStorage.setItem(
      NAV_SESSION_STORAGE_KEY,
      JSON.stringify({
        entries,
        currentIndex: Math.min(Math.max(0, currentIndex), entries.length - 1),
        nextSeq: state.nextSeq,
      })
    );
  } catch {
    // Ignore sessionStorage quota/security errors
  }
}

export function readEntryUiStateMap(): Record<string, Record<string, unknown>> {
  if (typeof window === "undefined") return {};
  try {
    const raw = sessionStorage.getItem(ENTRY_UI_STATE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    return parsed as Record<string, Record<string, unknown>>;
  } catch {
    return {};
  }
}

export function writeEntryUiStateMap(
  map: Record<string, Record<string, unknown>>
): void {
  if (typeof window === "undefined") return;
  try {
    const keys = Object.keys(map);
    const trimmed = { ...map };
    if (keys.length > MAX_NAV_ENTRIES) {
      for (const oldKey of keys.slice(0, keys.length - MAX_NAV_ENTRIES)) {
        delete trimmed[oldKey];
      }
    }
    sessionStorage.setItem(ENTRY_UI_STATE_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Ignore storage errors
  }
}

export function getFallbackDestination(pathname: string): {
  href: string;
  labelKey: string;
} {
  if (pathname.startsWith("/schemes/")) {
    return { href: "/schemes", labelKey: "navigation.exploreSchemes" };
  }
  if (pathname.startsWith("/categories/")) {
    return { href: "/categories", labelKey: "navigation.categories" };
  }
  if (pathname.startsWith("/states/")) {
    return { href: "/states", labelKey: "navigation.stateExplorer" };
  }
  if (pathname.startsWith("/services/")) {
    return { href: "/services", labelKey: "navigation.services" };
  }
  if (pathname.startsWith("/admin/")) {
    return { href: "/admin", labelKey: "navigation.adminAndReview" };
  }
  if (pathname.startsWith("/eligibility/")) {
    return { href: "/eligibility", labelKey: "navigation.eligibilityChecker" };
  }
  if (pathname.startsWith("/onboarding")) {
    return { href: "/dashboard", labelKey: "navigation.dashboard" };
  }
  return { href: "/", labelKey: "navigation.home" };
}
