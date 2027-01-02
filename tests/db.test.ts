import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import Database from 'better-sqlite3';
import {
  initSchema,
  setDbForTesting,
  setConfig,
  getConfig,
  isSetupComplete,
  saveSession,
  touchSession,
  countOtherSessions,
  deleteOtherSessions,
  capSessions,
  deleteSession,
  createSecret,
  getAllSecrets,
  getSecretById,
  updateSecret,
  deleteSecret,
} from '@/lib/db';

describe('Database Module', () => {
  let db: Database.Database;

  beforeEach(() => {
    db = new Database(':memory:');
    initSchema(db);
    setDbForTesting(db);
  });

  afterEach(() => {
    db.close();
    setDbForTesting(null);
  });

  it('should initialize config and report setup completion', () => {
    expect(isSetupComplete()).toBe(false);
    setConfig('master_password_hash', 'hash123');
    expect(isSetupComplete()).toBe(true);
    expect(getConfig('master_password_hash')).toBe('hash123');
  });

  it('should manage sessions correctly', () => {
    const tokenHash = 'test_token_hash_abc';
    saveSession(tokenHash, 3600); // 1 hour

    expect(touchSession(tokenHash)).toBe(true);
    expect(touchSession('non_existent')).toBe(false);

    deleteSession(tokenHash);
    expect(touchSession(tokenHash)).toBe(false);
  });

  it('should drop a session that stayed idle longer than the auto-lock delay', () => {
    saveSession('idle', 3600);
    db.prepare('UPDATE sessions SET last_seen_at = ?').run(Date.now() - 10 * 60_000);

    expect(touchSession('idle', 15 * 60_000)).toBe(true); // also records activity
    db.prepare('UPDATE sessions SET last_seen_at = ?').run(Date.now() - 10 * 60_000);
    expect(touchSession('idle', 5 * 60_000)).toBe(false);
    expect(touchSession('idle')).toBe(false); // deleted, not just refused
  });

  it('should sign out other sessions and shorten open ones', () => {
    saveSession('mine', 3600);
    saveSession('phone', 3600);
    expect(countOtherSessions('mine')).toBe(1);
    deleteOtherSessions('mine');
    expect(touchSession('phone')).toBe(false);
    expect(touchSession('mine')).toBe(true);

    capSessions(0);
    expect(touchSession('mine')).toBe(false);
  });

  it('should add the activity column to a vault created by 0.1.0', () => {
    const old = new Database(':memory:');
    old.exec(
      'CREATE TABLE sessions (token_hash TEXT PRIMARY KEY, expires_at INTEGER NOT NULL, created_at INTEGER NOT NULL)',
    );
    old.prepare('INSERT INTO sessions VALUES (?, ?, ?)').run('kept', Date.now() + 60_000, 42);
    initSchema(old);
    initSchema(old);
    expect(old.prepare('SELECT last_seen_at FROM sessions').get()).toEqual({ last_seen_at: 42 });
    old.close();
  });

  it('should perform CRUD operations on secrets', () => {
    const secret = createSecret({
      name: 'Anthropic Key',
      category: 'AI',
      tags: ['production', 'claude'],
      notes: 'Testing note',
      encrypted_value: 'iv:tag:cipher',
      masked_preview: 'sk-ant-••••••••3456',
    });

    expect(secret.id).toBeDefined();
    expect(secret.name).toBe('Anthropic Key');
    expect(secret.tags).toEqual(['production', 'claude']);

    const all = getAllSecrets();
    expect(all.length).toBe(1);
    expect(all[0].name).toBe('Anthropic Key');

    const fetched = getSecretById(secret.id);
    expect(fetched).not.toBeNull();
    expect(fetched?.name).toBe('Anthropic Key');

    const updated = updateSecret(secret.id, {
      name: 'Anthropic Key Updated',
      notes: 'New note',
    });
    expect(updated?.name).toBe('Anthropic Key Updated');
    expect(updated?.notes).toBe('New note');

    const deleted = deleteSecret(secret.id);
    expect(deleted).toBe(true);
    expect(getAllSecrets().length).toBe(0);
  });
});
