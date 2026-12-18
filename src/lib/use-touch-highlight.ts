"use client";

import type React from "react";
import { useCallback, useMemo, useSyncExternalStore } from "react";

type Listener = () => void;

const listeners = new Set<Listener>();
let activeId: string | null = null;
let activeElement: HTMLElement | null = null;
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
  window.removeEventListener("touchmove", handleGlobalTouchMove, { capture: true });
  window.removeEventListener("touchend", resetTouchHighlight, { capture: true });
  window.removeEventListener("touchcancel", handleGlobalTouchCancel, { capture: true });
  window.removeEventListener("pointerup", handleGlobalPointerUp, { capture: true });
  window.removeEventListener("pointercancel", handleGlobalPointerCancel, { capture: true });
  window.removeEventListener("pagehide", resetTouchHighlight);
  document.removeEventListener("visibilitychange", handleVisibilityChange);
}

function resetTouchHighlight() {
  clearPendingTimer();
  detachGlobalListeners();
  activeElement = null;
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

function handleGlobalTouchMove(e: TouchEvent) {
  if (!activeElement || e.touches.length === 0) return;
  const touch = e.touches[0];
  const rect = activeElement.getBoundingClientRect();
  const slop = 16;
  const isInside =
    touch.clientX >= rect.left - slop &&
    touch.clientX <= rect.right + slop &&
    touch.clientY >= rect.top - slop &&
    touch.clientY <= rect.bottom + slop;
  if (!isInside) {
    resetTouchHighlight();
  }
}

function handleGlobalTouchCancel() {
  // Brief fallback when the browser cancels touch for a scroll/system gesture
  scheduleClear(100);
}

function handleGlobalPointerUp(e: PointerEvent) {
  if (e.pointerType === "pen" || e.pointerType === "touch") {
    resetTouchHighlight();
  }
}

function handleGlobalPointerCancel(e: PointerEvent) {
  if (e.pointerType === "pen") {
    resetTouchHighlight();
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
  window.addEventListener("touchmove", handleGlobalTouchMove, {
    passive: true,
    capture: true,
  });
  window.addEventListener("touchend", resetTouchHighlight, {
    passive: true,
    capture: true,
  });
  window.addEventListener("touchcancel", handleGlobalTouchCancel, {
    passive: true,
    capture: true,
  });
  window.addEventListener("pointerup", handleGlobalPointerUp, {
    passive: true,
    capture: true,
  });
  window.addEventListener("pointercancel", handleGlobalPointerCancel, {
    passive: true,
    capture: true,
  });
  window.addEventListener("pagehide", resetTouchHighlight);
  document.addEventListener("visibilitychange", handleVisibilityChange);
}

function activateTouch(id: string, el: HTMLElement | null) {
  clearPendingTimer();
  activeElement = el;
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
  onTouchStart: (e: React.TouchEvent<HTMLElement>) => void;
  onPointerDown: (e: React.PointerEvent<HTMLElement>) => void;
}

function buildHandlers(id: string): TouchHighlightHandlers {
  return {
    onTouchStart: (e: React.TouchEvent<HTMLElement>) =>
      activateTouch(id, e.currentTarget),
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      if (e.pointerType === "pen") {
        activateTouch(id, e.currentTarget);
      }
    },
  };
}

/**
 * Tracks a single active touch-highlighted card ID across the page so cards
 * pop up and highlight their outer border while touched (including during
 * touch-scroll gestures) and immediately clear the moment the finger lifts or
 * moves off the card.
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
