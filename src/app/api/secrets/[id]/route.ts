import { NextRequest, NextResponse } from 'next/server';
import { getSession, unauthorized } from '@/lib/auth';
import { deleteSecret } from '@/lib/db';
import { editSecret, parseSecretInput } from '@/lib/vault';

type Context = { params: Promise<{ id: string }> };

const notFound = () => NextResponse.json({ error: 'Secret not found' }, { status: 404 });

export async function PUT(request: NextRequest, { params }: Context) {
  if (!getSession(request)) return unauthorized();

  const input = parseSecretInput(await request.json().catch(() => null), { partial: true });
  if (!input) return NextResponse.json({ error: 'Invalid secret' }, { status: 400 });

  const secret = editSecret((await params).id, input);
  return secret ? NextResponse.json({ secret }) : notFound();
}

export async function DELETE(request: NextRequest, { params }: Context) {
  if (!getSession(request)) return unauthorized();
  return deleteSecret((await params).id) ? NextResponse.json({ success: true }) : notFound();
}
