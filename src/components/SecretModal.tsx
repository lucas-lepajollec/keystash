'use client';

import React, { useRef, useState } from 'react';
import { Dices } from 'lucide-react';
import { generateToken } from '@/lib/generateToken';
import type { Translations } from '@/lib/i18n';
import type { SecretData } from './SecretRow';
import { Sheet } from './Sheet';

export interface SecretDraft {
  id?: string;
  name: string;
  secret: string;
  category: string;
  tags: string[];
  notes: string;
}

interface SecretModalProps {
  onClose: () => void;
  onSave: (data: SecretDraft) => Promise<void>;
  editingSecret: SecretData | null;
  t: Translations;
  existingCategories: string[];
}

const SUGGESTED_CATEGORIES = ['AI', 'Development', 'Infrastructure', 'Media', 'Finance', 'Personal'];

export function SecretModal({
  editingSecret,
  t,
  existingCategories,
  onClose,
  onSave,
}: SecretModalProps) {
  const [name, setName] = useState(editingSecret?.name ?? '');
  const [secret, setSecret] = useState('');
  const [category, setCategory] = useState(editingSecret?.category ?? '');
  const [tags, setTags] = useState(editingSecret?.tags.join(', ') ?? '');
  const [notes, setNotes] = useState(editingSecret?.notes ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nameRef = useRef<HTMLInputElement>(null);

  const handleGenerate = () => {
    setSecret(generateToken());
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError(t.fieldRequired);
      nameRef.current?.focus();
      return;
    }
    if (!editingSecret && !secret) {
      setError(t.fieldRequired);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await onSave({
        id: editingSecret?.id,
        name,
        secret,
        category: category.trim(),
        tags: tags
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean),
        notes,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : t.saveFailed);
      setLoading(false);
    }
  };

  const suggestions = Array.from(
    new Set([...SUGGESTED_CATEGORIES, ...existingCategories]),
  ).filter(Boolean);

  return (
    <Sheet
      title={editingSecret ? t.modalEditTitle : t.modalNewTitle}
      onClose={onClose}
      t={t}
      footer={
        <>
          <button type="button" onClick={onClose} className="btn btn-outline">
            {t.cancel}
          </button>
          <button type="submit" form="secret-sheet-form" disabled={loading} className="btn btn-primary">
            {loading && <span className="spinner" aria-hidden="true" />}
            {loading ? t.saving : t.save}
          </button>
        </>
      }
    >
      <form id="secret-sheet-form" onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <p role="alert" className="alert">
            {error}
          </p>
        )}

        <div>
          <label htmlFor="secret-name" className="field-label">
            {t.fieldTitle}
          </label>
          <input
            id="secret-name"
            ref={nameRef}
            data-autofocus
            type="text"
            required
            maxLength={200}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={t.fieldNamePlaceholder}
            className="field"
          />
        </div>

        <div>
          <div className="mb-1.5 flex items-baseline justify-between gap-2">
            <label htmlFor="secret-value" className="field-label !mb-0">
              {t.fieldSecret}
            </label>
            <button
              type="button"
              onClick={handleGenerate}
              className="flex cursor-pointer items-center gap-1.5 text-[13px] text-ink-2 transition-colors hover:text-ink"
            >
              <Dices className="size-3.5" aria-hidden="true" />
              {t.generateToken}
            </button>
          </div>
          <input
            id="secret-value"
            type="text"
            required={!editingSecret}
            autoComplete="off"
            spellCheck={false}
            value={secret}
            onChange={(e) => setSecret(e.target.value)}
            placeholder={
              editingSecret ? t.fieldSecretKeepHint : t.fieldSecretPlaceholder
            }
            className="field font-mono"
          />
        </div>

        <div>
          <label htmlFor="secret-category" className="field-label">
            {t.fieldCategory}
          </label>
          <input
            id="secret-category"
            type="text"
            maxLength={60}
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            placeholder={t.fieldCategoryPlaceholder}
            className="field"
          />
          <div className="-mx-2 mt-1.5 flex flex-wrap gap-0.5">
            {suggestions.map((item) => {
              const active = category === item;
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => setCategory(active ? '' : item)}
                  aria-pressed={active}
                  className={`cursor-pointer rounded-md px-2 py-1 text-[13px] transition-colors ${
                    active ? 'bg-accent text-white' : 'text-ink-2 hover:bg-sunken hover:text-ink'
                  }`}
                >
                  {item}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label htmlFor="secret-tags" className="field-label">
            {t.fieldTags}
          </label>
          <input
            id="secret-tags"
            type="text"
            value={tags}
            onChange={(e) => setTags(e.target.value)}
            placeholder={t.fieldTagsPlaceholder}
            className="field"
          />
        </div>

        <div>
          <label htmlFor="secret-notes" className="field-label">
            {t.fieldNotes}
          </label>
          <textarea
            id="secret-notes"
            rows={3}
            maxLength={2000}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder={t.fieldNotesPlaceholder}
            className="field resize-none"
          />
        </div>
      </form>
    </Sheet>
  );
}
