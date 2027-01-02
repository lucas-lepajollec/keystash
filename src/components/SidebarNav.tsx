'use client';

import React from 'react';
import { FolderClosed, Layers } from 'lucide-react';
import type { Translations } from '@/lib/i18n';

export interface NavEntry {
  /** `null` means "every category". */
  name: string | null;
  count: number;
}

interface SidebarNavProps {
  entries: NavEntry[];
  active: string | null;
  onSelect: (name: string | null) => void;
  t: Translations;
}

/** Vertical rail on wide screens, horizontal scroller below. */
export const SidebarNav: React.FC<SidebarNavProps> = ({ entries, active, onSelect, t }) => (
  <nav
    aria-label={t.categoriesLabel}
    className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 py-0.5 sm:-mx-6 sm:px-6 lg:mx-0 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:p-0"
  >
    {entries.map((entry) => {
      const selected = active === entry.name;
      const Icon = entry.name === null ? Layers : FolderClosed;
      return (
        <button
          key={entry.name ?? '__all'}
          type="button"
          onClick={() => onSelect(entry.name)}
          aria-current={selected ? 'true' : undefined}
          className={`flex h-9 shrink-0 cursor-pointer items-center gap-2.5 rounded-lg px-3 text-left text-sm transition-colors ${
            selected ? 'bg-accent font-medium text-white' : 'text-ink-2 hover:bg-sunken hover:text-ink'
          }`}
        >
          <Icon
            className={`hidden size-4 shrink-0 lg:block ${selected ? '' : 'text-ink-3'}`}
            aria-hidden="true"
          />
          <span className="min-w-0 flex-1 truncate">{entry.name ?? t.allCategories}</span>
          <span className={`shrink-0 text-[13px] tabular-nums ${selected ? '' : 'text-ink-3'}`}>
            {entry.count}
          </span>
        </button>
      );
    })}
  </nav>
);
