'use client';

import React, { useEffect, useState } from 'react';
import { LOCALES, type Locale, type Translations } from '@/lib/i18n';
import {
  MIN_PASSWORD_LENGTH,
  SETTING_CHOICES,
  type SettingKey,
  type VaultSettings,
} from '@/lib/settings';
import { THEMES, type Theme } from '@/lib/useStoredValue';
import { PasswordField } from './PasswordField';
import { Sheet } from './Sheet';

const LOCALE_NAMES: Record<Locale, string> = {
  en: 'English',
  fr: 'Français',
  es: 'Español',
  de: 'Deutsch',
};

interface SettingsSheetProps {
  t: Translations;
  locale: Locale;
  onLocaleChange: (locale: Locale) => void;
  theme: Theme;
  onThemeChange: (theme: Theme) => void;
  settings: VaultSettings;
  onSettingsChange: (settings: VaultSettings) => void;
  /** The session ended while the panel was open. */
  onSessionLost: () => void;
  onClose: () => void;
}

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="mb-8 last:mb-0">
    <h3 className="mb-2 text-[13px] font-medium text-ink-3">{title}</h3>
    <div className="ring-hair divide-y divide-line rounded-xl">{children}</div>
  </section>
);

const Row: React.FC<{ label: string; hint?: string; children: React.ReactNode }> = ({
  label,
  hint,
  children,
}) => (
  <div className="flex items-center justify-between gap-4 px-4 py-3">
    <div className="min-w-0">
      <p className="text-sm text-ink">{label}</p>
      {hint && <p className="text-[13px] leading-5 text-ink-3">{hint}</p>}
    </div>
    <div className="shrink-0">{children}</div>
  </div>
);

interface ChoiceProps {
  label: string;
  value: string | number;
  options: Array<{ value: string | number; label: string }>;
  onChange: (value: string) => void;
}

const Choice: React.FC<ChoiceProps> = ({ label, value, options, onChange }) => (
  <select
    aria-label={label}
    value={value}
    onChange={(e) => onChange(e.target.value)}
    className="field w-40"
  >
    {options.map((option) => (
      <option key={option.value} value={option.value}>
        {option.label}
      </option>
    ))}
  </select>
);

const PasswordForm: React.FC<{
  t: Translations;
  onChanged: () => void;
  onSessionLost: () => void;
}> = ({ t, onChanged, onSessionLost }) => {
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [saving, setSaving] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setDone(false);
    if (next.length < MIN_PASSWORD_LENGTH) return setError(t.passwordTooShort);
    if (next !== confirm) return setError(t.passwordMismatch);

    setError(null);
    setSaving(true);
    try {
      const res = await fetch('/api/auth/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword: current, newPassword: next }),
      });
      if (res.ok) {
        setCurrent('');
        setNext('');
        setConfirm('');
        setDone(true);
        onChanged();
      } else if (res.status === 401) {
        onSessionLost();
      } else {
        setError(
          res.status === 403 ? t.invalidPassword : res.status === 429 ? t.rateLimited : t.connectionError,
        );
      }
    } catch {
      setError(t.connectionError);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4 px-4 py-4">
      {error && (
        <p role="alert" className="alert">
          {error}
        </p>
      )}
      <PasswordField
        label={t.currentPassword}
        value={current}
        onChange={setCurrent}
        autoComplete="current-password"
        t={t}
      />
      <PasswordField
        label={t.newPassword}
        value={next}
        onChange={setNext}
        autoComplete="new-password"
        placeholder={t.masterPasswordPlaceholder}
        t={t}
      />
      <PasswordField
        label={t.confirmNewPassword}
        value={confirm}
        onChange={setConfirm}
        autoComplete="new-password"
        t={t}
      />
      <div>
        <p role="status" className={`mb-3 text-[13px] leading-5 ${done ? 'text-ink' : 'text-ink-3'}`}>
          {done ? t.passwordChanged : t.changePasswordHint}
        </p>
        <button type="submit" disabled={saving} className="btn btn-primary w-full">
          {saving && <span className="spinner" aria-hidden="true" />}
          {t.changePassword}
        </button>
      </div>
    </form>
  );
};

