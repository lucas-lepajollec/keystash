'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Eye, EyeOff, MoreHorizontal, Pencil, Trash2 } from 'lucide-react';
import { fill, type Translations } from '@/lib/i18n';

export interface SecretData {
  id: string;
  name: string;
  category: string;
  tags: string[];
  notes: string;
  masked_preview: string;
  value: string;
  /** The stored value does not match the current master key. */
  unreadable: boolean;
  created_at: number;
  updated_at: number;
}

interface SecretRowProps {
  secret: SecretData;
  t: Translations;
  isSelected: boolean;
  isCopied: boolean;
  onCopy: (secret: SecretData) => void;
  onEdit: (secret: SecretData) => void;
  onDelete: (secret: SecretData) => void;
  /** How long a value stays on screen. */
  revealSeconds: number;
  /** Vault-wide reveal; overrides the row's own toggle and owns its timer. */
  revealAll: boolean;
  onHideAll: () => void;
}

export const SecretRow: React.FC<SecretRowProps> = ({
  secret,
  t,
  isSelected,
  isCopied,
  onCopy,
  onEdit,
  onDelete,
  revealSeconds,
  revealAll,
  onHideAll,
}) => {
  const [ownRevealed, setOwnRevealed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const rowRef = useRef<HTMLLIElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const revealed = (revealAll || ownRevealed) && !secret.unreadable;
  const RevealIcon = revealed ? EyeOff : Eye;
  const CopyIcon = isCopied ? Check : Copy;

  useEffect(() => {
    if (isSelected) rowRef.current?.scrollIntoView({ block: 'nearest' });
  }, [isSelected]);

  useEffect(() => {
    if (!menuOpen) return;
    function handlePointerDown(e: PointerEvent) {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    }
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setMenuOpen(false);
    }
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKey);
    };
  }, [menuOpen]);

  // A revealed secret must not stay on screen indefinitely.
  useEffect(() => {
    if (!ownRevealed) return;
    const timer = setTimeout(() => setOwnRevealed(false), revealSeconds * 1000);
    return () => clearTimeout(timer);
  }, [ownRevealed, revealSeconds]);

  const toggleReveal = () => {
    if (revealAll) {
      setOwnRevealed(false);
      onHideAll();
    } else {
      setOwnRevealed((v) => !v);
    }
  };

  const details = [secret.notes, secret.tags.map((tag) => `#${tag}`).join(' ')].filter(Boolean);

  return (
    <li
      ref={rowRef}
      data-selected={isSelected || undefined}
      className={`relative flex min-h-[60px] flex-wrap items-center gap-x-4 gap-y-1.5 px-4 py-2.5 transition-colors first:rounded-t-xl last:rounded-b-xl sm:grid ${
        revealAll
          ? 'sm:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto]'
          : 'sm:grid-cols-[minmax(0,1fr)_14rem_auto]'
      } ${isSelected ? 'bg-sunken' : 'hover:bg-sunken/60'}`}
    >
      {/* Keyboard cursor: a shape cue, not colour alone */}
      {isSelected && (
        <span aria-hidden="true" className="absolute inset-y-2.5 left-0 w-[3px] rounded-r-full bg-accent" />
      )}

      <div className="min-w-0 basis-full sm:basis-auto">
        <p className="flex items-baseline gap-2">
          <span className="truncate text-sm font-medium text-ink">{secret.name}</span>
          <span className="shrink-0 text-[13px] text-ink-3">{secret.category}</span>
        </p>
        {details.length > 0 && (
          <p className="truncate text-[13px] leading-5 text-ink-3">{details.join('  ·  ')}</p>
        )}
      </div>

      <div className="flex min-w-0 flex-1 items-center gap-1 sm:justify-end">
        {secret.unreadable ? (
          <span className="text-[13px] text-danger">{t.unreadable}</span>
        ) : (
          <>
            <code
              className={`min-w-0 font-mono text-[13px] ${
                revealed ? 'select-all text-ink' : 'text-ink-3'
              } ${revealed ? 'break-all' : 'truncate'}`}
            >
              {revealed ? secret.value : secret.masked_preview}
            </code>
            <button
              type="button"
              onClick={toggleReveal}
              className="btn btn-sm btn-icon"
              aria-label={fill(revealed ? t.hideAria : t.revealAria, { name: secret.name })}
              aria-pressed={revealed}
            >
              <RevealIcon className="size-4" aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      {/* Actions — always visible, never hover-only, so touch stays usable */}
      <div className="ml-auto flex items-center gap-1 sm:ml-0">
        <button
          type="button"
          onClick={() => onCopy(secret)}
          disabled={secret.unreadable}
          className="btn btn-sm btn-outline min-w-[5.75rem]"
          aria-label={fill(t.copyAria, { name: secret.name })}
        >
          <CopyIcon className={`size-4 ${isCopied ? 'text-success' : ''}`} aria-hidden="true" />
          <span className={isCopied ? 'text-ink' : ''}>{isCopied ? t.copied : t.copy}</span>
        </button>

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="btn btn-sm btn-icon"
            aria-label={`${t.actions} — ${secret.name}`}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
          >
            <MoreHorizontal className="size-4" aria-hidden="true" />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="anim-fade-in ring-hair-strong absolute right-0 top-full z-30 mt-1.5 w-44 rounded-xl bg-raised p-1"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onEdit(secret);
                }}
                className="btn w-full !justify-start !px-2.5"
              >
                <Pencil className="size-4" aria-hidden="true" />
                {t.edit}
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onDelete(secret);
                }}
                className="btn w-full !justify-start !px-2.5 !text-danger"
              >
                <Trash2 className="size-4" aria-hidden="true" />
                {t.delete}
              </button>
            </div>
          )}
        </div>
      </div>
    </li>
  );
};
