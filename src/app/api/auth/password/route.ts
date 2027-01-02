import { NextRequest, NextResponse } from 'next/server';
import {
  generateSessionToken,
  getSession,
  hashPassword,
  hashSessionToken,
  reserveAttempt,
  setSessionCookie,
  tooManyAttempts,
  unauthorized,
  verifyPassword,
} from '@/lib/auth';
import { getConfig, replacePassword } from '@/lib/db';
import { isAcceptablePassword } from '@/lib/settings';
import { getSettings } from '@/lib/vault';

/** Changes the master password and signs out every other browser. */
export async function POST(request: NextRequest) {
  if (!getSession(request)) return unauthorized();

  const body = await request.json().catch(() => null);
  if (typeof body?.currentPassword !== 'string' || !isAcceptablePassword(body?.newPassword)) {
    return NextResponse.json({ error: 'Password is too short or too long.' }, { status: 400 });
  }

  const giveBack = reserveAttempt(request);
  if (!giveBack) return tooManyAttempts();
  const currentHash = getConfig('master_password_hash');
  if (!currentHash || !(await verifyPassword(body.currentPassword, currentHash))) {
    // 403, not 401: the session is still valid, only the password is wrong.
    return NextResponse.json({ error: 'Incorrect master password.' }, { status: 403 });
  }
  giveBack();

  const token = generateSessionToken();
  const ttl = getSettings().sessionDays * 86_400;
  replacePassword(await hashPassword(body.newPassword), hashSessionToken(token), ttl);

  const response = NextResponse.json({ success: true });
  setSessionCookie(request, response, token, ttl);
  return response;
}
