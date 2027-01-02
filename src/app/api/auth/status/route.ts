import { NextRequest, NextResponse } from 'next/server';
import { getSession } from '@/lib/auth';
import { isSetupComplete } from '@/lib/db';
import { getSettings } from '@/lib/vault';

export async function GET(request: NextRequest) {
  const configured = isSetupComplete();
  const authenticated = configured && getSession(request) !== null;
  return NextResponse.json({
    configured,
    authenticated,
    ...(authenticated ? { settings: getSettings() } : {}),
  });
}
