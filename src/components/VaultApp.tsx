'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Eye, EyeOff, Lock, Plus, Search, Settings, X } from 'lucide-react';
import { fill, translations, LOCALES, type Locale, type Translations } from '@/lib/i18n';
import { SecretRow, type SecretData } from './SecretRow';
import { SecretModal, type SecretDraft } from './SecretModal';
import { SetupView } from './SetupView';
import { LoginView } from './LoginView';
import { KeyStashLogo } from './KeyStashLogo';
import { SettingsSheet } from './SettingsSheet';
import { SidebarNav } from './SidebarNav';
import { ThemeToggle } from './ThemeToggle';
import { copyToClipboard } from '@/lib/clipboard';
import { DEFAULT_SETTINGS, type VaultSettings } from '@/lib/settings';
import { useIdleLock } from '@/lib/useIdleLock';
import { createStoredValue, useStoredValue, themeCodec, localeCodec } from '@/lib/useStoredValue';

const themeStore = createStoredValue('keystash_theme', themeCodec);
const localeStore = createStoredValue('keystash_locale', localeCodec(LOCALES));

interface AuthStatus {
  loading: boolean;
  configured: boolean;
  authenticated: boolean;
}

const IDLE: AuthStatus = { loading: true, configured: false, authenticated: false };

function formatRelative(timestamp: number, locale: Locale): string {
  const seconds = Math.round((Date.now() - timestamp) / 1000);
  const units: Array<[Intl.RelativeTimeFormatUnit, number]> = [
    ['second', 60],
    ['minute', 60],
    ['hour', 24],
    ['day', 7],
    ['week', 4.348],
    ['month', 12],
  ];
  let value = -seconds;
  for (const [unit, size] of units) {
    if (Math.abs(value) < size) {
      return new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(
        Math.round(value),
        unit,
      );
    }
    value /= size;
  }
  return new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(
    Math.round(value),
    'year',
  );
}

