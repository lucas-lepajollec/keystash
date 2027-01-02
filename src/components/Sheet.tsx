'use client';

import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import type { Translations } from '@/lib/i18n';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), textarea:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface SheetProps {
  title: string;
  onClose: () => void;
  t: Translations;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

/** Right-hand panel. Mount it to open, unmount it to close. */
export const Sheet: React.FC<SheetProps> = ({ title, onClose, t, children, footer }) => {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef(onClose);

  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const panel = panelRef.current;
    const previous = document.activeElement as HTMLElement | null;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    (panel?.querySelector<HTMLElement>('[data-autofocus]') ?? panel)?.focus();

    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        closeRef.current();
        return;
      }
      if (e.key !== 'Tab' || !panel) return;
      const nodes = panel.querySelectorAll<HTMLElement>(FOCUSABLE);
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || active === panel)) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first?.focus();
      }
    }

    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="anim-fade-in absolute inset-0 bg-overlay" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sheet-title"
        tabIndex={-1}
        className="anim-sheet-in ring-hair relative flex h-full w-full flex-col bg-surface outline-none sm:max-w-[27rem]"
      >
        <header className="flex shrink-0 items-center justify-between py-4 pl-6 pr-4">
          <h2 id="sheet-title" className="text-base font-semibold tracking-tight text-ink">
            {title}
          </h2>
          <button type="button" onClick={onClose} className="btn btn-icon" aria-label={t.closeSheet}>
            <X className="size-4" aria-hidden="true" />
          </button>
        </header>
        <div className="ks-scroll flex-1 overflow-y-auto px-6 pb-6 pt-2">{children}</div>
        {footer && (
          <footer className="flex shrink-0 items-center justify-end gap-2 border-t border-line px-6 py-4">
            {footer}
          </footer>
        )}
      </div>
    </div>
  );
};
