'use client';

import React from 'react';
import type { Locale, Translations } from '@/lib/i18n';
import type { Theme } from '@/lib/useStoredValue';
import { KeyStashLogo } from './KeyStashLogo';
import { LocaleSelect } from './LocaleSelect';
import { ThemeToggle } from './ThemeToggle';

interface AuthShellProps {
  title: string;
  subtitle: string;
  error: string | null;
  locale: Locale;
  t: Translations;
  onLocaleChange: (locale: Locale) => void;
  onThemeChange: (theme: Theme) => void;
  children: React.ReactNode;
  submitLabel: string;
  loading: boolean;
  onSubmit: (e: React.FormEvent) => void;
}

export const AuthShell: React.FC<AuthShellProps> = ({
  title,
  subtitle,
  error,
  locale,
  t,
  onLocaleChange,
  onThemeChange,
  children,
  submitLabel,
  loading,
  onSubmit,
}) => (
  <div className="relative flex min-h-dvh flex-col items-center justify-center px-4 py-16">
    <div className="absolute right-4 top-4 flex items-center gap-1">
      <LocaleSelect locale={locale} onChange={onLocaleChange} t={t} />
      <ThemeToggle onChange={onThemeChange} t={t} />
    </div>

    <main className="w-full max-w-sm">
      <div className="ring-hair rounded-xl bg-surface p-8">
        <KeyStashLogo className="mx-auto size-10" />
        <h1 className="mt-5 text-center text-lg font-semibold tracking-tight text-ink">{title}</h1>
        <p className="mt-1 text-center text-sm leading-relaxed text-ink-2">{subtitle}</p>

        <form onSubmit={onSubmit} className="mt-7 space-y-4">
          {error && (
            <p role="alert" className="alert">
              {error}
            </p>
          )}
          {children}
          <button type="submit" disabled={loading} className="btn btn-primary w-full">
            {loading && <span className="spinner" aria-hidden="true" />}
            {submitLabel}
          </button>
        </form>
      </div>
    </main>
  </div>
);
