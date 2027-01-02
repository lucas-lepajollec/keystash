import { NextRequest, NextResponse } from 'next/server';
import { generateSessionToken, hashPassword, hashSessionToken, setSessionCookie } from '@/lib/auth';
import { isSetupComplete, replacePassword } from '@/lib/db';
import { isAcceptablePassword } from '@/lib/settings';
import { getSettings } from '@/lib/vault';

const alreadyDone = () =>
  NextResponse.json({ error: 'Vault is already initialized.' }, { status: 400 });

export async function POST(request: NextRequest) {
  if (isSetupComplete()) return alreadyDone();

  const body = await request.json().catch(() => null);
  if (!isAcceptablePassword(body?.password)) {
    return NextResponse.json({ error: 'Password is too short or too long.' }, { status: 400 });
  }

  const passwordHash = await hashPassword(body.password);
  // Hashing takes a moment: another request may have finished the setup.
  if (isSetupComplete()) return alreadyDone();

  const token = generateSessionToken();
  const ttl = getSettings().sessionDays * 86_400;
  replacePassword(passwordHash, hashSessionToken(token), ttl);

  const response = NextResponse.json({ success: true });
  setSessionCookie(request, response, token, ttl);
  return response;
}
