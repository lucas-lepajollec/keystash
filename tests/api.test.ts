import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import Database from 'better-sqlite3';
import { NextRequest } from 'next/server';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { resetAttemptsForTesting } from '@/lib/auth';
import { setMasterKeyForTesting } from '@/lib/crypto';
import { initSchema, setDbForTesting } from '@/lib/db';
import { isSameOrigin } from '@/lib/http';
import * as login from '@/app/api/auth/login/route';
import * as password from '@/app/api/auth/password/route';
import * as sessions from '@/app/api/auth/sessions/route';
import * as setup from '@/app/api/auth/setup/route';
import * as status from '@/app/api/auth/status/route';
import * as secrets from '@/app/api/secrets/route';
import * as secret from '@/app/api/secrets/[id]/route';
import * as settings from '@/app/api/settings/route';

const PASSWORD = 'correct horse battery';
const NEW_PASSWORD = 'another long password';

let db: Database.Database;
let dataDir: string;

beforeEach(() => {
  dataDir = mkdtempSync(path.join(tmpdir(), 'keystash-'));
  process.env.KEYSTASH_DATA_DIR = dataDir;
  db = new Database(':memory:');
  initSchema(db);
  setDbForTesting(db);
  setMasterKeyForTesting(Buffer.alloc(32, 7));
  resetAttemptsForTesting();
});

afterEach(() => {
  db.close();
  setDbForTesting(null);
  setMasterKeyForTesting(null);
  delete process.env.KEYSTASH_DATA_DIR;
  rmSync(dataDir, { recursive: true });
});

interface Options {
  body?: unknown;
  cookie?: string;
  headers?: Record<string, string>;
}

function request(method: string, { body, cookie, headers }: Options = {}) {
  return new NextRequest('http://vault.test/api', {
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
    headers: { ...headers, ...(cookie ? { cookie } : {}) },
  });
}

const cookieOf = (response: Response) => response.headers.get('set-cookie')!.split(';')[0];
const params = (id: string) => ({ params: Promise.resolve({ id }) });

async function createVault() {
  return cookieOf(await setup.POST(request('POST', { body: { password: PASSWORD } })));
}

async function signIn(value = PASSWORD, headers?: Record<string, string>) {
  return login.POST(request('POST', { body: { password: value }, headers }));
}

describe('access without a session', () => {
  it('refuses every protected route', async () => {
    await createVault();
    const responses = await Promise.all([
      secrets.GET(request('GET')),
      secrets.POST(request('POST', { body: { name: 'a', secret: 'b' } })),
      secret.PUT(request('PUT', { body: {} }), params('x')),
      secret.DELETE(request('DELETE'), params('x')),
      settings.GET(request('GET')),
      settings.PUT(request('PUT', { body: {} })),
      sessions.DELETE(request('DELETE')),
      password.POST(request('POST', { body: {} })),
    ]);
    expect(responses.map((r) => r.status)).toEqual(Array(8).fill(401));
  });

  it('cannot run the setup twice', async () => {
    await createVault();
    const again = await setup.POST(request('POST', { body: { password: NEW_PASSWORD } }));
    expect(again.status).toBe(400);
    expect((await signIn()).status).toBe(200);
  });

  it('keeps one vault when two setups race', async () => {
    const results = await Promise.all([createRaw(PASSWORD), createRaw(NEW_PASSWORD)]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 400]);
    function createRaw(value: string) {
      return setup.POST(request('POST', { body: { password: value } }));
    }
  });
});

describe('login limits', () => {
  it('blocks the sixth attempt, even when they are sent together', async () => {
    await createVault();
    const results = await Promise.all(Array.from({ length: 8 }, () => signIn('wrong')));
    expect(results.filter((r) => r.status === 401)).toHaveLength(5);
    expect(results.filter((r) => r.status === 429)).toHaveLength(3);
    expect((await signIn()).status).toBe(429);
  });

  it('still stops a caller that forges a new address each time', async () => {
    await createVault();
    const results = await Promise.all(
      Array.from({ length: 35 }, (_, i) => signIn('wrong', { 'x-forwarded-for': `10.0.0.${i}` })),
    );
    expect(results.filter((r) => r.status === 429)).toHaveLength(5);
  });

  it('does not count successful logins', async () => {
    await createVault();
    for (let i = 0; i < 7; i += 1) expect((await signIn()).status).toBe(200);
  });
});

