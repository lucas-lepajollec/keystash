import { NextRequest, NextResponse } from 'next/server';
import { COOKIE_NAME, clearSessionCookie, hashSessionToken } from '@/lib/auth';
import { deleteSession } from '@/lib/db';

export async function POST(request: NextRequest) {
  const token = request.cookies.get(COOKIE_NAME)?.value;
  if (token) deleteSession(hashSessionToken(token));

  const response = NextResponse.json({ success: true });
  clearSessionCookie(request, response);
  return response;
}
