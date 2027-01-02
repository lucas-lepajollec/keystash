import { NextRequest, NextResponse } from 'next/server';
import { getSession, unauthorized } from '@/lib/auth';
import { addSecret, listSecrets, parseSecretInput } from '@/lib/vault';

export async function GET(request: NextRequest) {
  if (!getSession(request)) return unauthorized();
  return NextResponse.json({ secrets: listSecrets() });
}

export async function POST(request: NextRequest) {
  if (!getSession(request)) return unauthorized();

  const input = parseSecretInput(await request.json().catch(() => null), { partial: false });
  if (!input) return NextResponse.json({ error: 'Invalid secret' }, { status: 400 });

  return NextResponse.json({ secret: addSecret(input) });
}