describe('password change', () => {
  const change = (cookie: string, currentPassword: string, newPassword: string) =>
    password.POST(request('POST', { cookie, body: { currentPassword, newPassword } }));

  it('replaces the password, keeps the secrets and signs out the other browsers', async () => {
    const first = await createVault();
    const phone = cookieOf(await signIn());
    await secrets.POST(request('POST', { cookie: first, body: { name: 'Token', secret: 'abc' } }));

    const response = await change(first, PASSWORD, NEW_PASSWORD);
    expect(response.status).toBe(200);
    const fresh = cookieOf(response);

    expect((await secrets.GET(request('GET', { cookie: phone }))).status).toBe(401);
    expect((await secrets.GET(request('GET', { cookie: first }))).status).toBe(401);
    const list = await (await secrets.GET(request('GET', { cookie: fresh }))).json();
    expect(list.secrets[0].value).toBe('abc');

    expect((await signIn(PASSWORD)).status).toBe(401);
    expect((await signIn(NEW_PASSWORD)).status).toBe(200);
  });

  it('refuses a wrong current password or a short new one', async () => {
    const cookie = await createVault();
    expect((await change(cookie, 'nope', NEW_PASSWORD)).status).toBe(403);
    expect((await change(cookie, PASSWORD, 'short')).status).toBe(400);
    expect((await signIn()).status).toBe(200);
  });

  it('counts wrong attempts like a login', async () => {
    const cookie = await createVault();
    for (let i = 0; i < 5; i += 1) await change(cookie, 'nope', NEW_PASSWORD);
    expect((await change(cookie, PASSWORD, NEW_PASSWORD)).status).toBe(429);
  });
});

describe('settings', () => {
  it('saves allowed values and ignores the others', async () => {
    const cookie = await createVault();
    const body = { autoLockMinutes: 5, revealSeconds: 9999, unknown: true };
    await settings.PUT(request('PUT', { cookie, body }));
    const data = await (await settings.GET(request('GET', { cookie }))).json();
    expect(data).toEqual({
      settings: { autoLockMinutes: 5, revealSeconds: 15, sessionDays: 7 },
      otherSessions: 0,
    });
  });

  it('enforces the auto-lock on the server', async () => {
    const cookie = await createVault();
    await settings.PUT(request('PUT', { cookie, body: { autoLockMinutes: 5 } }));
    db.prepare('UPDATE sessions SET last_seen_at = ?').run(Date.now() - 6 * 60_000);
    const data = await (await status.GET(request('GET', { cookie }))).json();
    expect(data).toEqual({ configured: true, authenticated: false });
  });
});

describe('secrets', () => {
  it('rejects malformed entries', async () => {
    const cookie = await createVault();
    const send = async (body: unknown) =>
      (await secrets.POST(request('POST', { cookie, body }))).status;
    expect(await send(null)).toBe(400);
    expect(await send({ name: '  ', secret: 'x' })).toBe(400);
    expect(await send({ name: 'a', secret: { $: 1 } })).toBe(400);
    expect(await send({ name: 'a', secret: 'x', tags: 'not-a-list' })).toBe(400);
    expect(await send({ name: 'a'.repeat(201), secret: 'x' })).toBe(400);
    expect(await send({ name: 'a', secret: 'x' })).toBe(200);
  });

  it('keeps the value when an edit leaves it empty', async () => {
    const cookie = await createVault();
    const created = await secrets.POST(
      request('POST', { cookie, body: { name: 'a', secret: 'keep-me' } }),
    );
    const { id } = (await created.json()).secret;
    const edited = await secret.PUT(
      request('PUT', { cookie, body: { name: 'b', secret: '' } }),
      params(id),
    );
    expect((await edited.json()).secret).toMatchObject({ name: 'b', value: 'keep-me' });
  });

  it('reports a value it cannot decrypt, and never makes a new key over old data', async () => {
    const cookie = await createVault();
    await secrets.POST(request('POST', { cookie, body: { name: 'a', secret: 'x' } }));

    setMasterKeyForTesting(null); // no master.key in the data directory either
    const list = await (await secrets.GET(request('GET', { cookie }))).json();
    expect(list.secrets[0]).toMatchObject({ value: '', unreadable: true });
    await expect(
      secrets.POST(request('POST', { cookie, body: { name: 'b', secret: 'y' } })),
    ).rejects.toThrow(/master\.key is missing/);
  });
});

describe('session cookie', () => {
  it('is Secure behind HTTPS only, so plain HTTP on a LAN keeps working', async () => {
    await createVault();
    const secure = (await signIn(PASSWORD, { 'x-forwarded-proto': 'https' })).headers;
    const plain = (await signIn(PASSWORD)).headers;
    expect(secure.get('set-cookie')).toMatch(/Secure/);
    expect(secure.get('set-cookie')).toMatch(/HttpOnly/);
    expect(plain.get('set-cookie')).not.toMatch(/Secure/);
  });
});

describe('isSameOrigin', () => {
  const check = (headers: Record<string, string>) =>
    isSameOrigin(new Headers({ host: '10.0.0.5:2509', ...headers }));

  it('accepts the app itself and tools without an origin', () => {
    expect(check({ origin: 'http://10.0.0.5:2509' })).toBe(true);
    expect(check({ 'sec-fetch-site': 'same-origin', origin: 'https://vault.example' })).toBe(true);
    expect(check({})).toBe(true);
  });

  it('refuses another app on the same machine, other sites and opaque origins', () => {
    expect(check({ origin: 'http://10.0.0.5:8080' })).toBe(false);
    expect(check({ 'sec-fetch-site': 'same-site' })).toBe(false);
    expect(check({ origin: 'https://evil.example' })).toBe(false);
    expect(check({ origin: 'null' })).toBe(false);
  });
});
