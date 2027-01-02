import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { getDataDir } from './crypto';

export interface SecretItem {
  id: string;
  name: string;
  category: string;
  tags: string[];
  notes: string;
  encrypted_value: string;
  masked_preview: string;
  created_at: number;
  updated_at: number;
}

let dbInstance: Database.Database | null = null;

export function getDb(): Database.Database {
  if (dbInstance) {
    return dbInstance;
  }

  const dataDir = getDataDir();
  const dbPath = path.join(dataDir, 'keystash.db');

  dbInstance = new Database(dbPath);

  // Enable WAL mode for high performance concurrent reads and writes
  dbInstance.pragma('journal_mode = WAL');
  dbInstance.pragma('foreign_keys = ON');
  // Overwrite deleted rows instead of leaving old ciphertext in free pages.
  dbInstance.pragma('secure_delete = ON');

  initSchema(dbInstance);
  flushWal(dbInstance);

  // Only the service account may read the vault, like `master.key`.
  for (const suffix of ['', '-wal', '-shm']) {
    try {
      fs.chmodSync(dbPath + suffix, 0o600);
    } catch {
      // Missing side file, or a filesystem without POSIX permissions
    }
  }

  return dbInstance;
}

export function setDbForTesting(db: Database.Database | null): void {
  dbInstance = db;
}

/**
 * Moves pending writes into `keystash.db` itself. Without this a small vault
 * can live in the `-wal` side file for months, and copying only the database
 * would produce an empty backup.
 */
function flushWal(db: Database.Database): void {
  db.pragma('wal_checkpoint(TRUNCATE)');
}

export function initSchema(db: Database.Database): void {
  db.exec(`
    CREATE TABLE IF NOT EXISTS config (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS secrets (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'General',
      tags TEXT NOT NULL DEFAULT '[]',
      notes TEXT NOT NULL DEFAULT '',
      encrypted_value TEXT NOT NULL,
      masked_preview TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token_hash TEXT PRIMARY KEY,
      expires_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      last_seen_at INTEGER NOT NULL DEFAULT 0
    );

    CREATE INDEX IF NOT EXISTS idx_secrets_category ON secrets(category);
    CREATE INDEX IF NOT EXISTS idx_secrets_name ON secrets(name);
  `);

  // Vaults created by 0.1.0 have no activity column.
  const columns = db.pragma('table_info(sessions)') as Array<{ name: string }>;
  if (!columns.some((column) => column.name === 'last_seen_at')) {
    db.exec('ALTER TABLE sessions ADD COLUMN last_seen_at INTEGER NOT NULL DEFAULT 0');
    db.exec('UPDATE sessions SET last_seen_at = created_at');
  }
}

// Config helpers
export function getConfig(key: string): string | null {
  const db = getDb();
  const stmt = db.prepare('SELECT value FROM config WHERE key = ?');
  const row = stmt.get(key) as { value: string } | undefined;
  return row ? row.value : null;
}

