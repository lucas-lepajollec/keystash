import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // 96 bits for GCM
const TAG_LENGTH = 16; // 128 bits
const KEY_LENGTH = 32; // 256 bits

let cachedMasterKey: Buffer | null = null;

export function getDataDir(): string {
  const dir = path.resolve(/* turbopackIgnore: true */ process.cwd(), process.env.KEYSTASH_DATA_DIR || 'data');
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
  }
  return dir;
}

/** Accepts 64 hex characters, or 32 raw characters for the environment variable. */
function parseMasterKey(raw: string, allowRaw: boolean): Buffer {
  if (/^[0-9a-f]{64}$/i.test(raw)) return Buffer.from(raw, 'hex');
  const bytes = Buffer.from(raw, 'utf8');
  if (allowRaw && bytes.length === KEY_LENGTH) return bytes;
  // Never fall back to another key: new secrets would be encrypted with one
  // key and the existing ones with another.
  throw new Error('The KeyStash master key must be 64 hexadecimal characters.');
}

function masterKeyPath(): string {
  return path.join(getDataDir(), 'master.key');
}

/** False when the next `getMasterKey()` would generate a brand new key. */
export function hasMasterKey(): boolean {
  return Boolean(
    cachedMasterKey ||
      process.env.KEYSTASH_MASTER_KEY ||
      process.env.APP_ENCRYPTION_KEY ||
      fs.existsSync(masterKeyPath()),
  );
}

export function getMasterKey(): Buffer {
  if (cachedMasterKey) {
    return cachedMasterKey;
  }

  // 1. Environment variable override
  const envKey = process.env.KEYSTASH_MASTER_KEY || process.env.APP_ENCRYPTION_KEY;
  if (envKey) {
    cachedMasterKey = parseMasterKey(envKey.trim(), true);
    return cachedMasterKey;
  }

  // 2. Persistent data volume
  const keyPath = masterKeyPath();
  if (fs.existsSync(keyPath)) {
    cachedMasterKey = parseMasterKey(fs.readFileSync(keyPath, 'utf8').trim(), false);
    return cachedMasterKey;
  }

  // 3. First start: generate a random 256-bit key. `wx` never overwrites a file.
  const newKey = randomBytes(KEY_LENGTH);
  fs.writeFileSync(keyPath, newKey.toString('hex') + '\n', { mode: 0o600, flag: 'wx' });

  cachedMasterKey = newKey;
  return cachedMasterKey;
}

export function setMasterKeyForTesting(key: Buffer | null): void {
  cachedMasterKey = key;
}

/**
 * Encrypts a string using AES-256-GCM.
 * Output format: `ivHex:tagHex:ciphertextHex`
 */
export function encryptSecret(plainText: string, masterKey = getMasterKey()): string {
  const iv = randomBytes(IV_LENGTH);
  const cipher = createCipheriv(ALGORITHM, masterKey, iv);

  let ciphertext = cipher.update(plainText, 'utf8', 'hex');
  ciphertext += cipher.final('hex');
  const tag = cipher.getAuthTag();

  return `${iv.toString('hex')}:${tag.toString('hex')}:${ciphertext}`;
}

/**
 * Decrypts an AES-256-GCM encrypted payload.
 */
export function decryptSecret(payload: string, masterKey = getMasterKey()): string {
  const parts = payload.split(':');
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted payload format.');
  }

  const [ivHex, tagHex, ciphertextHex] = parts;
  const iv = Buffer.from(ivHex, 'hex');
  const tag = Buffer.from(tagHex, 'hex');

  if (iv.length !== IV_LENGTH || tag.length !== TAG_LENGTH) {
    throw new Error('Invalid IV or auth tag length.');
  }

  const decipher = createDecipheriv(ALGORITHM, masterKey, iv, { authTagLength: TAG_LENGTH });
  decipher.setAuthTag(tag);

  let decrypted = decipher.update(ciphertextHex, 'hex', 'utf8');
  decrypted += decipher.final('utf8');

  return decrypted;
}

/**
 * Generates a clean, masked representation of a secret.
 */
export function generateMaskedPreview(secret: string): string {
  if (!secret) return '••••••••';
  const len = secret.length;

  if (len <= 8) {
    return '••••••••';
  }

  // Common token prefixes
  const commonPrefixes = [
    'sk-ant-',
    'sk-proj-',
    'sk-',
    'ghp_',
    'gho_',
    'glpat-',
    'xoxb-',
    'xoxp-',
    'npm_',
    'hf_',
    'dop_v1_',
    'v1.0-',
    'fj_',
  ];

  for (const prefix of commonPrefixes) {
    if (secret.startsWith(prefix) && len > prefix.length + 6) {
      const suffix = secret.slice(-4);
      return `${prefix}••••••••${suffix}`;
    }
  }

  // Generic formatting: keep first 3 chars, mask middle, keep last 4 chars
  const prefix = secret.slice(0, 3);
  const suffix = secret.slice(-4);
  return `${prefix}••••••••${suffix}`;
}
