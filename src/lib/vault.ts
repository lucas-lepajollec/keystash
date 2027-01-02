import {
  decryptSecret,
  encryptSecret,
  generateMaskedPreview,
  hasMasterKey,
} from './crypto';
import {
  capSessions,
  countSecrets,
  createSecret,
  getAllSecrets,
  getConfig,
  getSecretById,
  setConfig,
  updateSecret,
  type SecretItem,
} from './db';
import { DEFAULT_SETTINGS, pickSettings, type VaultSettings } from './settings';

/* ---------- settings ---------- */

export function getSettings(): VaultSettings {
  let stored: unknown;
  try {
    stored = JSON.parse(getConfig('settings') ?? '{}');
  } catch {
    stored = {};
  }
  return { ...DEFAULT_SETTINGS, ...pickSettings(stored) };
}

export function saveSettings(input: unknown): VaultSettings {
  const next = { ...getSettings(), ...pickSettings(input) };
  setConfig('settings', JSON.stringify(next));
  capSessions(next.sessionDays * 86_400);
  return next;
}

/* ---------- secrets ---------- */

const LIMITS = { name: 200, category: 60, notes: 2000, secret: 65_536, tag: 40, tags: 20 };

export interface SecretInput {
  name?: string;
  category?: string;
  notes?: string;
  tags?: string[];
  secret?: string;
}

/** Returns the cleaned fields, or `null` when one of them is not acceptable. */
export function parseSecretInput(body: unknown, { partial }: { partial: boolean }): SecretInput | null {
  if (!body || typeof body !== 'object') return null;
  const source = body as Record<string, unknown>;
  const input: SecretInput = {};

  for (const key of ['name', 'category', 'notes'] as const) {
    const value = source[key];
    if (value === undefined) continue;
    if (typeof value !== 'string' || value.trim().length > LIMITS[key]) return null;
    input[key] = value.trim();
  }
  if (input.name === '' || (!partial && !input.name)) return null;
  if (input.category === '') input.category = 'General';

  if (source.tags !== undefined) {
    if (!Array.isArray(source.tags) || source.tags.length > LIMITS.tags) return null;
    const tags = source.tags.map((tag) => String(tag).trim()).filter(Boolean);
    if (tags.some((tag) => tag.length > LIMITS.tag)) return null;
    input.tags = [...new Set(tags)];
  }

  // An empty value on update means "keep the current one".
  const { secret } = source;
  if (secret !== undefined && secret !== '') {
    if (typeof secret !== 'string' || secret.length > LIMITS.secret) return null;
    input.secret = secret;
  } else if (!partial) {
    return null;
  }

  return input;
}

/**
 * A missing key next to existing secrets means the volume was restored
 * incompletely. Generating a new key there would hide the real problem.
 */
function assertKeyAvailable(): void {
  if (!hasMasterKey() && countSecrets() > 0) {
    throw new Error('master.key is missing but the vault holds secrets. Restore the key file.');
  }
}

function seal(secret: string) {
  assertKeyAvailable();
  return { encrypted_value: encryptSecret(secret), masked_preview: generateMaskedPreview(secret) };
}

/** The shape sent to an authenticated browser. */
function present(item: SecretItem) {
  const { encrypted_value, ...rest } = item;
  try {
    assertKeyAvailable();
    return { ...rest, value: decryptSecret(encrypted_value), unreadable: false };
  } catch {
    return { ...rest, value: '', unreadable: true };
  }
}

export function listSecrets() {
  return getAllSecrets().map(present);
}

export function addSecret(input: SecretInput) {
  return present(
    createSecret({
      name: input.name ?? '',
      category: input.category ?? 'General',
      tags: input.tags ?? [],
      notes: input.notes ?? '',
      ...seal(input.secret ?? ''),
    }),
  );
}

export function editSecret(id: string, { secret, ...fields }: SecretInput) {
  if (!getSecretById(id)) return null;
  const updated = updateSecret(id, { ...fields, ...(secret ? seal(secret) : {}) });
  return updated && present(updated);
}
