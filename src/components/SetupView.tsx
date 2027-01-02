'use client';

import React, { useState } from 'react';
import type { Locale, Translations } from '@/lib/i18n';
import { MIN_PASSWORD_LENGTH } from '@/lib/settings';
import type { Theme } from '@/lib/useStoredValue';
import { AuthShell } from './AuthShell';
import { PasswordField } from './PasswordField';

interface SetupViewProps {
  t: Translations;
  currentLocale: Locale;
  onLocaleChange: (loc: Locale) => void;
  onThemeChange: (theme: Theme) => void;
  onSetupSuccess: () => void;
}

export const SetupView: React.FC<SetupViewProps> = ({
  t,
  currentLocale,
  onLocaleChange,
  onThemeChange,
  onSetupSuccess,
}) => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < MIN_PASSWORD_LENGTH) {
      setError(t.passwordTooShort);
      return;
    }

    if (password !== confirmPassword) {
      setError(t.passwordMismatch);
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      if (!res.ok) {
        setError(t.setupFailed);
        setLoading(false);
        return;
      }

      onSetupSuccess();
    } catch {
      setError(t.connectionError);
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title={t.setupTitle}
      subtitle={t.setupSubtitle}
      error={error}
      locale={currentLocale}
      t={t}
      onLocaleChange={onLocaleChange}
      onThemeChange={onThemeChange}
      submitLabel={t.setupButton}
      loading={loading}
      onSubmit={handleSubmit}
    >      <PasswordField
        label={t.masterPasswordLabel}
        value={password}
        onChange={setPassword}
        autoComplete="new-password"
        placeholder={t.masterPasswordPlaceholder}
        autoFocus
        t={t}
      />
      <PasswordField
        label={t.confirmPasswordLabel}
        value={confirmPassword}
        onChange={setConfirmPassword}
        autoComplete="new-password"
        t={t}
      />
    </AuthShell>
  );
};
