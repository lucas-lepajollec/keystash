'use client';

import React from 'react';
import { Moon, Sun } from 'lucide-react';
import type { Translations } from '@/lib/i18n';
import type { Theme } from '@/lib/useStoredValue';

interface ThemeToggleProps {
  onChange: (theme: Theme) => void;
  t: Translations;
}

/** Switches to the opposite of what is on screen, whatever the setting is. */
export const ThemeToggle: React.FC<ThemeToggleProps> = ({ onChange, t }) => (
  <button
    type="button"
    onClick={() =>
      onChange(document.documentElement.classList.contains('dark') ? 'light' : 'dark')
    }
    className="btn btn-icon"
    title={t.themeToggle}
    aria-label={t.themeToggle}
  >
    <Sun className="hidden size-4 dark:block" aria-hidden="true" />
    <Moon className="size-4 dark:hidden" aria-hidden="true" />
  </button>
);