export const VaultApp: React.FC = () => {
  const [locale, setLocale] = useStoredValue(localeStore) as [Locale, (l: Locale) => void];
  const [theme, setTheme] = useStoredValue(themeStore);

  const [auth, setAuth] = useState<AuthStatus>(IDLE);
  const [secrets, setSecrets] = useState<SecretData[]>([]);
  const [settings, setSettings] = useState<VaultSettings>(DEFAULT_SETTINGS);
  const [loadingSecrets, setLoadingSecrets] = useState(false);

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<string | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [editing, setEditing] = useState<SecretData | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [pendingDelete, setPendingDelete] = useState<SecretData | null>(null);
  const [deleteFailed, setDeleteFailed] = useState(false);
  const [cursor, setCursor] = useState(-1);
  const [revealAll, setRevealAll] = useState(false);

  const searchRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLButtonElement>(null);

  const t: Translations = translations[locale];

  /* ---------- theme + locale sync ---------- */

  useEffect(() => {
    const system = window.matchMedia('(prefers-color-scheme: dark)');
    const apply = () =>
      document.documentElement.classList.toggle(
        'dark',
        theme === 'system' ? system.matches : theme === 'dark',
      );
    apply();
    system.addEventListener('change', apply);
    return () => system.removeEventListener('change', apply);
  }, [theme]);

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  /* ---------- data ---------- */

  /** Forgets every decrypted value and shows the lock screen. */
  const closeVault = useCallback(() => {
    setSecrets([]);
    setSheetOpen(false);
    setSettingsOpen(false);
    setEditing(null);
    setPendingDelete(null);
    setRevealAll(false);
    setAuth((prev) => ({ ...prev, authenticated: false }));
  }, []);

  const loadVault = useCallback(async () => {
    setLoadingSecrets(true);
    try {
      const res = await fetch('/api/secrets', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        setSecrets(data.secrets ?? []);
      }
    } finally {
      setLoadingSecrets(false);
    }
  }, []);

  const syncAuth = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/status', { cache: 'no-store' });
      const data = await res.json();
      const authenticated = Boolean(data.authenticated);
      setAuth({
        loading: false,
        configured: Boolean(data.configured),
        authenticated,
      });
      if (authenticated) {
        setSettings(data.settings);
        await loadVault();
      } else {
        setSecrets([]);
      }
      return authenticated;
    } catch {
      setAuth({ loading: false, configured: false, authenticated: false });
      return false;
    }
  }, [loadVault]);

  useEffect(() => {
    // `syncAuth` awaits the network before touching state, so this is an async
    // subscription rather than a synchronous setState during render.
    const boot = async () => {
      await syncAuth();
    };
    void boot();
  }, [syncAuth]);

  /* ---------- derived ---------- */

  const categories = useMemo(() => {
    const counts = new Map<string, number>();
    for (const s of secrets) {
      const key = s.category || 'General';
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }
    return [...counts.entries()]
      .sort(([a], [b]) => (a === 'AI' ? -1 : b === 'AI' ? 1 : a.localeCompare(b)))
      .map(([name, count]) => ({ name, count }));
  }, [secrets]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return secrets.filter((s) => {
      if (category && s.category !== category) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.category.toLowerCase().includes(q) ||
        s.notes.toLowerCase().includes(q) ||
        s.tags.some((tag) => tag.toLowerCase().includes(q))
      );
    });
  }, [secrets, query, category]);

  const vaultIsEmpty = secrets.length === 0;

  const lastUpdated = useMemo(
    () => secrets.reduce((max, s) => Math.max(max, s.updated_at), 0),
    [secrets],
  );

  // The vault-wide reveal is time-boxed exactly like a single-row reveal.
  useEffect(() => {
    if (!revealAll) return;
    const timer = setTimeout(() => setRevealAll(false), settings.revealSeconds * 1000);
    return () => clearTimeout(timer);
  }, [revealAll, settings.revealSeconds]);

  const clearRevealAll = useCallback(() => setRevealAll(false), []);

  // Derived, not synchronised: a filter change can never leave the keyboard
  // cursor pointing past the end of the list.
  const activeCursor = visible.length === 0 ? -1 : Math.min(cursor, visible.length - 1);

  const resetFilters = useCallback(() => {
    setQuery('');
    setCategory(null);
  }, []);

  /* ---------- actions ---------- */

  const handleCopy = useCallback(
    async (secret: SecretData) => {
      if (!secret.value) return;
      if (await copyToClipboard(secret.value)) {
        setCopiedId(secret.id);
        window.setTimeout(() => {
          setCopiedId((prev) => (prev === secret.id ? null : prev));
        }, 2000);
      }
    },
    [],
  );

  const handleSave = useCallback(
    async (draft: SecretDraft) => {
      const isUpdate = Boolean(draft.id);
      const res = await fetch(isUpdate ? `/api/secrets/${draft.id}` : '/api/secrets', {
        method: isUpdate ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(draft),
      });
      if (res.status === 401) {
        closeVault();
        return;
      }
      if (!res.ok) throw new Error(t.saveFailed);
      const { secret } = await res.json();
      setSecrets((prev) =>
        isUpdate
          ? prev.map((s) => (s.id === secret.id ? secret : s))
          : [secret, ...prev],
      );
    },
    [t.saveFailed, closeVault],
  );

  const handleDelete = useCallback(async () => {
    if (!pendingDelete) return;
    const res = await fetch(`/api/secrets/${pendingDelete.id}`, { method: 'DELETE' }).catch(
      () => null,
    );
    if (res?.status === 401) {
      closeVault();
    } else if (res?.ok || res?.status === 404) {
      setSecrets((prev) => prev.filter((s) => s.id !== pendingDelete.id));
      setPendingDelete(null);
    } else {
      setDeleteFailed(true);
    }
  }, [pendingDelete, closeVault]);

  const handleLock = useCallback(async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
    closeVault();
  }, [closeVault]);

  const ping = useCallback(async () => {
    const res = await fetch('/api/auth/status', { cache: 'no-store' }).catch(() => null);
    const data = res?.ok ? await res.json() : null;
    if (data && !data.authenticated) closeVault();
  }, [closeVault]);

  useIdleLock(auth.authenticated ? settings.autoLockMinutes : 0, ping, handleLock);

  const openNew = useCallback(() => {
    setEditing(null);
    setSheetOpen(true);
  }, []);

  /* ---------- keyboard ---------- */

  useEffect(() => {
    // Panels handle their own keys; the list behind them must not react.
    if (!auth.authenticated || sheetOpen || settingsOpen) return;

    function onKeyDown(e: KeyboardEvent) {
      if (pendingDelete) {
        if (e.key === 'Escape') setPendingDelete(null);
        return;
      }

      const el = document.activeElement;
      const typing =
        el instanceof HTMLInputElement ||
        el instanceof HTMLTextAreaElement ||
        el instanceof HTMLSelectElement;

      if ((e.key === '/' && !typing) || ((e.ctrlKey || e.metaKey) && e.key === 'k')) {
        e.preventDefault();
        searchRef.current?.focus();
        searchRef.current?.select();
        return;
      }

      if (e.key === 'Escape') {
        if (typing) el.blur();
        return;
      }

      // Leave Ctrl+C, Cmd+N and a focused button's own Enter alone.
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (typing && el !== searchRef.current) return;
      if (typing && !['ArrowDown', 'ArrowUp', 'Enter'].includes(e.key)) return;
      if (e.key === 'Enter' && el instanceof HTMLButtonElement) return;

      if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        openNew();
        return;
      }

      if (visible.length === 0) return;

      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setCursor((prev) => (prev < visible.length - 1 ? prev + 1 : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setCursor((prev) => (prev > 0 ? prev - 1 : visible.length - 1));
      } else if ((e.key === 'Enter' || e.key.toLowerCase() === 'c') && activeCursor >= 0) {
        e.preventDefault();
        const target = visible[activeCursor];
        if (target) void handleCopy(target);
      }
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    auth.authenticated,
    visible,
    activeCursor,
    sheetOpen,
    settingsOpen,
    pendingDelete,
    handleCopy,
    openNew,
  ]);

  useEffect(() => {
    if (pendingDelete) confirmRef.current?.focus();
  }, [pendingDelete]);

  /* ---------- gates ---------- */

  if (auth.loading) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3">
        <span className="spinner" aria-hidden="true" />
      </div>
    );
  }

  if (!auth.configured) {
    return (
      <SetupView
        t={t}
        currentLocale={locale}
        onLocaleChange={setLocale}
        onThemeChange={setTheme}
        onSetupSuccess={syncAuth}
      />
    );
  }

  if (!auth.authenticated) {
    return (
      <LoginView
        t={t}
        currentLocale={locale}
        onLocaleChange={setLocale}
        onThemeChange={setTheme}
        onLoginSuccess={syncAuth}
      />
    );
  }

  /* ---------- vault ---------- */

  return (
    <div className="min-h-dvh">
      <div className="mx-auto w-full max-w-6xl px-4 pb-16 pt-5 sm:px-6 lg:px-8">
        <header className="flex h-9 items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <KeyStashLogo className="size-6 shrink-0" />
            <h1 className="truncate text-base font-semibold tracking-tight text-ink">{t.appName}</h1>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <ThemeToggle onChange={setTheme} t={t} />
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="btn btn-icon"
              title={t.settings}
              aria-label={t.settings}
            >
              <Settings className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => void handleLock()}
              className="btn btn-icon"
              title={t.lockVault}
              aria-label={t.lockVault}
            >
              <Lock className="size-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={openNew}
              className="btn btn-primary ml-2 max-sm:w-9 max-sm:!p-0"
              aria-label={t.newSecret}
            >
              <Plus className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">{t.newSecret}</span>
            </button>
          </div>
        </header>

        <div className="mt-6 flex flex-col gap-4 lg:flex-row lg:gap-8">
          {/* Browse without searching: a rail on wide screens, a scroller below */}
          <aside className="order-2 lg:order-1 lg:w-52 lg:shrink-0">
            <div className="lg:sticky lg:top-5">
              <SidebarNav
                entries={[{ name: null, count: secrets.length }, ...categories]}
                active={category}
                onSelect={setCategory}
                t={t}
              />
              {!vaultIsEmpty && (
                <p className="mt-5 hidden px-3 text-[13px] text-ink-3 lg:block">
                  {fill(t.lastUpdate, { when: formatRelative(lastUpdated, locale) })}
                </p>
              )}
            </div>
          </aside>

          <div className="contents min-w-0 flex-1 lg:order-2 lg:block">
            {/* Search + vault-wide reveal */}
            <div className="order-1 flex items-center gap-2">
              <div className="relative min-w-0 flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-3"
                  aria-hidden="true"
                />
                <input
                  ref={searchRef}
                  type="search"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setCursor(-1);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape' && query) {
                      e.stopPropagation();
                      setQuery('');
                    }
                  }}
                  aria-label={t.searchLabel}
                  placeholder={t.searchPlaceholder}
                  className="field pl-9 pr-10 [&::-webkit-search-cancel-button]:hidden"
                />
                {query ? (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      searchRef.current?.focus();
                    }}
                    className="btn btn-sm btn-icon absolute right-0.5 top-1/2 -translate-y-1/2"
                    aria-label={t.clearSearch}
                  >
                    <X className="size-4" aria-hidden="true" />
                  </button>
                ) : (
                  <kbd className="kbd pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 max-sm:hidden">
                    /
                  </kbd>
                )}
              </div>

              {!vaultIsEmpty && (
                <button
                  type="button"
                  onClick={() => setRevealAll((v) => !v)}
                  aria-pressed={revealAll}
                  aria-label={revealAll ? t.hideAll : t.revealAll}
                  className="btn btn-outline max-md:w-9 max-md:!p-0"
                >
                  {revealAll ? (
                    <EyeOff className="size-4" aria-hidden="true" />
                  ) : (
                    <Eye className="size-4" aria-hidden="true" />
                  )}
                  <span className="hidden md:inline">{revealAll ? t.hideAll : t.revealAll}</span>
                </button>
              )}
            </div>

            {/* Results */}
            <main className="order-3 min-w-0 lg:mt-4">
              <p aria-live="polite" className="sr-only">
                {fill(t.resultsCount, { count: visible.length })}
              </p>

              {loadingSecrets ? (
                <div className="flex justify-center py-20">
                  <span className="spinner" aria-hidden="true" />
                </div>
              ) : vaultIsEmpty ? (
                <EmptyState
                  title={t.emptyTitle}
                  subtitle={t.emptySubtitle}
                  actionLabel={t.addSecret}
                  onAction={openNew}
                />
              ) : visible.length === 0 ? (
                <EmptyState
                  title={t.noResultsTitle}
                  subtitle={t.noResultsSubtitle}
                  actionLabel={t.clearSearch}
                  onAction={resetFilters}
                />
              ) : (
                <ul className="ring-hair divide-y divide-line rounded-xl bg-surface">
                  {visible.map((secret, index) => (
                    <SecretRow
                      key={secret.id}
                      secret={secret}
                      t={t}
                      isSelected={activeCursor === index}
                      onCopy={(s) => void handleCopy(s)}
                      isCopied={copiedId === secret.id}
                      onEdit={(s) => {
                        setEditing(s);
                        setSheetOpen(true);
                      }}
                      onDelete={(target) => {
                        setDeleteFailed(false);
                        setPendingDelete(target);
                      }}
                      revealSeconds={settings.revealSeconds}
                      revealAll={revealAll}
                      onHideAll={clearRevealAll}
                    />
                  ))}
                </ul>
              )}
            </main>
          </div>
        </div>
      </div>

      {sheetOpen && (
        <SecretModal
          key={editing?.id ?? 'new'}
          onClose={() => setSheetOpen(false)}
          onSave={handleSave}
          editingSecret={editing}
          t={t}
          existingCategories={categories.map((c) => c.name)}
        />
      )}

      {settingsOpen && (
        <SettingsSheet
          t={t}
          locale={locale}
          onLocaleChange={setLocale}
          theme={theme}
          onThemeChange={setTheme}
          settings={settings}
          onSettingsChange={setSettings}
          onSessionLost={closeVault}
          onClose={() => setSettingsOpen(false)}
        />
      )}

      {pendingDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="anim-fade-in absolute inset-0 bg-overlay"
            onClick={() => setPendingDelete(null)}
            aria-hidden="true"
          />
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="confirm-delete-title"
            aria-describedby="confirm-delete-body"
            className="anim-fade-in relative w-full ring-hair-strong max-w-sm rounded-xl bg-surface p-6"
          >
            <h2 id="confirm-delete-title" className="text-base font-semibold tracking-tight text-ink">
              {t.confirmDeleteTitle}
            </h2>
            <p id="confirm-delete-body" className="mt-2 text-sm leading-relaxed text-ink-2">
              {t.confirmDeleteMessage}
            </p>
            <p className="mt-3 truncate text-sm font-medium text-ink">{pendingDelete.name}</p>
            {deleteFailed && (
              <p role="alert" className="alert mt-3">
                {t.deleteFailed}
              </p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingDelete(null)}
                className="btn btn-outline"
              >
                {t.cancel}
              </button>
              <button
                ref={confirmRef}
                type="button"
                onClick={() => void handleDelete()}
                className="btn btn-danger"
              >
                {t.delete}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface EmptyStateProps {
  title: string;
  subtitle: string;
  actionLabel: string;
  onAction: () => void;
}

const EmptyState: React.FC<EmptyStateProps> = ({ title, subtitle, actionLabel, onAction }) => (
  <div className="flex flex-col items-center px-4 py-24 text-center">
    <h2 className="text-base font-semibold tracking-tight text-ink">{title}</h2>
    <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-ink-2">{subtitle}</p>
    <button type="button" onClick={onAction} className="btn btn-primary mt-5">
      {actionLabel}
    </button>
  </div>
);
