'use client';

import React, { useState } from 'react';
import type { Locale, Translations } from '@/lib/i18n';
import type { Theme } from '@/lib/useStoredValue';
import { AuthShell } from './AuthShell';
import { PasswordField } from './PasswordField';

interface LoginViewProps {
  t: Translations;
  currentLocale: Locale;
  onLocaleChange: (loc: Locale) => void;
  onThemeChange: (theme: Theme) => void;
  onLoginSuccess: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({
  t,
  currentLocale,
  onLocaleChange,
  onThemeChange,
  onLoginSuccess,
}) => {
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      if (!res.ok) {
        setError(
          res.status === 429 ? t.rateLimited : res.status === 401 ? t.invalidPassword : t.connectionError,
        );
        setLoading(false);
        return;
      }

      onLoginSuccess();
    } catch {
      setError(t.connectionError);
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title={t.loginTitle}
      subtitle={t.loginSubtitle}
      error={error}
      locale={currentLocale}
      t={t}
      onLocaleChange={onLocaleChange}
      onThemeChange={onThemeChange}
      submitLabel={t.loginButton}
      loading={loading}
      onSubmit={handleSubmit}
    >
      <PasswordField
        label={t.masterPasswordLabel}
        value={password}
        onChange={setPassword}
        autoComplete="current-password"
        autoFocus
        t={t}
      />
    </AuthShell>
  );
};
