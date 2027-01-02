import { NextRequest, NextResponse } from 'next/server';
import {
  generateSessionToken,
  hashSessionToken,
  reserveAttempt,
  setSessionCookie,
  tooManyAttempts,
  verifyPassword,
} from '@/lib/auth';
import { getConfig, saveSession } from '@/lib/db';
import { getSettings } from '@/lib/vault';

export async function POST(request: NextRequest) {
  const hash = getConfig('master_password_hash');
  if (!hash) return NextResponse.json({ error: 'Vault is not initialized.' }, { status: 400 });

  const body = await request.json().catch(() => null);
  if (typeof body?.password !== 'string') {
    return NextResponse.json({ error: 'Password is required.' }, { status: 400 });
  }

  const giveBack = reserveAttempt(request);
  if (!giveBack) return tooManyAttempts();
  if (!(await verifyPassword(body.password, hash))) {
    return NextResponse.json({ error: 'Incorrect master password.' }, { status: 401 });
  }
  giveBack();

  const token = generateSessionToken();
  const ttl = getSettings().sessionDays * 86_400;
  saveSession(hashSessionToken(token), ttl);

  const response = NextResponse.json({ success: true });
  setSessionCookie(request, response, token, ttl);
  return response;
}
