"use client";

import type React from "react";
import { useCallback, useMemo, useSyncExternalStore } from "react";

type Listener = () => void;

const listeners = new Set<Listener>();
let activeId: string | null = null;
let clearTimer: ReturnType<typeof setTimeout> | null = null;
let globalListenersAttached = false;

function notify() {
  for (const listener of listeners) {
    listener();
  }
}

function clearPendingTimer() {
  if (clearTimer !== null) {
    clearTimeout(clearTimer);
    clearTimer = null;
  }
}

function detachGlobalListeners() {
  if (!globalListenersAttached || typeof window === "undefined") return;
  globalListenersAttached = false;
  window.removeEventListener("touchend", handleGlobalTouchEnd);
  window.removeEventListener("touchcancel", handleGlobalTouchCancel);
  window.removeEventListener("pointerup", handleGlobalPointerUp);
  window.removeEventListener("scroll", handleGlobalScroll, { capture: true });
  window.removeEventListener("pagehide", resetTouchHighlight);
  document.removeEventListener("visibilitychange", handleVisibilityChange);
}

function resetTouchHighlight() {
  clearPendingTimer();
  detachGlobalListeners();
  if (activeId !== null) {
    activeId = null;
    notify();
  }
}

function scheduleClear(delayMs: number) {
  clearPendingTimer();
  clearTimer = setTimeout(() => {
    resetTouchHighlight();
  }, delayMs);
}

function handleGlobalTouchEnd() {
  scheduleClear(240);
}

function handleGlobalTouchCancel() {
  // Keep highlight visible briefly when the browser cancels touch to start a scroll gesture
  scheduleClear(340);
}

function handleGlobalPointerUp(e: PointerEvent) {
  if (e.pointerType === "pen") {
    scheduleClear(240);
  }
}

function handleGlobalScroll() {
  // If release/cancel already occurred (e.g. momentum fling), extend gently until scroll settles
  if (clearTimer !== null) {
    scheduleClear(220);
  }
}

function handleVisibilityChange() {
  if (document.visibilityState === "hidden") {
    resetTouchHighlight();
  }
}

function attachGlobalListeners() {
  if (globalListenersAttached || typeof window === "undefined") return;
  globalListenersAttached = true;
  window.addEventListener("touchend", handleGlobalTouchEnd, { passive: true });
  window.addEventListener("touchcancel", handleGlobalTouchCancel, { passive: true });
  window.addEventListener("pointerup", handleGlobalPointerUp, { passive: true });
  window.addEventListener("scroll", handleGlobalScroll, {
    passive: true,
    capture: true,
  });
  window.addEventListener("pagehide", resetTouchHighlight);
  document.addEventListener("visibilitychange", handleVisibilityChange);
}

function activateTouch(id: string) {
  clearPendingTimer();
  attachGlobalListeners();
  if (activeId !== id) {
    activeId = id;
    notify();
  }
}

function subscribe(listener: Listener) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      resetTouchHighlight();
    }
  };
}

function getSnapshot() {
  return activeId;
}

function getServerSnapshot() {
  return null;
}

export interface TouchHighlightHandlers {
  onTouchStart: () => void;
  onPointerDown: (e: React.PointerEvent) => void;
}

function buildHandlers(id: string): TouchHighlightHandlers {
  return {
    onTouchStart: () => activateTouch(id),
    onPointerDown: (e: React.PointerEvent) => {
      if (e.pointerType === "pen") {
        activateTouch(id);
      }
    },
  };
}

/**
 * Tracks a single active touch-highlighted card ID across the page so cards
 * pop up and highlight their outer border while touched (including during
 * touch-scroll gestures) without getting stuck after release or navigation.
 */
export function useTouchHighlight() {
  const touchedId = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  const isTouched = useCallback(
    (id: string) => touchedId === id,
    [touchedId]
  );

  const getTouchProps = useCallback((id: string) => buildHandlers(id), []);

  return { touchedId, isTouched, getTouchProps };
}

/**
 * Subscribes a single card instance to its own boolean touch state so touching
 * one card in a list does not re-render unaffected sibling cards.
 */
export function useIsTouchHighlighted(id: string) {
  const isTouched = useSyncExternalStore(
    subscribe,
    () => activeId === id,
    () => false
  );

  const touchProps = useMemo(() => buildHandlers(id), [id]);

  return { isTouched, touchProps };
}
