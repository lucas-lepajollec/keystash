/** Vault settings. Shared by the server and the settings panel. */
export const SETTING_CHOICES = {
  /** Minutes without activity before the vault locks. 0 means never. */
  autoLockMinutes: [0, 5, 15, 60],
  /** Seconds a revealed value stays on screen. */
  revealSeconds: [5, 15, 30, 60],
  /** Days before a signed-in browser must enter the password again. */
  sessionDays: [1, 7, 30],
} as const;

export type SettingKey = keyof typeof SETTING_CHOICES;
export type VaultSettings = Record<SettingKey, number>;

export const DEFAULT_SETTINGS: VaultSettings = {
  autoLockMinutes: 0,
  revealSeconds: 15,
  sessionDays: 7,
};

export const MIN_PASSWORD_LENGTH = 12;
export const MAX_PASSWORD_LENGTH = 1024;

/** Keeps the known settings that hold an allowed value and ignores the rest. */
export function pickSettings(input: unknown): Partial<VaultSettings> {
  const source = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>;
  const picked: Partial<VaultSettings> = {};
  for (const key of Object.keys(SETTING_CHOICES) as SettingKey[]) {
    const value = source[key];
    if ((SETTING_CHOICES[key] as readonly unknown[]).includes(value)) {
      picked[key] = value as number;
    }
  }
  return picked;
}

export function isAcceptablePassword(value: unknown): value is string {
  return (
    typeof value === 'string' &&
    value.length >= MIN_PASSWORD_LENGTH &&
    value.length <= MAX_PASSWORD_LENGTH
  );
}
