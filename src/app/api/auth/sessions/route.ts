import { NextRequest, NextResponse } from 'next/server';
import { getSession, unauthorized } from '@/lib/auth';
import { deleteOtherSessions } from '@/lib/db';

/** Signs out every browser except the one making the request. */
export async function DELETE(request: NextRequest) {
  const session = getSession(request);
  if (!session) return unauthorized();
  return NextResponse.json({ removed: deleteOtherSessions(session) });
}
