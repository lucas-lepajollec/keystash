'use client';

import React, { useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import type { Translations } from '@/lib/i18n';

interface PasswordFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: 'current-password' | 'new-password';
  placeholder?: string;
  autoFocus?: boolean;
  t: Translations;
}

export const PasswordField: React.FC<PasswordFieldProps> = ({
  label,
  value,
  onChange,
  autoComplete,
  placeholder,
  autoFocus,
  t,
}) => {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const Icon = visible ? EyeOff : Eye;

  return (
    <div>
      <label htmlFor={id} className="field-label">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={visible ? 'text' : 'password'}
          required
          autoFocus={autoFocus}
          autoComplete={autoComplete}
          autoCapitalize="none"
          spellCheck={false}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="field pr-10"
        />
        <button
          type="button"
          onClick={() => setVisible((v) => !v)}
          className="btn btn-sm btn-icon absolute right-0.5 top-0.5"
          aria-label={visible ? t.hidePassword : t.showPassword}
          aria-pressed={visible}
        >
          <Icon className="size-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};
