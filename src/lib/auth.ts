import { createHash, randomBytes } from 'node:crypto';
import { hash as argon2Hash, verify as argon2Verify } from '@node-rs/argon2';
import { NextResponse, type NextRequest } from 'next/server';
import { touchSession } from './db';
import { MAX_PASSWORD_LENGTH } from './settings';
import { getSettings } from './vault';

export const COOKIE_NAME = 'keystash_session';

/* ---------- password ---------- */

export async function hashPassword(password: string): Promise<string> {
  return argon2Hash(password, {
    memoryCost: 19456, // 19 MiB
    timeCost: 2,
    parallelism: 1,
  });
}

export async function verifyPassword(candidate: string, hash: string): Promise<boolean> {
  if (candidate.length > MAX_PASSWORD_LENGTH) return false;
  try {
    return await argon2Verify(hash, candidate);
  } catch {
    return false;
  }
}

/* ---------- attempt limits ---------- */

const WINDOW_MS = 15 * 60 * 1000;
const MAX_PER_CLIENT = 5;
/**
 * The client address comes from a header that a direct caller can forge, so a
 * second limit counts every failure whatever address it claims.
 */
const MAX_TOTAL = 30;

interface Bucket {
  attempts: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();
const TOTAL = 'total';

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get('x-forwarded-for');
  return forwarded?.split(',')[0].trim() || request.headers.get('x-real-ip') || 'unknown';
}

function openBucket(key: string, now: number): Bucket {
  const existing = buckets.get(key);
  if (existing && existing.resetAt > now) return existing;
  const bucket = { attempts: 0, resetAt: now + WINDOW_MS };
  buckets.set(key, bucket);
  return bucket;
}

/**
 * Reserves one password attempt. It is counted before the password is checked,
 * so parallel requests cannot slip through together. Returns a function that
 * gives the attempt back after a success, or `null` when the limit is reached.
 */
export function reserveAttempt(request: NextRequest): (() => void) | null {
  const now = Date.now();
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }

  const total = openBucket(TOTAL, now);
  if (total.attempts >= MAX_TOTAL) return null;

  const key = `ip:${getClientIp(request)}`;
  const client = openBucket(key, now);
  if (client.attempts >= MAX_PER_CLIENT) return null;

  total.attempts += 1;
  client.attempts += 1;
  return () => {
    total.attempts -= 1;
    buckets.delete(key);
  };
}

export function resetAttemptsForTesting(): void {
  buckets.clear();
}

export function tooManyAttempts(): NextResponse {
  return NextResponse.json(
    { error: 'Too many failed attempts. Please wait 15 minutes.' },
    { status: 429, headers: { 'Retry-After': String(WINDOW_MS / 1000) } },
  );
}

/* ---------- sessions ---------- */

export function hashSessionToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function generateSessionToken(): string {
  return randomBytes(32).toString('base64url');
}

/** Returns the hash of the current valid session, or `null`. */
export function getSession(request: NextRequest): string | null {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  if (!token) return null;
  const hash = hashSessionToken(token);
  return touchSession(hash, getSettings().autoLockMinutes * 60_000) ? hash : null;
}

export function unauthorized(): NextResponse {
  return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
}

/** HTTPS can end at a reverse proxy; plain HTTP on a LAN must keep working. */
function isHttps(request: NextRequest): boolean {
  const forwarded = request.headers.get('x-forwarded-proto')?.split(',')[0].trim();
  return process.env.HTTPS === 'true' || (forwarded ?? request.nextUrl.protocol) === 'https';
}

export function setSessionCookie(
  request: NextRequest,
  response: NextResponse,
  token: string,
  maxAge: number,
): void {
  response.cookies.set({
    name: COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: 'lax',
    secure: isHttps(request),
    path: '/',
    maxAge,
  });
}

export function clearSessionCookie(request: NextRequest, response: NextResponse): void {
  setSessionCookie(request, response, '', 0);
}
