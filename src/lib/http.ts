/**
 * Rejects writes sent by another site. Apps on the same NAS share the
 * hostname and only differ by port, which SameSite cookies do not separate.
 */
export function isSameOrigin(headers: Headers): boolean {
  const site = headers.get('sec-fetch-site');
  if (site) return site === 'same-origin' || site === 'none';

  // Browsers omit Sec-Fetch-Site over plain HTTP but still send Origin.
  const origin = headers.get('origin');
  if (!origin) return true;
  try {
    const { host } = new URL(origin);
    return host === headers.get('host') || host === headers.get('x-forwarded-host');
  } catch {
    return false;
  }
}

export function contentSecurityPolicy(nonce: string, dev: boolean): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');
}
