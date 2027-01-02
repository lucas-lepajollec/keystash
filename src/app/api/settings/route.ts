import { NextRequest, NextResponse } from 'next/server';
import { getSession, unauthorized } from '@/lib/auth';
import { countOtherSessions } from '@/lib/db';
import { getSettings, saveSettings } from '@/lib/vault';

export async function GET(request: NextRequest) {
  const session = getSession(request);
  if (!session) return unauthorized();
  return NextResponse.json({
    settings: getSettings(),
    otherSessions: countOtherSessions(session),
  });
}

export async function PUT(request: NextRequest) {
  if (!getSession(request)) return unauthorized();
  return NextResponse.json({ settings: saveSettings(await request.json().catch(() => null)) });
}
