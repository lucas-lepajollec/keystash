import { beforeEach, describe, expect, it } from 'vitest';
import {
  createStoredValue,
  localeCodec,
  themeCodec,
  THEMES,
} from '../src/lib/useStoredValue';

function memoryStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => void map.set(k, v),
    removeItem: (k: string) => void map.delete(k),
    clear: () => map.clear(),
  };
}

const listeners = new Set<() => void>();
const eventTarget = {
  addEventListener: (_: string, cb: () => void) => void listeners.add(cb),
  removeEventListener: (_: string, cb: () => void) => void listeners.delete(cb),
};

Object.assign(globalThis, { window: { localStorage: memoryStorage(), ...eventTarget } });

/** Cached stores are module-level, so each test needs a unique key. */
let seq = 0;
const uniqueKey = () => `test_key_${(seq += 1)}`;

describe('themeCodec', () => {
  // Regression: the store used to write a value its own reader could not
  // parse, so the toggle never changed anything.
  it.each(THEMES)('round-trips %s through storage', (theme) => {
    expect(themeCodec.decode(themeCodec.encode(theme))).toBe(theme);
  });

  it('defaults to dark when never set or unknown', () => {
    expect(themeCodec.decode(null)).toBe('dark');
    expect(themeCodec.decode('false')).toBe('dark');
  });
});

describe('localeCodec', () => {
  const codec = localeCodec(['en', 'fr', 'es', 'de']);

  it('round-trips a supported locale', () => {
    expect(codec.decode(codec.encode('fr'))).toBe('fr');
  });

  it('falls back to en for an unsupported locale', () => {
    expect(codec.decode('zz')).toBe('en');
    expect(codec.decode(null)).toBe('en');
  });
});

describe('createStoredValue', () => {
  beforeEach(() => {
    (globalThis.window.localStorage as ReturnType<typeof memoryStorage>).clear();
  });

  it('returns a stable instance per key', () => {
    const key = uniqueKey();
    expect(createStoredValue(key, themeCodec)).toBe(createStoredValue(key, themeCodec));
  });

  it('reads back exactly what set() wrote', () => {
    const store = createStoredValue(uniqueKey(), themeCodec);
    store.set('light');
    expect(store.getSnapshot()).toBe('light');
    store.set('dark');
    expect(store.getSnapshot()).toBe('dark');
  });

  it('exposes the server default before storage is read', () => {
    const store = createStoredValue(uniqueKey(), themeCodec);
    expect(store.getServerSnapshot()).toBe('dark');
  });

  it('notifies subscribers when set() is called', () => {
    const store = createStoredValue(uniqueKey(), themeCodec);
    let calls = 0;
    const unsubscribe = store.subscribe(() => {
      calls += 1;
    });
    store.set('light');
    expect(calls).toBe(1);
    unsubscribe();
    store.set('dark');
    expect(calls).toBe(1);
  });
});
