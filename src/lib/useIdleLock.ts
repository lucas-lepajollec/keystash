'use client';

import { useEffect } from 'react';

/** Shared between tabs: working in one tab keeps the others open. */
const ACTIVITY_KEY = 'keystash_activity';
const CHECK_MS = 15_000;
const PING_MS = 60_000;

/**
 * Locks the vault after `minutes` without activity. The server enforces the
 * same delay, so a closed tab or a sleeping laptop is covered too; this hook
 * clears the screen on time and tells the server about local activity.
 */
export function useIdleLock(minutes: number, ping: () => void, lock: () => void): void {
  useEffect(() => {
    if (minutes === 0) return;

    let lastPing = Date.now();
    const read = () => Number(window.localStorage.getItem(ACTIVITY_KEY)) || 0;
    const mark = () => {
      const now = Date.now();
      // Waking up after the delay must lock, not count as activity.
      if (now - read() > 1000 && now - read() < minutes * 60_000) {
        window.localStorage.setItem(ACTIVITY_KEY, String(now));
      }
    };
    const check = () => {
      const now = Date.now();
      const last = read();
      if (now - last >= minutes * 60_000) {
        lock();
      } else if (last > lastPing && now - lastPing >= PING_MS) {
        lastPing = now;
        ping();
      }
    };

    window.localStorage.setItem(ACTIVITY_KEY, String(lastPing));
    const events = ['pointerdown', 'pointermove', 'keydown', 'wheel'] as const;
    for (const name of events) window.addEventListener(name, mark, { passive: true });
    document.addEventListener('visibilitychange', check);
    const timer = setInterval(check, CHECK_MS);
    return () => {
      for (const name of events) window.removeEventListener(name, mark);
      document.removeEventListener('visibilitychange', check);
      clearInterval(timer);
    };
  }, [minutes, ping, lock]);
}