export const SettingsSheet: React.FC<SettingsSheetProps> = ({
  t,
  locale,
  onLocaleChange,
  theme,
  onThemeChange,
  settings,
  onSettingsChange,
  onSessionLost,
  onClose,
}) => {
  const [otherSessions, setOtherSessions] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch('/api/settings')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && !cancelled) setOtherSessions(data.otherSessions);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  const save = async (key: SettingKey, value: number) => {
    setFailed(false);
    onSettingsChange({ ...settings, [key]: value });
    const res = await fetch('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ [key]: value }),
    }).catch(() => null);
    if (res?.status === 401) onSessionLost();
    else if (!res?.ok) {
      onSettingsChange(settings);
      setFailed(true);
    }
  };

  const signOutOthers = async () => {
    setFailed(false);
    const res = await fetch('/api/auth/sessions', { method: 'DELETE' }).catch(() => null);
    if (res?.ok) setOtherSessions(0);
    else if (res?.status === 401) onSessionLost();
    else setFailed(true);
  };

  const unit = (value: number, name: 'second' | 'minute' | 'hour' | 'day') =>
    new Intl.NumberFormat(locale, { style: 'unit', unit: name, unitDisplay: 'long' }).format(value);

  const labels: Record<SettingKey, (value: number) => string> = {
    autoLockMinutes: (v) => (v === 0 ? t.never : v === 60 ? unit(1, 'hour') : unit(v, 'minute')),
    revealSeconds: (v) => (v === 60 ? unit(1, 'minute') : unit(v, 'second')),
    sessionDays: (v) => unit(v, 'day'),
  };

  const settingRow = (key: SettingKey, label: string, hint: string) => (
    <Row label={label} hint={hint}>
      <Choice
        label={label}
        value={settings[key]}
        options={SETTING_CHOICES[key].map((value) => ({ value, label: labels[key](value) }))}
        onChange={(value) => void save(key, Number(value))}
      />
    </Row>
  );

  const themeNames: Record<Theme, string> = {
    system: t.themeSystem,
    light: t.themeLight,
    dark: t.themeDark,
  };

  return (
    <Sheet title={t.settings} onClose={onClose} t={t}>
      {failed && (
        <p role="alert" className="alert mb-6">
          {t.settingsFailed}
        </p>
      )}

      <Section title={t.settingsAppearance}>
        <Row label={t.theme}>
          <Choice
            label={t.theme}
            value={theme}
            options={THEMES.map((value) => ({ value, label: themeNames[value] }))}
            onChange={(value) => onThemeChange(value as Theme)}
          />
        </Row>
        <Row label={t.language}>
          <Choice
            label={t.language}
            value={locale}
            options={LOCALES.map((value) => ({ value, label: LOCALE_NAMES[value] }))}
            onChange={(value) => onLocaleChange(value as Locale)}
          />
        </Row>
      </Section>

      <Section title={t.settingsSecurity}>
        {settingRow('autoLockMinutes', t.autoLock, t.autoLockHint)}
        {settingRow('revealSeconds', t.revealFor, t.revealForHint)}
        {settingRow('sessionDays', t.sessionDuration, t.sessionDurationHint)}
        <Row label={t.otherDevices} hint={String(otherSessions)}>
          <button
            type="button"
            onClick={() => void signOutOthers()}
            disabled={otherSessions === 0}
            className="btn btn-outline w-40"
          >
            {t.signOutOthers}
          </button>
        </Row>
      </Section>

      <Section title={t.masterPasswordLabel}>
        <PasswordForm t={t} onChanged={() => setOtherSessions(0)} onSessionLost={onSessionLost} />
      </Section>
    </Sheet>
  );
};