export function setConfig(key: string, value: string): void {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO config (key, value, updated_at)
    VALUES (?, ?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
  `);
  stmt.run(key, value, Date.now());
}

export function isSetupComplete(): boolean {
  return getConfig('master_password_hash') !== null;
}

// Session helpers
export function saveSession(tokenHash: string, ttlSeconds: number): void {
  const db = getDb();
  const now = Date.now();

  db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(now);
  db.prepare(`
    INSERT INTO sessions (token_hash, expires_at, created_at, last_seen_at)
    VALUES (?, ?, ?, ?)
  `).run(tokenHash, now + ttlSeconds * 1000, now, now);
}

/**
 * Checks a session and records the activity. `idleMs` is the auto-lock delay;
 * 0 disables it. An idle session is deleted, so it cannot be revived later.
 */
export function touchSession(tokenHash: string, idleMs = 0): boolean {
  const db = getDb();
  const now = Date.now();
  const row = db
    .prepare('SELECT expires_at, last_seen_at FROM sessions WHERE token_hash = ?')
    .get(tokenHash) as { expires_at: number; last_seen_at: number } | undefined;
  if (!row) return false;

  if (row.expires_at <= now || (idleMs > 0 && row.last_seen_at + idleMs <= now)) {
    deleteSession(tokenHash);
    return false;
  }

  db.prepare('UPDATE sessions SET last_seen_at = ? WHERE token_hash = ?').run(now, tokenHash);
  return true;
}

export function deleteSession(tokenHash: string): void {
  getDb().prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash);
}

export function countOtherSessions(tokenHash: string): number {
  const row = getDb()
    .prepare('SELECT COUNT(*) AS n FROM sessions WHERE token_hash <> ? AND expires_at > ?')
    .get(tokenHash, Date.now()) as { n: number };
  return row.n;
}

export function deleteOtherSessions(tokenHash: string): number {
  return getDb().prepare('DELETE FROM sessions WHERE token_hash <> ?').run(tokenHash).changes;
}

/** Shortens sessions that are already open when the maximum duration is lowered. */
export function capSessions(ttlSeconds: number): void {
  getDb()
    .prepare('UPDATE sessions SET expires_at = MIN(expires_at, created_at + ?)')
    .run(ttlSeconds * 1000);
}

/** Replaces the password and every session in one step. */
export function replacePassword(passwordHash: string, sessionHash: string, ttlSeconds: number): void {
  getDb().transaction(() => {
    setConfig('master_password_hash', passwordHash);
    getDb().prepare('DELETE FROM sessions').run();
    saveSession(sessionHash, ttlSeconds);
  })();
  flushWal(getDb());
}

// Secret helpers
type SecretRecord = Omit<SecretItem, 'tags'> & { tags: string };

export function countSecrets(): number {
  return (getDb().prepare('SELECT COUNT(*) AS n FROM secrets').get() as { n: number }).n;
}

export function getAllSecrets(): SecretItem[] {
  const db = getDb();
  const stmt = db.prepare('SELECT * FROM secrets ORDER BY updated_at DESC');
  const rows = stmt.all() as SecretRecord[];

  return rows.map((r) => ({
    ...r,
    tags: JSON.parse(r.tags || '[]'),
  }));
}

export function getSecretById(id: string): SecretItem | null {
  const db = getDb();
  const stmt = db.prepare('SELECT * FROM secrets WHERE id = ?');
  const row = stmt.get(id) as SecretRecord | undefined;

  if (!row) return null;

  return {
    ...row,
    tags: JSON.parse(row.tags || '[]'),
  };
}

export function createSecret(data: {
  name: string;
  category: string;
  tags: string[];
  notes?: string;
  encrypted_value: string;
  masked_preview: string;
}): SecretItem {
  const db = getDb();
  const id = randomUUID();
  const now = Date.now();

  const stmt = db.prepare(`
    INSERT INTO secrets (id, name, category, tags, notes, encrypted_value, masked_preview, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  stmt.run(
    id,
    data.name.trim(),
    data.category.trim() || 'General',
    JSON.stringify(data.tags || []),
    data.notes?.trim() || '',
    data.encrypted_value,
    data.masked_preview,
    now,
    now
  );
  flushWal(db);

  return {
    id,
    name: data.name.trim(),
    category: data.category.trim() || 'General',
    tags: data.tags || [],
    notes: data.notes?.trim() || '',
    encrypted_value: data.encrypted_value,
    masked_preview: data.masked_preview,
    created_at: now,
    updated_at: now,
  };
}

export function updateSecret(
  id: string,
  data: Partial<{
    name: string;
    category: string;
    tags: string[];
    notes: string;
    encrypted_value: string;
    masked_preview: string;
  }>
): SecretItem | null {
  const db = getDb();
  const existing = getSecretById(id);
  if (!existing) return null;

  const now = Date.now();
  const updated: SecretItem = {
    ...existing,
    name: data.name !== undefined ? data.name.trim() : existing.name,
    category: data.category !== undefined ? data.category.trim() : existing.category,
    tags: data.tags !== undefined ? data.tags : existing.tags,
    notes: data.notes !== undefined ? data.notes.trim() : existing.notes,
    encrypted_value: data.encrypted_value !== undefined ? data.encrypted_value : existing.encrypted_value,
    masked_preview: data.masked_preview !== undefined ? data.masked_preview : existing.masked_preview,
    updated_at: now,
  };

  const stmt = db.prepare(`
    UPDATE secrets
    SET name = ?, category = ?, tags = ?, notes = ?, encrypted_value = ?, masked_preview = ?, updated_at = ?
    WHERE id = ?
  `);

  stmt.run(
    updated.name,
    updated.category,
    JSON.stringify(updated.tags),
    updated.notes,
    updated.encrypted_value,
    updated.masked_preview,
    now,
    id
  );
  flushWal(db);

  return updated;
}

export function deleteSecret(id: string): boolean {
  const db = getDb();
  const stmt = db.prepare('DELETE FROM secrets WHERE id = ?');
  const res = stmt.run(id);
  flushWal(db);
  return res.changes > 0;
}
